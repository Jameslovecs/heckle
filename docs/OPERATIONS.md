# Operating Heckle

## First deployment

1. Configure `ADMIN_TOKEN` and `RATE_SECRET` as separate secret runtime variables.
2. Deploy the Worker and schema using Sites. Keep the site audience public.
3. Call the protected `POST /api/admin/seed` endpoint once with JSON `{}`. Retrying does not duplicate posts.
4. Verify `/api/health`, a public feed, an anonymous post, and a second visitor's reply.
5. Open `/#admin` and verify the moderation queue accepts the owner key. Never paste this key into a public issue, post, screenshot or client environment variable.

The local preview key is intentionally non-secret and only supplied by the local scripts. Production has its own secret. Production secrets are absent from source, build artifacts and GitHub Actions.

## Moderation

Readers report a post or reply using its menu. Reports carry a short selected reason and an anonymous identity hash. Three distinct identities reporting the same published item place it on hold. This is a basic friction mechanism; it does not prove three independent people.

At `/#admin`, enter the owner key to view both open reports and held content. **Hold from public view** removes public availability and resolves the current reports. The held item remains visible to the moderator for later restoration. **Restore & resolve** publishes it and resolves reports. Authors cannot restore a moderator-held item themselves. Authors can still read their own held content.

For a known ID, an operator may call `POST /api/admin/moderate` with JSON `{ "id": "...", "kind": "post", "action": "hold" }` (or `comment` / `restore`) and the bearer admin key. There is no irreversible-delete endpoint in this release.

Review reports regularly. There is no notification service or guaranteed review time. Use the hosting provider's Worker logs for unexpected API failures; the application logs errors, not submitted post bodies or credentials.

## Basic limits

| Action | Limit |
| --- | --- |
| Create anonymous identity | 12 per connection bucket per hour |
| New posts | 6 per identity and 18 per connection bucket per hour |
| Replies | 30 per identity and 90 per connection bucket per hour |
| Reactions | 120 per identity per hour |
| Poll changes | 60 per identity per hour |
| Reports | 12 per identity and 24 per connection bucket per day |

Connection buckets hash the provider-supplied address with a private secret and UTC day. Raw addresses are not stored in application tables. Limits use fixed windows, so they are approximate boundaries rather than a sliding-window guarantee. Shared office networks may share a bucket. Expired buckets are removed opportunistically.

Public reading has no application-level per-reader quota; hosting quotas still apply. Watch resource usage if traffic grows. Do not silently enable paid services. Stronger abuse resistance, backups/export operations, alerting and staffed review need an explicit operating plan as usage grows.

## User recovery

The guest key lives in `localStorage` under `heckle:guest:v2`. Treat it like a password. Never include it in public share URLs. Without it, authorship cannot be recovered through an email login. Different browser profiles and the two public origins have separate keys.

Posts removed by their author stay under **Your posts** and can be restored unless moderation has held them. Bookmarks and followed boards are device-local. Old version-one data is untouched and can be downloaded from **About & privacy**.

## Schema and release changes

Applied SQL migrations are immutable. Add the next numbered file for schema changes and run the integration suite. Editorial seeding uses `INSERT OR IGNORE`; copy changes in source do not rewrite already-published editorial posts. Any future editorial update should be an explicit bounded maintenance action.

GitHub Pages deploys the frontend only. Keep the Worker CORS allowlist and canonical client URL aligned if domains change. Rollbacks should preserve the D1 binding and use backward-compatible migrations. Do not detach a production database to fix a frontend issue.
