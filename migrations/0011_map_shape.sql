-- Preserve the existing map_preset size constraint and all battle records.
-- Previously saved games remain axial. New games can opt into rectangular bounds.
ALTER TABLE games ADD COLUMN map_shape TEXT NOT NULL DEFAULT 'axial'
 CHECK(map_shape IN ('axial','rectangular'));
