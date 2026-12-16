-- Independent map profiles; do not replace the existing hyperspace singleton.
CREATE TABLE IF NOT EXISTS map_visual_settings (
 kind TEXT PRIMARY KEY CHECK(kind IN ('normal-space','nebula','electromagnetic-storm','black-hole','black-hole-close')),
 settings_json TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0)
);
INSERT OR IGNORE INTO map_visual_settings(kind,settings_json,revision) VALUES
 ('normal-space','{"intensity":1,"starDensity":1,"starBrightness":1,"red":1,"green":1,"blue":1}',0),
 ('nebula','{"intensity":1,"starDensity":1,"starBrightness":1,"speed":0.65,"scale":1,"turbulence":1,"density":0,"contrast":1,"glow":1,"red":1,"green":1,"blue":1}',0),
 ('electromagnetic-storm','{"intensity":1,"starDensity":1,"starBrightness":1,"speed":0.65,"scale":1,"turbulence":1,"density":0,"contrast":1,"glow":1,"red":1,"green":1,"blue":1}',0),
 ('black-hole','{"intensity":1,"starDensity":1,"starBrightness":1,"red":1,"green":1,"blue":1,"discGlow":1,"discOpacity":1,"ringGlow":1,"particleGlow":1}',0),
 ('black-hole-close','{"intensity":1,"starDensity":1,"starBrightness":1,"red":1,"green":1,"blue":1,"discGlow":1,"discOpacity":1,"ringGlow":1,"particleGlow":1}',0);
