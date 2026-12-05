ALTER TABLE games ADD COLUMN shipyard_test INTEGER NOT NULL DEFAULT 0 CHECK(shipyard_test IN (0,1));
CREATE TABLE shipyard_test_approvals (
 owner_id TEXT NOT NULL, design_id TEXT NOT NULL, revision INTEGER NOT NULL,
 hull_json TEXT NOT NULL, review_note TEXT NOT NULL, approved_cp INTEGER NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(owner_id,design_id,revision),
 FOREIGN KEY(owner_id,design_id,revision) REFERENCES shipyard_revisions(owner_id,design_id,revision)
);
CREATE TABLE shipyard_battle_hulls (
 game_id TEXT PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
 hull_json TEXT NOT NULL
);
