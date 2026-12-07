"""Reproducible original SCS PDF to editable SVG conversion.

Usage: python scripts/import-scs.py source.pdf public/images/ship-live.svg --report report.json
Install the pinned scripts/scs-requirements.txt. Unknown fonts fail closed unless
explicitly mapped in a reviewed JSON file. No source PDFs or font binaries copied.
"""
import argparse
import hashlib
import json
import pathlib
import xml.etree.ElementTree as ET
import fitz

SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
FONTS = {"City": "City", "BadlocICG": "Badloc ICG",
         "EngraversGothicBT": "Engravers Gothic BT",
         "OmniBlack": "Omni Black", "OCR": "OCR-A BT"}
PINNED_VERSION = "1.26.7"

def sha256(data):
    return hashlib.sha256(data).hexdigest()

def normalize_pdf_placeholders(root):
    """Preserve one character per source position, including nested tspans."""
    for element in root.iter():
        if element.text:
            # PDF tab placeholders occupy a positioned glyph but draw no ink.
            element.text = element.text.replace("\ufffd", " ")

def convert_bytes(pdf, font_map=None):
    if fitz.VersionBind != PINNED_VERSION:
        raise ValueError(f"Expected PyMuPDF {PINNED_VERSION}, got {fitz.VersionBind}")
    mapping = dict(FONTS)
    if font_map:
        for key, value in font_map.items():
            if key in FONTS or not isinstance(value, str) or not value.strip():
                raise ValueError(f"Invalid reviewed font override: {key}")
            mapping[key] = value
    with fitz.open(stream=pdf, filetype="pdf") as doc:
        if len(doc) != 1:
            raise ValueError("Expected a single-page SCS PDF")
        page = doc[0]
        if tuple(page.rect) != (0, 0, 612, 792) or page.rotation != 0:
            raise ValueError("Unexpected SCS page coordinates or rotation")
        root = ET.fromstring(page.get_svg_image(text_as_path=False))
    if root.get("viewBox") != "0 0 612 792":
        raise ValueError("Unexpected SVG viewBox")
    normalize_pdf_placeholders(root)
    fonts = {}
    unknown = set()
    count = 0
    for element in root.iter():
        if element.tag == f"{{{SVG}}}text":
            family = element.get("font-family")
            italic = element.get("font-style") == "italic"
            if family not in mapping:
                unknown.add(str(family))
                continue
            target = "City Medium Italic" if family == "City" and italic else mapping[family]
            element.set("font-family", target)
            element.set("font-weight", "500" if family == "City" and not italic else "400")
            fonts[family + (":italic" if italic else "")] = target
            count += 1

    if unknown:
        raise ValueError("Unmapped fonts: " + ", ".join(sorted(unknown)))
    if not count:
        raise ValueError("No editable text extracted")
    result = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    report = {"source_sha256": sha256(pdf), "svg_sha256": sha256(result),
              "pymupdf": fitz.VersionBind, "viewBox": root.get("viewBox"),
              "editable_text_elements": count, "font_mapping": fonts,
              "reviewed_overrides": dict(font_map or {}),
              "geometry_elements": sum(1 for e in root.iter()
                if e.tag in {f"{{{SVG}}}{tag}" for tag in ("path", "rect", "use", "image")}),
              "visual_acceptance": "pending"}
    return result, report

def convert(source, destination, report_path=None, font_map=None, schematic=None):
    pdf = pathlib.Path(source).read_bytes()
    data, report = convert_bytes(pdf, font_map)
    # Original path-based companion and editable SVG from the same PDF.
    if schematic:
        if pathlib.Path(schematic).resolve() == pathlib.Path(destination).resolve():
            raise ValueError('Static and editable SVG paths must be distinct')
        with fitz.open(stream=pdf, filetype='pdf') as doc:
            static = doc[0].get_svg_image(text_as_path=True).encode('utf-8')
        output_static = pathlib.Path(schematic)
        output_static.parent.mkdir(parents=True, exist_ok=True)
        output_static.write_bytes(static)
    output = pathlib.Path(destination)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(data)
    if report_path:
        path = pathlib.Path(report_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{destination}: {report['editable_text_elements']} editable text elements")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("destination")
    parser.add_argument("--report")
    parser.add_argument("--schematic", help="Optional original path-based SVG companion")
    parser.add_argument("--font-map", help="Reviewed JSON object mapping additional PDF font families to installed CSS faces")
    args = parser.parse_args()
    convert(args.source, args.destination, args.report,
            json.loads(pathlib.Path(args.font_map).read_text(encoding="utf-8")) if args.font_map else None, args.schematic)
