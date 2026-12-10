ALTER TABLE games ADD COLUMN terrain_type TEXT NOT NULL DEFAULT 'clear-space' CHECK(terrain_type IN ('clear-space','hyperspace','nebula'));
ALTER TABLE games ADD COLUMN terrain_hazards_json TEXT NOT NULL DEFAULT '[]';
