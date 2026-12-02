"""Convert original SCS PDFs to SVG retaining PDF glyph positions and text.
Usage: python scripts/import-scs.py source.pdf public/images/ship-live.svg
Requires PyMuPDF. Original PDFs and font binaries are not copied.
"""
import argparse
import pathlib
import xml.etree.ElementTree as ET
import fitz

SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
FONTS = {"City": "City", "BadlocICG": "Badloc ICG",
         "EngraversGothicBT": "Engravers Gothic BT",
         "OmniBlack": "Omni Black", "OCR": "OCR-A BT"}

def convert(source, destination):
    with fitz.open(source) as doc:
        page = doc[0]
        if tuple(page.rect) != (0, 0, 612, 792):
            raise ValueError("Unexpected SCS page coordinates")
        root = ET.fromstring(page.get_svg_image(text_as_path=False))
    count = 0
    for element in root.iter():
        if element.tag == f"{{{SVG}}}text":
            family = element.get("font-family")
            if family not in FONTS:
                raise ValueError(f"Unmapped font: {family}")
            italic = element.get("font-style") == "italic"
            element.set("font-family", "City Medium Italic" if family == "City" and italic else FONTS[family])
            element.set("font-weight", "500" if family == "City" and not italic else "400")
            count += 1
        if element.text:
            # PDF tab placeholders occupy a positioned glyph but draw no ink.
            element.text = element.text.replace("\ufffd", " ")
    if not count:
        raise ValueError("No editable text extracted")
    pathlib.Path(destination).parent.mkdir(parents=True, exist_ok=True)
    ET.ElementTree(root).write(destination, encoding="utf-8", xml_declaration=True)
    print(f"{destination}: {count} editable text elements")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("destination")
    args = parser.parse_args()
    convert(args.source, args.destination)
