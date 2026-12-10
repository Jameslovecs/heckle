# Authentication and company profiles

Heckle uses Firebase Authentication on the free **Spark** plan. Email/password and Google sign-in are enabled. No billing account, paid upgrade, phone authentication, analytics, or Gemini service is required.

## Deployed configuration

- Firebase project: `heckle-9076b` (display name: Heckle).
- Web app: Heckle Web.
- Email/password registration is enabled; email-link/passwordless login is off.
- Google provider is enabled with the public display name Heckle and the project owner's support contact.
- Firebase handles the Google OAuth redirect on `heckle-9076b.firebaseapp.com`.
- Authorized domains include `heckle-social.jamesbonds520.chatgpt.site`, `jameslovecs.github.io`, the default Firebase domains, and localhost.
- New passwords require at least 10 characters. The application supports passwords up to 128 characters.
- Account linking uses Firebase’s default one-account-per-email behavior. Firebase decides when a provider can securely link an existing email identity; an authentication collision asks the visitor to use their original method.

The deployment stores `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN` and `FIREBASE_APP_ID` as runtime values. `GET /api/auth/config` returns only the public web configuration. Firebase web API keys are project identifiers, not server/admin credentials. The key is intentionally supplied through hosting configuration rather than committed. No service-account private key or Google OAuth client secret is needed in this app.

## Setting up another deployment

1. Create a dedicated Firebase project using the free Spark plan. Register a Web app. Analytics is optional and not used here.
2. In **Authentication → Sign-in method**, enable Email/Password and Google. Set a recognizable public app name and a support address you control.
3. In **Authentication → Settings → Authorized domains**, add the exact frontend hostnames, without a scheme, path or port. Authorize both the canonical website and any GitHub Pages mirror. Never add arbitrary third-party domains.
4. Under **Password policy**, require a minimum length of 10. Keep email enumeration protection enabled if available; the UI gives a generic password-reset response either way.
5. Copy the four public web configuration values into the deployment runtime. Keep moderator and rate-limit secrets separate. Never set `LOCAL_DEV` or `AUTH_EMULATOR` in production.
6. Deploy the schema migration and app, then verify sign-up, login, logout, company save and Google provider redirects on the actual public address.

The Firebase CLI can also configure supported providers after owner login. Current official setup: [Email/password](https://firebase.google.com/docs/auth/web/password-auth), [Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), [authorized domains](https://support.google.com/firebase/answer/6400741).

## Identity and privacy

The client sends a Firebase **ID token**, never a Google access token, to Heckle's API. The Worker checks the RS256 signature using Google's cached public keys, the exact project audience and issuer, expiry, issue time, authentication time, subject and permitted provider. It hashes `firebase:<project>:<uid>` to obtain an internal actor key. It accepts only password and Google account identities.

D1 stores that hash, a company ID and timestamps. Firebase stores the authentication profile. Public posts keep independent per-thread nicknames and a public company **topic**. Selecting a company in your private profile does not prove employment or create a private employee channel. Readers cannot retrieve another person's account profile through the API.

Like standard Firebase ID-token verification without Admin SDK revocation checks, a previously issued token can remain valid until its roughly one-hour expiry after an account is disabled or revoked. Moderators can immediately hold/remove content with the existing moderation tools. Stronger revocation checking or account-wide blocking can be added if required. Do not claim forensic anonymity: hosting and authentication providers process connection metadata.

## Guest-post connection

Guest transfer is optional and requires the signed-in user's explicit checkbox. The API requires both a valid Firebase ID token and the original browser guest capability key. An atomic database batch gives each guest key a single account owner and transfers published/removed/held posts, replies, votes, reactions and reports. Existing account votes/reactions win conflicts; counts are not duplicated. The old guest key no longer grants access. Original public nicknames and moderation holds remain intact.

If transfer fails, the account still exists and its company can still be saved. Continue into the account and retry from **Account & company**. No earlier celebrity-parody collections are uploaded. Guest histories from another browser/origin require signing in there and connecting that browser's posts.

## Recovery and account management

Visitors can request a Firebase password-reset email, send an email verification link, check verification status, edit their company and sign out. Verification is optional because this community accepts anonymous guests; verified email does not verify employment. Google sign-in uses a popup started by a user click. Popup blockers receive a readable error; email sign-in remains available.

The Firebase Console manages disabled accounts, provider settings and user deletion. Self-service account deletion is not included in this release. Removing a post uses Heckle’s existing reversible removal, retaining the content for restoration and moderation. Deleting a Firebase user through the console does not automatically erase previously published posts from D1. Do not delete a user as a substitute for removing their content.

Firebase has free-tier quotas, including email-send and abuse limits. See [Authentication limits](https://firebase.google.com/docs/auth/limits). No paid tier is activated automatically by this project.

## Local verification

```bash
npm ci
npx -y firebase-tools@latest emulators:start --only auth --project demo-heckle
# In another terminal:
npm run dev
npm run check
npm run build
npm run test:built
```

The emulator binds to loopback, uses disposable identities and does not send real emails. Its Google screen simulates the provider; it is not evidence of a real Google OAuth exchange. The Worker accepts emulator tokens only when all of `LOCAL_DEV=1`, `AUTH_EMULATOR=1`, project `demo-heckle`, and a loopback request hostname match. A public hostname always requires a real signed token, even if emulator flags were accidentally present.

`tests/auth.test.ts` verifies real RSA signatures, wrong-project/forged/expired identities, private profile isolation, account ownership across tokens, guest-transfer idempotency, conflict merging, retired guest keys and simultaneous claim contention. Existing community integration tests and the production-bundle smoke check apply all ordered migrations.
