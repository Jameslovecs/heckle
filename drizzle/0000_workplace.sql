CREATE TABLE actors (token_hash TEXT PRIMARY KEY, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE posts (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, company TEXT NOT NULL, channel TEXT NOT NULL, mood TEXT NOT NULL CHECK(mood IN ('roast','win','confession')), source TEXT NOT NULL CHECK(source IN ('editorial','community')), author_hash TEXT REFERENCES actors(token_hash), author TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','removed','held')), moderation_hold INTEGER NOT NULL DEFAULT 0, poll_options TEXT);
--> statement-breakpoint
CREATE INDEX posts_feed ON posts(status, created_at DESC);
--> statement-breakpoint
CREATE INDEX posts_company ON posts(company, status, created_at DESC);
--> statement-breakpoint
CREATE INDEX posts_owner ON posts(author_hash, created_at DESC);
--> statement-breakpoint
CREATE TABLE comments (id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES posts(id), body TEXT NOT NULL, author_hash TEXT REFERENCES actors(token_hash), author TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'community', created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','removed','held')), moderation_hold INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX comments_thread ON comments(post_id, status, created_at);
--> statement-breakpoint
CREATE TABLE reactions (post_id TEXT NOT NULL REFERENCES posts(id), actor_hash TEXT NOT NULL REFERENCES actors(token_hash), kind TEXT NOT NULL CHECK(kind IN ('laugh','same','cheer')), PRIMARY KEY(post_id, actor_hash));
--> statement-breakpoint
CREATE TABLE votes (post_id TEXT NOT NULL REFERENCES posts(id), actor_hash TEXT NOT NULL REFERENCES actors(token_hash), choice INTEGER NOT NULL CHECK(choice >= 0 AND choice < 4), PRIMARY KEY(post_id, actor_hash));
--> statement-breakpoint
CREATE TABLE reports (target_kind TEXT NOT NULL CHECK(target_kind IN ('post','comment')), target_id TEXT NOT NULL, actor_hash TEXT NOT NULL REFERENCES actors(token_hash), reason TEXT NOT NULL, created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open', PRIMARY KEY(target_kind,target_id,actor_hash));
--> statement-breakpoint
CREATE INDEX reports_queue ON reports(status, created_at DESC);
--> statement-breakpoint
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX rate_expiry ON rate_limits(expires_at);
