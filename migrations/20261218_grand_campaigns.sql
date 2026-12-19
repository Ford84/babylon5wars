-- Additive. Membership IDs are fixed at creation; consent lives in the snapshot.
CREATE TABLE grand_campaigns (
 id TEXT PRIMARY KEY NOT NULL,
 revision INTEGER NOT NULL CHECK (revision >= 0),
 state_json TEXT NOT NULL CHECK (json_valid(state_json)),
 creation_hash TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK (json_extract(state_json, '$.id') IS id),
 CHECK (json_extract(state_json, '$.revision') IS revision),
 CHECK (json_extract(state_json, '$.schemaVersion') IS 1)
);
CREATE TABLE grand_campaign_members (
 campaign_id TEXT NOT NULL REFERENCES grand_campaigns(id),
 user_id TEXT NOT NULL REFERENCES users(id),
 PRIMARY KEY (campaign_id, user_id)
);
CREATE INDEX grand_campaign_member_user ON grand_campaign_members(user_id, campaign_id);
