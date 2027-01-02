"""Update the Stage 10.3G title and restore the earlier supplied portrait.

The portrait was embedded in the #430 playable conversion at commit
7f7a8f0ff69930639be84f81a8554edf09727857. Its bytes are retained unchanged.
Requires lxml. Run with the facing SVG, portrait JPEG and output path.
"""
import argparse
import base64
import hashlib
from lxml import etree as ET

SOURCE_SHA256 = "22a68c56b15acc5b359f8689e90676d7f7dbcece31b719a38293ed80bad9e5ae"
PORTRAIT_SHA256 = "79fe26a1d855e5106a55855d152a3290c270d78f3939ab36a4f7783a45cc146b"
SVG = "http://www.w3.org/2000/svg"
XLINK = "{http://www.w3.org/1999/xlink}href"

def run(source, portrait, output):
    raw = open(source, "rb").read()
    image = open(portrait, "rb").read()
    if hashlib.sha256(raw).hexdigest() != SOURCE_SHA256:
        raise ValueError("Review the title placement for a different sheet")
    if hashlib.sha256(image).hexdigest() != PORTRAIT_SHA256:
        raise ValueError("Unexpected portrait")
    root = ET.fromstring(raw)
    first = root.xpath('//*[local-name()="use" and @*[local-name()="href"]="#scs-actual-glyph-0"]')[0]
    title = first.getparent()
    if len(title) != 36 or any(not e.get(XLINK, "").startswith("#scs-actual-glyph-") for e in title):
        raise ValueError("Unexpected title group")
    for child in list(title):
        title.remove(child)
    # Reuse the title face's original capital and lower-case outlines.
    words = [[9,7,8,0,1,2,1,3,4,5,6,7,8],
             [9,7,8,10,5,1,11,11,4,5,6,7,8]]
    advances = {0:8.112,1:8.112,2:8.112,3:7.826,4:8.736,5:6.994,
                6:3.874,7:8.112,8:8.112,9:8.112,10:8.112,11:3.64}
    factor = 1.2
    width = (sum(advances[g] for word in words for g in word) + 3.016)*factor
    x = 357.5-width/2
    for wi, word in enumerate(words):
        if wi:
            x += 3.016*factor
        for glyph in word:
            use = ET.SubElement(title, "{"+SVG+"}use")
            use.set(XLINK, "#scs-actual-glyph-"+str(glyph))
            use.set("transform", f"translate({x:.5f} -745.5) scale(0.0208 -0.0208)")
            x += advances[glyph]*factor
    title.set("aria-label", "Confederation Constellation")
    title.set("data-sheet-title", "Confederation Constellation")
    old = root.xpath('//*[local-name()="image" and @id="image_2"]')[0]
    parent = old.getparent()
    parent.attrib.pop("transform", None)
    old.set("x", "18")
    old.set("y", "18")
    old.set("width", "194.47")
    old.set("height", "109.3")
    old.set("preserveAspectRatio", "xMidYMid slice")
    old.set("data-constellation-portrait", "true")
    old.set(XLINK, "data:image/jpeg;base64,"+base64.b64encode(image).decode("ascii"))
    ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("portrait")
    parser.add_argument("output")
    args = parser.parse_args()
    run(args.source, args.portrait, args.output)
