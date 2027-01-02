"""Reproduce the Flak Cannon source subset with PyMuPDF 1.26.6."""
import argparse
import hashlib
import importlib.util
from pathlib import Path
import xml.etree.ElementTree as ET

import fitz

PDF_SHA = "f26cbb867abdba510e935b362ca23be70b327798cd32c59f7e48285668430c30"
SVG_SHA = "88288771a06dfbc5d4f16561ee48b7ae8e049dfe325b761065a9fd1e8b3db559"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if hashlib.sha256(args.pdf.read_bytes()).hexdigest() != PDF_SHA:
        parser.error("Expected the reviewed League-2 PDF")
    spec = importlib.util.spec_from_file_location("source_artwork", Path(__file__).with_name("source-artwork.py"))
    art = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(art)
    with fitz.open(args.pdf) as pdf:
        root = ET.fromstring(pdf[87].get_svg_image(text_as_path=True))
    for index, node in enumerate(root.iter()):
        if node.tag in art.TAGS and not node.get("id"):
            node.set("id", "telgar" + str(index))
    # The drawing order interleaves the preceding railgun title with this card.
    ranges = [(2002, 2162), (2165, 2172), (2582, 2589), (2786, 2801)]
    ids = ["telgar" + str(i) for start, end in ranges for i in range(start, end)]
    svg = art.extract_tree(root, ids, [0, 0, 612, 792])
    ET.register_namespace("", art.S[1:-1])
    ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
    output = ET.tostring(svg, encoding="utf8", xml_declaration=True)
    if hashlib.sha256(output).hexdigest() != SVG_SHA:
        parser.error("Source subset changed. Check the PyMuPDF version and review the selection.")
    with args.output.open("xb") as stream:
        stream.write(output)


if __name__ == "__main__":
    main()
