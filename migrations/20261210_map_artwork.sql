-- Keep the physical environment compatible with existing saved battles.
ALTER TABLE games ADD COLUMN map_artwork TEXT CHECK(map_artwork IS NULL OR map_artwork IN ('normal-space','hyperspace','nebula','electromagnetic-storm'));
