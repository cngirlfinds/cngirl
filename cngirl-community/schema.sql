CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS requests(
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL CHECK(status IN ('posting','pending','notifying','found','failed','needs_review')),
 created_at INTEGER NOT NULL,
 request_message_id TEXT,
 found_message_id TEXT,
 found_at INTEGER
);
CREATE INDEX IF NOT EXISTS requests_user_created ON requests(user_id,created_at);
