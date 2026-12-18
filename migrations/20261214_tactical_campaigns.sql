-- Additive campaign store. Does not alter any existing battle or account table.
CREATE TABLE tactical_campaigns (
 id TEXT PRIMARY KEY NOT NULL,
 revision INTEGER NOT NULL CHECK (revision >= 0),
 state_json TEXT NOT NULL CHECK (json_valid(state_json)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK (json_extract(state_json, '$.id') IS id),
 CHECK (json_extract(state_json, '$.revision') IS revision),
 CHECK (json_extract(state_json, '$.schemaVersion') IS 1)
);
