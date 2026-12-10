# Workplace release verification

## Automated checks

`npm run check` runs strict TypeScript compilation and 89 tests, including 18 new workplace cases on the actual Cloudflare Worker runtime with a local D1 database. The earlier 71 cases protect legacy share codecs, storage and writing behavior.

Workplace coverage includes protected/idempotent editorial setup; cross-visitor public reads; author-only edit, remove and restore; retry-safe post and comment creation; replaceable reactions; poll change/removal and bounds; stable per-thread nicknames; reply removal/restoration; company and multi-company filters; literal SQL search; bookmark IDs; pagination; report-triggered holds; moderator restoration; CORS; authentication; session limits; input validation; original editorial validation; Unicode and literal markup.

`npm run test:built` exercises the production Worker artifact: HTML, referenced JS assets, real D1 posting, per-post social metadata, Unicode, escaping of user-provided markup and literal replacement characters, cache headers and 404s.

## Browser verification completed locally

- Desktop three-column forum layout inspected.
- Mobile 390 × 844 layout inspected; document width and scroll width both 390 px.
- Anonymous company-tagged post with a two-option poll created.
- Poll vote displayed as one real vote with percentages.
- Public reply appeared with the author's same thread nickname; reply count updated.
- Public sharing dialog, copy-link action and PNG download completed.
- Company directory and follow control exercised.
- Boss translator phrase selection changed the visible translation.
- No model, email or external account needed for these flows.

## Release verification

Before publishing: run `npm run check`, `npm run build`, `npm run test:built`, dependency audit and a secret scan. After publishing: inspect both HTTPS frontends, test a temporary live post with a second anonymous identity, and remove that test post from public view afterward. Verify the protected moderator queue and current commit's GitHub Pages workflow.

## Known boundaries

Browser interactions above were verified in desktop Chromium, including its 390 px viewport. They are not exhaustive testing on physical iOS/Android devices or all assistive technologies. No load, penetration or comprehensive moderation assessment is claimed. The basic filters and rate limits cannot prevent every abuse pattern. Community reactions are one per browser identity, not verified person.
