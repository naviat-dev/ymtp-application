# YMTP application

The site redirects visitors to the separately maintained [YMTP 2027 registration form](https://mfmym.org/institute/ymtp-application/). Do not deploy this redirect at that destination, as it would create a redirect loop.

The remaining files contain the original static registration form. The setup and limitations below apply to that form, not to the redirect page.

The application uses the original Google Form questions in a four-step registration and review flow. The ministry image and logo, design, and event details were supplied in the registration-page ZIP; confirm the event details before publishing.

## Set up Firebase

1. Create a project in the [Firebase console](https://console.firebase.google.com/) and register a **Web** app.
2. Create a **Realtime Database** (not Firestore) in locked mode. Note its database URL.
3. In **Authentication > Sign-in method**, enable **Anonymous** sign-in.
4. In **Realtime Database > Rules**, replace the rules with the contents of `database.rules.json` and publish them. These rules deny all client reads, allow an anonymous user to create only new records under their own UID, and validate the submission structure. They do not allow clients to edit or delete applications. Review applications in the Firebase console using authorized project accounts.
5. In **Project settings > Your apps**, copy the web app configuration into `firebase-config.js`. Include `databaseURL` from the Realtime Database page if it is not shown in the web configuration.
6. Publish the site files and test an application over HTTPS. In the console, check **Realtime Database > Data > applications** for the test record, then remove the test record using the console.

Firebase's web configuration, including its API key, is public by design. Never put service-account keys, private keys, or other secrets in this repository. Restrict project membership and review the [Firebase security checklist](https://firebase.google.com/support/guides/security-checklist).

## Important limitations

- **The included configuration is blank.** Submissions fail with a visible message until the project is configured and the rules are published.
- Anyone can create an anonymous account and attempt submissions. The rules protect application data from browser reads and modification, but they do **not** prevent spam, automated submissions, or quota exhaustion. Firebase Auth has quotas; consider [Firebase App Check](https://firebase.google.com/docs/app-check/web/recaptcha-provider) and a server-side endpoint with rate limiting before production. App Check reduces abuse but is not a guarantee.
- The form cannot confirm a submission until Firebase acknowledges the write. Keep the page open while it is sending. In the event of a connection interruption, verify with the institute before retrying to avoid duplicate applications.
- The form does not provide an admin interface or email notifications. Firebase console users with sufficient project permissions can access the application data. Ensure the institute has appropriate consent, retention, access, and deletion policies for personal information.
- For an embedded site, both the host page and GitHub Pages must use HTTPS. The form must be served from a web server; opening it directly as a local file may not support Firebase authentication.

## Run locally

Run `python3 -m http.server 8000` in this directory and open `http://localhost:8000`. Configure Firebase and authorize the relevant hosting domain in Firebase Authentication before testing real submissions.

## Test database rules

With Node.js, the Firebase CLI, and a Java version supported by your Firebase CLI installed, run:

```sh
firebase emulators:exec --project demo-ymtp --only auth,database 'node tests/database-rules.mjs'
```

This uses local emulators and does not access a real Firebase project.
