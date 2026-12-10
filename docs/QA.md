# Release verification

Release checked on December 8, 2026 (America/Los_Angeles).

## Automated checks

`npm run check` runs TypeScript and 71 tests covering:

- Every character and heat level produces a valid thread.
- Focused scenario matching, cast bounds, deduplication, and input boundaries.
- Profanity filtering in Gentle and clean Savage modes.
- Reply generation using the recognized follow-up scene, with avoidance of existing lines.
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
| Production asset URLs | HTML, JS, CSS, manifest, and icon resources returned HTTP 200 with appropriate content types |
| Public Sites deployment | Anonymous HTTPS 200; production assets loaded; Instant roast creation completed |
| GitHub Pages mirror | Deployment workflow succeeded; anonymous HTTPS 200; shared thread rendered from the repository subpath |
| Offline cache | Removed after a reload regression; static online navigation is the supported release behavior |

## Verification limits

- **Offline navigation:** not supported in this release. An initial service-worker cache produced a blank reload during browser QA. The worker was retired and the app includes a one-time migration that unregisters that cache without touching local collections. Instant generation works without further network requests after the app has loaded.
- **Device coverage:** Safari, Firefox, physical iOS/Android devices, and low-memory WebGPU hardware were not exhaustively tested. A live three-character test exposed unusable small-model output; the release now automatically fills failed slots with visibly labeled Instant material rather than losing the whole thread. Local AI compatibility and speed vary. Instant mode does not require WebGPU.
- **Native sharing:** PNG download, copied text, and copied links are implemented. Native OS share-sheet completion depends on the visitor's browser and was not used to send content to another person.
- No load test is needed for a serverless API because there is no application API; static-host bandwidth and service limits still apply.
- No public multi-user posting, hosted model, global metrics, or cross-device account synchronization is provided.

## Manual regression checklist

1. Open the production site without signing in. Check the mobile and desktop feed.
2. Compose with 8–500 characters. Try no selected characters, one character, three, and an attempted fourth.
3. Generate each heat level. Enable Keep it clean and inspect the thread and exported image.
4. Reply, remix, bookmark, and reload. Check Your posts and Bookmarks.
5. Copy a share URL into another browser/device. Verify it works without previous local data.
6. Download the PNG, including a long setup and a long word; inspect clipping and attribution.
7. Export a backup. Change a preference. Restore the file. Try an invalid JSON file and confirm the current collection remains intact.
8. Follow/unfollow characters and check the Following feed. Search by topic and name. Hide and restore a post.
9. On a compatible desktop GPU, load Local AI, create a roast, and remove the cached model. Check unsupported-browser and interrupted-download feedback.
10. Reload the published site, including after a deployment update. Confirm the app and saved collection render. Offline reload is intentionally unsupported.
11. Run `npm run check`, `npm run build`, and `npm audit` before publishing.

## Simplified interface update

The interface now uses a white, continuous timeline, system fonts, For you / Following tabs, an inline Home composer, a character list, and compact mobile navigation. Marketing panels and the illustrated hero were removed. Sharing images, app icons, and social previews use the same black-and-white styling.

Browser regression checks for this update covered inline generation with three characters, a follow-up reply, bookmarks surviving a reload, copied share links, Explore search, character profiles, and mobile composer submission. The 390px mobile layout had no horizontal overflow. TypeScript and all 45 existing tests passed. The comedy engines, storage format, and share-link format are unchanged.


## Writing and sharing update

This pass reviewed comedy writing interviews, character-led social accounts, real short-form posts, and sharing research. Sources and the decisions they informed are in [COMEDY.md](COMEDY.md). All new app material was written for Heckle; third-party jokes were not imported.

- Replaced assembled openings/endings with 608 complete written lines, refreshed the feed with 40 items, and added eight cast conversations.
- Added checks for full scene/cast coverage, 280-character material bounds, specific scene priority, real prices, nonrepeating selection, tone pools, follow-up context, existing editorial bookmarks, single-reply sharing, and boilerplate/overlong AI fallback.
- Verified desktop creation and a new-topic follow-up, bookmarks after reload, and single-reply link/copy/PNG controls in the browser.
- Opened a copied quote link on a different local origin with no existing collection; exactly one character reply and its context rendered.
- Downloaded and visually inspected the 1080px quote-first PNG with the joke, name, prompt, and parody attribution.
- At 390 × 844, verified the shared thread, composer, and Remix. All three selected characters changed their jokes. The rendered page width and scroll width were both 390px, with no console errors observed in that session.
- Existing local AI download/inference coverage above comes from the original release. This pass changes the prompt and output checks; automated fallback checks do not establish the new prompt's comedic quality on every GPU or model run.

Humor and sharing behavior require real readers. The automated suite checks correctness, coverage, and limits; it does not score funniness or predict virality.
