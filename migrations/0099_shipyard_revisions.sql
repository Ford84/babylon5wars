-- Independent personal shipyard. Never joined to fleet selection or live battle state.
CREATE TABLE IF NOT EXISTS shipyard_revisions (
 owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 design_id TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 50),
 name TEXT NOT NULL,
 reference_id TEXT NOT NULL,
 model_id TEXT,
 review_state TEXT NOT NULL CHECK(review_state IN ('experimental','review-required','blocked')),
 snapshot_json TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(owner_id,design_id,revision)
);
CREATE INDEX IF NOT EXISTS shipyard_owner_recent ON shipyard_revisions(owner_id,created_at DESC);
