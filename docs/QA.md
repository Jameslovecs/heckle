# Release verification

Release checked on December 8, 2026 (America/Los_Angeles).

## Automated checks

`npm run check` runs TypeScript and 45 tests covering:

- Every character and heat level produces a valid thread.
- Focused scenario matching, cast bounds, deduplication, and input boundaries.
- Profanity filtering in Gentle and clean Savage modes.
- Reply generation with exact input context and avoidance of existing lines.
- Unicode and literal HTML round-trips through self-contained share links.
- Rejection of malformed, oversized, or damaged share links.
- Import validation, unknown characters, non-finite dates, duplicate IDs, and threads without character posts.
- Backup round-trips, update-in-place behavior, bounded history, and bookmark retention.
- Stable daily inspiration and editorial data validity.
- Preservation of successful AI replies when another character fails; explicit per-character fallback, full-fallback labeling, output guardrails, and provenance round-trips.

The production build succeeds. `npm audit` reports zero known vulnerabilities for the installed lockfile as of this release. A source scan found no GitHub tokens, OpenAI keys, AWS access keys, or private-key headers. This scan supplements, but does not constitute, a complete security audit.

## Browser checks performed

Desktop viewport: 1280 × 720. Phone viewport: 390 × 844. The phone check is responsive browser emulation, not a physical-device test.

| Check | Observed result |
| --- | --- |
| Create a 3-character Friday-meeting roast | Correct setup, distinct character posts, Instant source label |
| Add a follow-up and select respondent | User message and character reply appended |
| Bookmark a thread | Saved state and collection persisted after reload |
| Open share link on a different origin with empty local storage | Complete shared thread rendered; save available |
| Copy link | Clipboard received a self-contained URL |
| Download PNG | Valid 1080-pixel-wide image; inspected for wrapping and parody attribution |
| Export JSON backup | Download completed |
| Change default heat, restore backup | Original Spicy preference restored from exported file |
| Character directory and name search | Search for Snoop reduced directory to the correct character |
| Mobile navigation and creation | Composer, cast choices, submission, and thread all usable at 390px |
| Optional Local AI | Model downloaded and loaded; one-character original generation completed in WebGPU worker |
| Notification over modal | Confirmation visibly rendered above the settings dialog |
| Production precache URLs | All HTML, JS, CSS, font, manifest, and icon resources returned HTTP 200 with appropriate content types |
| Public Sites deployment | Anonymous HTTPS 200; production assets loaded; Instant roast creation completed |
| GitHub Pages mirror | Deployment workflow succeeded; anonymous HTTPS 200; shared thread rendered from the repository subpath |
| Service-worker registration | Browser reported an active offline cache |

## Verification limits

- **Offline navigation:** cache installation was confirmed, but stopping the local preview server and reloading through the embedded browser produced a blank navigation. Offline reload is not considered verified in that environment. The app exposes cache status in Settings; do not treat active registration as a guarantee of offline navigation in every browser. The main online flow does not depend on a service worker.
- **Device coverage:** Safari, Firefox, physical iOS/Android devices, and low-memory WebGPU hardware were not exhaustively tested. A live three-character test exposed unusable small-model output; the release now automatically fills failed slots with visibly labeled Instant material rather than losing the whole thread. Local AI compatibility and speed vary. Instant mode does not require WebGPU.
- **Native sharing:** PNG download, copied text, and copied links are implemented. Native OS share-sheet completion depends on the visitor's browser and was not used to send content to another person.
- No load test is needed for a serverless API because there is no application API; static-host bandwidth and service limits still apply.
- No public multi-user posting, hosted model, global metrics, or cross-device account synchronization is provided.

## Manual regression checklist

1. Open the production site without signing in. Check the mobile and desktop feed.
2. Compose with 8–500 characters. Try no selected characters, one character, three, and an attempted fourth.
3. Generate each heat level. Enable Keep it clean and inspect the thread and exported image.
4. Reply, remix, bookmark, and reload. Check Your roasts and Saved roasts.
5. Copy a share URL into another browser/device. Verify it works without previous local data.
6. Download the PNG, including a long setup and a long word; inspect clipping and attribution.
7. Export a backup. Change a preference. Restore the file. Try an invalid JSON file and confirm the current collection remains intact.
8. Follow/unfollow characters and check the Following feed. Search by topic and name. Hide and restore a post.
9. On a compatible desktop GPU, load Local AI, create a roast, and remove the cached model. Check unsupported-browser and interrupted-download feedback.
10. In a standard browser, wait for offline cache readiness, switch offline, and reload. Confirm Instant mode and saved collection remain available; record browser-specific failures.
11. Run `npm run check`, `npm run build`, and `npm audit` before publishing.
