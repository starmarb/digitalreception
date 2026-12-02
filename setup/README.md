# Digital Reception on GitHub Pages

Upload everything in this folder to a GitHub repository (index.html must be at the top level).
Before it works for visitors, fill in `firebase-config.js` and paste the two rules files into Firebase.
The step-by-step walkthrough is in the chat with Claude; this is the short version.

1. Firebase console → Add project (Google Analytics off).
2. Build → Authentication → Get started → enable **Anonymous** and **Google**.
3. Build → Firestore Database → Create database (production mode) → Rules tab → paste `setup/firestore.rules` (change the email) → Publish.
4. Build → Realtime Database → Create database → Rules tab → paste `setup/database.rules.json` → Publish.
5. Project settings → Your apps → Web (</>) → register → copy the `firebaseConfig` values into `firebase-config.js`, plus your Google email.
   Copy the Realtime Database URL (Realtime Database page, top of the Data tab) into `databaseURL`.
6. GitHub → New repository (public) → upload these files → Settings → Pages → Deploy from a branch → main / root → Save.
7. Authentication → Settings → Authorized domains → Add `YOUR-USERNAME.github.io`.
8. Open `https://YOUR-USERNAME.github.io/REPO-NAME/#creator` and sign in with Google once — this copies your titles, descriptions and About text into Firebase.

Visitor link: `https://YOUR-USERNAME.github.io/REPO-NAME/`
Creator link: the same link with `#creator` on the end.
