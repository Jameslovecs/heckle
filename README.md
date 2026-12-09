# Heckle

**Your bad day. Their best material.**

A working, English-language parody social playground. Tell eight fictional celebrity-style characters what is testing your patience. Get a roast thread, talk back, save the good ones, and send a friend a shareable link or image.

- **Live app:** https://heckle-social.jamesbonds520.chatgpt.site
- **GitHub Pages mirror:** https://jameslovecs.github.io/heckle/
- **Source:** https://github.com/Jameslovecs/heckle

No sign-up, API key, paid inference, ads, or analytics. The default experience works immediately. This is a local-first entertainment app, not a shared multi-user social network.

## What works

- Responsive timeline with 24 original editorial posts, topic filters, full-text search, and a following view.
- Eight fictional parody characters with original illustrations, distinct comedy styles, profiles, and personal follow preferences.
- Create a thread with one to three characters and Gentle, Spicy, or Savage heat.
- **Instant mode:** an original comedy library with 192 category-specific lines, 176 scenario-specific lines, and character-specific introductions and endings. Topics such as Friday meetings, subscriptions, printers, rent, and ghosting get focused material. This is a comedy remix engine, not an LLM.
- **Optional Local AI:** real WebGPU inference using WebLLM and a small Llama 3.2 model. Enabled only after a visitor explicitly starts the model download. Prompts stay on the device.
- Follow-up replies, remixes, bookmarks, local likes, and your own thread history.
- Self-contained compressed share links: another visitor can open the thread without a database or your local storage. Includes up to 12 messages.
- Downloadable PNG cards with visible parody attribution; copyable text; native share-sheet support where available.
- Local persistence with cross-tab synchronization, JSON backup/restore, profanity filtering, and data deletion controls.
- Keyboard shortcuts: `/` searches, `N` opens the composer, `Ctrl/⌘ + Enter` submits, and `Escape` closes a dialog.
- Offline support after the first successful production visit; optional installable web app.

## Run locally

Use **Node.js 22 or newer** and npm.

```bash
npm ci
npm run dev
```

Open the Local URL printed by Vite (normally `http://127.0.0.1:5178`). No environment variables are required. The app never asks for an API key.

```bash
npm run check   # TypeScript and unit/integration tests
npm run build   # Production assets + versioned service worker
npm run preview
npm audit
```

`npm run preview` serves the actual production build, including offline support. Service workers are deliberately not registered by the development server.

## Deploy for free

### GitHub Pages

The repository includes `.github/workflows/deploy.yml`. It tests and builds the app, then publishes `dist/` to Pages on each push to `main`.

1. Fork or clone into a **public** repository.
2. In **Settings → Pages**, choose **GitHub Actions** as the build source.
3. Push to `main` or run the deployment workflow manually.
4. Open the HTTPS URL returned by the deployment job.

The app uses relative assets and hash-based navigation, so repository subpaths work without additional Vite configuration. No custom domain or paid service is necessary. The workflow only uses the automatically scoped GitHub Actions token; no user credential belongs in source.

### Any static HTTPS host

Run `npm ci && npm run build` and upload **the contents of `dist/`**. Serve `index.html` at the app root. There are no API routes, databases, server secrets, or rewrites to configure. HTTPS (or localhost) is necessary for clipboard, service workers, and WebGPU.

### ChatGPT Sites

The live app is also hosted using Sites with public audience access. `.openai/hosting.json` records the project identity and `dist` static output. Updating this deployment requires the project owner's Sites access. **Forks should remove or replace this identity before creating their own Site.** `npm run build` is sufficient for ordinary static hosts; the Sites publishing workflow handles source synchronization and deployment separately.

## Optional on-device AI

Open **Settings & about → Private AI studio → Load free local model**. Once loaded, choose **Local AI** in the composer.

