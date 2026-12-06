"""Isolated font repair equivalence check and diagnostic candidates."""
from pathlib import Path
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
from fontTools.pens.recordingPen import RecordingPen

source, repaired, out = map(Path, sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
def snapshot(font):
    glyphs = font.getGlyphSet()
    outlines = {}
    for name in font.getGlyphOrder():
        pen = RecordingPen()
        glyphs[name].draw(pen)
        outlines[name] = pen.value
    return (font.getGlyphOrder(), font.getBestCmap(), dict(font["hmtx"].metrics), outlines,
            [(k.version, k.coverage, dict(k.kernTable)) for k in font["kern"].kernTables])
original = TTFont(source, recalcTimestamp=False)
expected = snapshot(original)
fixed = TTFont(repaired, recalcTimestamp=False)
assert snapshot(fixed) == expected, "Minimal repair changed glyphs or metrics"
assert {(t.platformID,t.platEncID,t.format): t.cmap for t in fixed["cmap"].tables} == {(t.platformID,t.platEncID,t.format): t.cmap for t in original["cmap"].tables}
assert all(t.language == 0 for t in fixed["cmap"].tables)
print("PASS minimal repair preserves all original mappings, glyphs, metrics and kerning", len(expected[0]), len(expected[1]), flush=True)
for mode in ("normalised", "unicode-rebuilt"):
    for flavor, extension in ((None,"ttf"), ("woff2","woff2")):
        font = TTFont(repaired, recalcTimestamp=False)
        font.ensureDecompiled()
        if mode == "unicode-rebuilt":
            mapping = dict(font.getBestCmap())
            # Reconstruct the Unicode records from decoded mappings, not the malformed legacy encoding.
            tables = []
            for platform, encoding in [(0,3),(3,1)]:
                t = CmapSubtable.newSubtable(4)
                t.platformID, t.platEncID, t.language = platform, encoding, 0
                t.cmap = dict(mapping)
                tables.append(t)
            font["cmap"].tables = tables
        font.flavor = flavor
        dest = out / (mode + "." + extension)
        font.save(dest)
        assert snapshot(TTFont(dest)) == expected, "Rebuild changed glyphs or metrics"
        print("PASS equivalent", dest.name, dest.stat().st_size, flush=True)
