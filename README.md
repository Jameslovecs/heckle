# Heckle

**Your unofficial break room. HR was not invited.**

Heckle is an English-language anonymous workplace humor community. Share a boss story, laugh about corporate nonsense, ask the room a question, or celebrate a small win. The layout takes inspiration from discussion forums such as Blind: company boards, topic channels and readable conversation cards.

- [Live community](https://heckle-social.jamesbonds520.chatgpt.site)
- [GitHub Pages frontend](https://jameslovecs.github.io/heckle/)
- [Public source](https://github.com/Jameslovecs/heckle)

Both public frontends use the same community database. No work email required. Email/password and Google accounts are optional; guest participation still works. No paid inference, ads or analytics SDKs. This version has a real shared backend; posts, replies, reactions and votes are not browser-only simulations.

## What works

- Email/password sign-up and login, Google sign-in, email verification, password reset, persistent sessions and sign-out through Firebase Authentication.
- A private, self-reported company preference with a **My company** shortcut and a default company topic in new posts. Public company boards remain open to everyone.
- Account ownership across devices and both public frontends. Optionally connect existing guest posts, replies, reactions and votes; public nicknames stay unchanged. Guest transfer requires an explicit checkbox and retires the old guest key.

- Anonymous public posting with company topics, seven channels, three moods and optional two-to-four-choice polls.
- Thirteen company topics, followed-board feeds, full-text substring search, pagination, newest / most relatable / most laughs sorting.
- Three replaceable reactions: **Ha!**, **Same**, **Cheers**. One reaction and one poll vote per account or guest browser identity; both can be changed or removed.
- Shared comments, author editing, removal and restoration. Removed posts remain accessible to their author under **Your posts**.
- Private on-device bookmarks, hidden posts and draft recovery.
- A fresh pseudonym for each thread; the same person keeps the same name inside that conversation.
- Public deep links, escaped per-post social title/description on the main site, copyable stories and downloadable PNG cards.
- A visible **Small wins** feed and **Break room**, including twelve original, hand-written corporate phrase translations. The translator is a finite phrase matcher, not an LLM.
- Thirty-six labelled fictional icebreakers, three polls and three editorial replies. These are openly authored by **Heckle desk**, not fake employee accounts. Reactions and votes start at zero.
- Reporting, automatic holds after three distinct anonymous identities report a target, and a protected moderator queue with hold/restore controls. Held content stays in the queue until restored.
- Responsive phone and desktop layouts, keyboard-accessible native dialogs, reduced-motion support, explicit loading/error/retry states.
- Earlier celebrity-parody share links still open read-only. Old browser collections can be exported from **About & privacy** and are never automatically uploaded.

## Run locally

Use Node.js 22.19+ (Node 24 LTS recommended) and npm.

```bash
npm ci
npm run dev
```

For local sign-up/login, run the free Auth Emulator in a second terminal:

```bash
npx -y firebase-tools@latest emulators:start --only auth --project demo-heckle
```

Local accounts are disposable emulator data. The emulator’s Google flow is simulated; real Google OAuth is available on the deployed website. Local unsigned tokens are accepted only with explicit emulator flags, the `demo-heckle` project and a loopback request hostname. Production always verifies signed Firebase tokens.


Open `http://127.0.0.1:5178`. Vite serves the frontend; a local Cloudflare Workers/D1 simulator serves the API on port 8787. The development script applies schema migrations and creates the labelled editorial content. Data persists in ignored `.wrangler/state`. Restart the dev server after changing the Worker; frontend changes reload automatically.

No production key is needed locally. To inspect local moderation, open `/#admin` and use the **local-only** key `local-preview-moderator`. This value is never used by the deployed Worker.

```bash
npm run check       # TypeScript and legacy + shared-community tests
npm run build       # web-dist frontend + dist/server/index.js Worker
npm run test:built  # Exercise the actual production bundle and social metadata
npm run preview     # Full production Worker + separate local D1, port 5179
npm audit
```

The production preview uses `.wrangler/preview-state`, separate from development and the hosted database. No service worker is registered; the included cleanup shim retires the early offline cache without deleting old user collections.

## Deployment and ownership

### Main site: Sites Worker + D1

`.openai/hosting.json` binds a Sites-managed D1 database as `DB`. The build embeds the frontend in the Worker, so the deployment does not depend on an unconfigured asset binding. The standalone `web-dist/` directory is used only by GitHub Pages; it stays outside the Sites archive so the Worker can render per-post social metadata before serving the homepage. Schema-only migrations live in `drizzle/`, separated with `--> statement-breakpoint`. Sites applies them during publication; later schema changes must use new ordered migrations.

Runtime values are configured in the hosting environment, not in Vite or source:

| Name | Purpose |
| --- | --- |
| `ADMIN_TOKEN` | Random secret for moderator operations and explicit editorial setup |
| `RATE_SECRET` | Separate random secret for daily salted connection-rate buckets |
| `FIREBASE_PROJECT_ID` | Firebase project ID (current project: `heckle-9076b`) |
| `FIREBASE_API_KEY` | Firebase web configuration key, supplied at runtime |
| `FIREBASE_AUTH_DOMAIN` | Firebase OAuth handler domain |
| `FIREBASE_APP_ID` | Registered Firebase web app ID |

Generate `ADMIN_TOKEN` and `RATE_SECRET` with a cryptographically secure random source (at least 32 bytes). Set both as hosting secrets before deployment. Never use a `VITE_` prefix for secrets and never commit `.env`, `.dev.vars`, owner key files or tokens.

Authentication setup, authorized domains and recovery instructions: [AUTHENTICATION.md](docs/AUTHENTICATION.md).

Use the Sites source/build/archive/save/deploy workflow for this project. The build produces `dist/server/index.js`, `dist/.openai/hosting.json` and `dist/.openai/drizzle`. Source is also pushed to GitHub. Forks must replace or remove the existing Sites project ID and update the canonical URL and CORS allowlist in `src/workplace/client.ts`, `worker/api.ts`, `index.html` and icon generation before deploying their own service.

After the first deployment, explicitly call `POST /api/admin/seed` with `Authorization: Bearer <ADMIN_TOKEN>` and a JSON `{}` body. This inserts only labelled editorial posts and replies, and is idempotent. Seeding does not run inside migrations or ordinary page requests. Revised editorial text is not silently overwritten by subsequent seeds.

The owner accesses `/#admin` on the main site with the moderator key. The UI keeps that key in tab memory only. Reports are reviewed manually; there is no staffed or automatic human review service. See [OPERATIONS.md](docs/OPERATIONS.md).

### GitHub Pages mirror

`.github/workflows/deploy.yml` installs, checks, audits, builds and tests the bundle, then deploys **`web-dist/`** on pushes to `main`. Pages hosts only the frontend; it calls the primary site's API over HTTPS. Explicit CORS permits `https://jameslovecs.github.io`. Guest ownership keys are per origin. Signed-in accounts can manage their posts from either frontend and from another device. Share links point to the canonical site and omit the private key.

No paid service is enabled. Hosting still has platform quotas; this is not a promise of unlimited free traffic. This app makes no paid model calls. Adding paid hosting, email, inference or anti-abuse services requires a separate owner decision.

## Privacy and moderation

Guest posting needs no email or name. Optional accounts use Firebase Authentication, which manages email, password hashes, Google identity and session tokens. Heckle’s D1 database stores a hashed Firebase user identifier and a private company preference, not names, photos, emails or passwords. Public post APIs never return account identifiers. Nicknames vary by thread.

A random browser capability key controls guest authorship; D1 stores only its SHA-256 hash. Clearing browser data loses guest editing access unless the visitor first connects those posts to an account. Account ownership and company choice persist across devices; bookmarks, hidden posts, followed boards and drafts remain browser-local.

Published posts and replies are public. Company names label discussion topics, not employee credentials. Avoid names, identifying details, confidential material and allegations about private individuals. Basic validation catches common contact details, threats and slurs but is not comprehensive. Anonymous limits are based on browser identities and daily salted connection hashes. They slow casual abuse and do not provide strong Sybil resistance.

Removing a post or reply hides it publicly, while retaining it for restoration and moderation. Hosting providers may process connection metadata. The design does not promise complete anonymity. Drafts, bookmarks and followed/hidden topics stay on the current browser. Previously shared fragment links remain self-contained and cannot be revoked centrally.

## Architecture

| Area | Code |
| --- | --- |
| Forum navigation and preferences | `src/workplace/App.tsx` |
| Composer, comments, polls, sharing | `src/workplace/Composer.tsx`, `Detail.tsx`, `PostCard.tsx`, `Share.tsx` |
| Company directory, translator, moderation UI | `src/workplace/Extras.tsx` |
| Account screens, Firebase client and private profile | `src/workplace/Account.tsx`, `auth.ts` |
| API client and session synchronization | `src/workplace/client.ts` |
| Signed ID-token verification | `worker/auth.ts` |
| Original fictional content and board definitions | `src/workplace/editorial.ts`, `catalog.ts` |
| Worker API, authorization, D1 queries and limits | `worker/api.ts`, `worker/validation.ts` |
| Static delivery and social metadata | `worker/index.ts`, `scripts/build-server.mjs` |
| Schema | `drizzle/0000_workplace.sql`, `drizzle/0001_accounts.sql` |
| Real Worker/D1 integration tests | `tests/workplace.test.ts`, `tests/auth.test.ts`, `scripts/smoke-built.mjs` |
| Earlier version compatibility | Existing `src/share.ts`, `storage.ts`, `types.ts`, legacy tests |

The earlier parody engine remains in source for history and compatibility. It is not the active product and no local model download is offered by the workplace UI.

## Current limits

No employer verification, private company channels, direct messages, notifications, full-text search index, realtime subscriptions or staffed moderation. Changes from other visitors appear on refresh or reopening a discussion. The initial community content is editorial; building an actual community still requires real people. Translations cover twelve written phrases, and their variants, rather than arbitrary AI generation.

[Product and writing notes](docs/WORKPLACE.md) · [Operations](docs/OPERATIONS.md) · [Verification](docs/QA.md)

Application code and original writing are MIT licensed. See [LICENSE](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md). Heckle is independent of Blind and every company discussed.