- Model: `Llama-3.2-1B-Instruct-q4f32_1-MLC`.
- Roughly 900 MB downloaded on first use, cached by the browser. About 1.2 GB available GPU memory is recommended; actual requirements depend on the browser/device.
- Requires a browser with WebGPU. Current desktop Chrome/Edge are good targets; support varies on phones and embedded browsers.
- Download and generation run in a Web Worker. Generation is bounded to 45 seconds per character and 150 output tokens per character.
- The model must be loaded into memory again in a new session; cached files normally avoid a repeat network download.
- Closing Settings during initialization cancels that download. “Remove downloaded model” releases the worker and clears WebLLM’s model cache.
- Model files are fetched from Hugging Face and MLC's official GitHub repository. No prompt is sent to those providers.
- Unusable, rejected, or timed-out replies fall back per character to Instant material. The thread and individual replies disclose mixed AI/Instant output. Good AI replies are preserved.
- A small model can miss the joke, repeat itself, or produce an awkward response. Instant mode remains the reliable zero-download option.
- [WebLLM documentation](https://webllm.mlc.ai/docs/) · [Model and license](https://huggingface.co/mlc-ai/Llama-3.2-1B-Instruct-q4f32_1-MLC)

## Data and privacy

Everything you create is kept in `localStorage` under `heckle:v1`. The collection is capped at 120 threads and 100 bookmarks; bookmarked threads are retained ahead of unbookmarked history. Likes and follows are private preferences, not public engagement statistics. Export a backup before clearing browser data or changing devices.

Share links encode the selected thread in the URL **fragment**. Fragments are not part of an HTTP request, but anyone with the complete link can decode and read its content. Do not put private information into a link you intend to share publicly. Shared links cannot be revoked centrally; deleting local history does not delete a link someone else has already copied.

There are no analytics SDKs, trackers, or advertising cookies. Fonts and illustrations are self-hosted. The static hosting provider receives standard request metadata such as IP address. Opting into Local AI contacts third parties to download public model files.

All rendered user text goes through React text nodes; there is no user HTML rendering. Backups and links are schema-validated and size-bounded before use. Basic guardrails reject direct threats, slurs, and private-address requests; this is not a comprehensive moderation system.

## Project map

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Navigation, timeline, collection state, dialogs |
| `src/Composer.tsx` | Topic, cast, heat, Instant/AI creation flow |
| `src/Panels.tsx` | Threads, replies, image export, settings, backups |
| `src/components.tsx` | Original SVG characters and reusable UI |
| `src/data.ts` | Cast, daily prompts, original editorial feed |
| `src/engine.ts` / `src/scenarios.ts` | Instant comedy engine and situational writing |
| `src/ai.ts` / `src/ai.worker.ts` | Optional local model lifecycle and inference |
| `src/share.ts` | Bounded share codec, plain text and PNG generation |
| `src/storage.ts` | Schema validation, persistence, history limits |
| `scripts/service-worker.mjs` | Production offline cache generation |
| `tests/core.test.ts` | Core flow, malformed input, sharing, persistence tests |
| `docs/QA.md` | Release verification and manual regression checklist |

## Honest boundaries

This release has no server-side accounts, public user posting, global follower/like counts, cloud synchronization, or hosted LLM endpoint. Editorial posts are identified as fictional material; generated threads identify their source. Reply continuations use Instant mode even when the original thread was generated by Local AI. Shared links have generic social-preview metadata because their contents live in the URL fragment; download a PNG for a visual preview on other platforms.

Those are architectural choices for an immediately usable free product, not hidden mock buttons. Adding a real public community would require an identity system, durable storage, abuse controls, and a separate operating-cost decision. No paid service is enabled by this repository.

## Attribution and license

Application code and original editorial material: MIT, see [LICENSE](LICENSE). Original SVG avatars are included under the same license. Fonts are distributed through Fontsource under their SIL Open Font License; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Model files are downloaded separately and retain Meta's Llama license. All characters are fictional parodies; no public figure or social network is affiliated with or endorses this app.
