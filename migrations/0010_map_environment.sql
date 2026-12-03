ALTER TABLE games ADD COLUMN map_environment TEXT NOT NULL DEFAULT 'normal-space' CHECK(map_environment IN ('normal-space','hyperspace'));
