"""Temporary diagnostic: normalise the legacy sfnt and verify outline/metric equivalence."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen

source = Path("public/fonts/babylon5.ttf")
original = TTFont(source, recalcTimestamp=False)
out = Path("/tmp/b5-font-diagnostic")
out.mkdir(exist_ok=True)
def snapshot(font):
    glyphs = font.getGlyphSet()
    outlines = {}
    for name in font.getGlyphOrder():
        pen = RecordingPen()
        glyphs[name].draw(pen)
        outlines[name] = pen.value
    return (font.getBestCmap(), dict(font["hmtx"].metrics),
            outlines, [(k.version, k.coverage, dict(k.kernTable)) for k in font["kern"].kernTables])
expected = snapshot(original)
print("FONTTOOLS source glyph count:", len(original.getGlyphOrder()), "mapped:", len(expected[0]), flush=True)
for flavor, name in [(None,"normalised.ttf"), ("woff2","normalised.woff2")]:
    font = TTFont(source, recalcTimestamp=False)
    font.ensureDecompiled()
    font.flavor = flavor
    candidate = out / name
    font.save(candidate)
    check = TTFont(candidate)
    assert snapshot(check) == expected, "FontTools changed outlines, cmap, metrics or kerning"
    print("FONTTOOLS candidate", name, candidate.stat().st_size, "outline/mapping/metrics/kerning identical", flush=True)
