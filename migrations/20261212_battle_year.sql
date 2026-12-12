-- Undated existing battles are intentionally unchanged.
ALTER TABLE games ADD COLUMN battle_year INTEGER CHECK(battle_year IS NULL OR (battle_year BETWEEN 1 AND 9999));
