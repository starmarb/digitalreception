/* Digital Reception — GitHub Pages backend.
   Gives the page the same small API it uses on Claude (claude.use("db" | "user" | "room" | "assets")),
   backed by Firebase: Firestore for saved data, Realtime Database for who is walking around right now,
   anonymous sign-in for visitors and Google sign-in for the creator. */
(function () {
  const cfg = window.FIREBASE_CONFIG || {}, CREATOR = String(window.CREATOR_EMAIL || '').trim().toLowerCase();
  const configured = cfg.apiKey && !/^PASTE/.test(cfg.apiKey);
  const mapErr = e => ({ code: e && e.code === 'permission-denied' ? 'invalid_argument' : e && e.code === 'unavailable' ? 'unavailable' : e && e.code === 'resource-exhausted' ? 'quota_exceeded' : 'invalid_argument', message: (e && e.message) || String(e) });
  const SEED = window.SEED_CONFIG || null;
  const seeded = (ref, s) => (SEED && ref.path === 'gallery/main' && !s.exists) ? { id: s.id, exists: true, data: () => JSON.parse(JSON.stringify(SEED)), metadata: s.metadata } : s;
  const wrapDoc = ref => ({
    id: ref.id, path: ref.path,
    get: () => ref.get().then(s => seeded(ref, s)).catch(e => { throw mapErr(e); }),
    set: d => ref.set(d).catch(e => { throw mapErr(e); }),
    update: d => ref.update(d).catch(e => { throw mapErr(e); }),
    delete: () => ref.delete().catch(e => { throw mapErr(e); }),
    onSnapshot: (next, err) => ref.onSnapshot(s => next(seeded(ref, s)), e => err && err(mapErr(e)))
  });
  function banner(html, actions) {
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:99;background:#111;color:#fff;font:14px/1.4 Inter,system-ui,sans-serif;padding:10px 14px;border-radius:12px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.2);max-width:calc(100% - 24px);flex-wrap:wrap';
    const t = document.createElement('span'); t.textContent = html; b.append(t);
    for (const [label, fn] of actions || []) { const btn = document.createElement('button'); btn.textContent = label; btn.style.cssText = 'all:unset;cursor:pointer;background:#fff;color:#111;border-radius:999px;padding:6px 12px;font-weight:600'; btn.onclick = fn; b.append(btn); }
    document.body.append(b); return b;
  }
  const ready = (async () => {
    if (!configured || !window.firebase) { console.warn('Firebase is not set up yet — the page runs in offline mode.'); return null; }
    firebase.initializeApp(cfg);
    const auth = firebase.auth(), fs = firebase.firestore();
    let u = await new Promise(res => { const off = auth.onAuthStateChanged(x => { off(); res(x); }); });
    if (!u) u = (await auth.signInAnonymously()).user;
    const isCreator = !!CREATOR && !!u.email && u.email.toLowerCase() === CREATOR;
    if (location.hash === '#creator' && !isCreator) {
      const goog = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(() => location.reload()).catch(e => alertBox('Sign-in did not finish: ' + (e.message || e)));
      const alertBox = m => banner(m);
      if (u.email) banner('Signed in as ' + u.email + ', which is not the creator account.', [['Use another account', () => auth.signOut().then(goog)]]);
      else banner('Creator mode: sign in with your Google account.', [['Sign in with Google', goog]]);
    }
    if (isCreator) {
      const main = fs.doc('gallery/main'), snap = await main.get().catch(() => null);
      if (snap && !snap.exists && window.SEED_CONFIG) await main.set(window.SEED_CONFIG).catch(e => console.warn('seed failed', e));
      if (location.hash === '#creator') { const b = banner('Signed in as the creator (' + u.email + ').', [['Sign out', () => auth.signOut().then(() => location.reload())]]); b.style.top = 'auto'; b.style.bottom = '12px'; setTimeout(() => b.remove(), 7000); }
    }
    let room = null;
    if (cfg.databaseURL && firebase.database) {
      const rtdb = firebase.database(), sid = u.uid + '_' + Math.random().toString(36).slice(2, 8), ref = rtdb.ref('presence/' + sid);
      ref.onDisconnect().remove();
      let mine = {}, arr = [], timer = null, last = 0;
      const flush = () => { timer = null; last = Date.now(); ref.set({ uid: u.uid, p: JSON.stringify(mine).slice(0, 4000) }).catch(() => {}); };
      room = {
        presence(patch) { for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; } if (!timer) timer = setTimeout(flush, Math.max(0, 150 - (Date.now() - last))); return Promise.resolve(); },
        onPeers(fn) {
          const h = s => { const v = s.val() || {}; arr = Object.keys(v).map(k => { let pr = {}; try { pr = JSON.parse(v[k].p || '{}'); } catch (e) {} return { peer: k, by: v[k].uid || null, isMe: v[k].uid === u.uid, sameTab: k === sid, kind: 'viewer', guest: false, presence: pr, updatedAt: Date.now() }; }); fn({ peers: arr }); };
          rtdb.ref('presence').on('value', h); return () => rtdb.ref('presence').off('value', h);
        },
        peers() { return arr; }
      };
    }
    return {
      db: { doc: p => wrapDoc(fs.doc(p)), collection: p => { const c = fs.collection(p); return { onSnapshot: (n, e) => c.onSnapshot(n, x => e && e(mapErr(x))), doc: id => wrapDoc(id ? c.doc(id) : c.doc()) }; } },
      user: { canEdit: async () => isCreator, id: async () => u.uid, can: async () => true },
      room,
      assets: { upload: async () => { throw new Error('Image uploads are not available on the GitHub version. Add the image to the works folder instead.'); } }
    };
  })().catch(e => { console.warn('Firebase could not start:', e); return null; });
  window.claude = { use: name => ready.then(ctx => (ctx && ctx[name]) || null) };
})();
