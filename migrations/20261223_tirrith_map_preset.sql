-- Keep legacy size and shape constraints intact; custom maps have a separate identity.
ALTER TABLE games ADD COLUMN custom_map_preset TEXT DEFAULT NULL CHECK(custom_map_preset IS NULL OR custom_map_preset='tirrith_system');
