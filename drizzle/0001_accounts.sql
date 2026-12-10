CREATE TABLE accounts (actor_hash TEXT PRIMARY KEY REFERENCES actors(token_hash), company TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE guest_claims (guest_hash TEXT PRIMARY KEY REFERENCES actors(token_hash), account_hash TEXT NOT NULL REFERENCES accounts(actor_hash), claimed_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX guest_claims_account ON guest_claims(account_hash);
