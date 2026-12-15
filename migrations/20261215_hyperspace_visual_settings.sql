-- One global presentation-only configuration, independent of saved battles.
CREATE TABLE IF NOT EXISTS hyperspace_visual_settings (
 id INTEGER PRIMARY KEY CHECK(id=1),
 settings_json TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0)
);
INSERT OR IGNORE INTO hyperspace_visual_settings(id,settings_json,revision) VALUES (1,'{"intensity":0.85,"speed":0.65,"scale":5.3,"turbulence":2.5,"density":0,"contrast":1,"glow":1,"red":1,"green":1,"blue":1}',0);
