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

# Exact source digest and complete text run: match the existing typeface for the
# information role, not the unrecognised PDF font name. These four original
# Centauri SCSs were inspected against their source and neighbouring text runs.
REVIEWED_SOURCE_FONT_ROLES = {
    "9edb2bc80012617b29e40117d60be47fe25e54b6b1c1ab724106b1b4f1cda91e": {
        ("CityD", "SPECIAL NOTES"): ("City", "special-notes heading"),
        ("CityD", "See Raider Cestus Descriptionfor disposition of shadedboxes in reactor and cargo."): ("City", "special-notes body"),
    },
    "15368a00d0fb45ddb2f1da3c4ee8f1156df3c894f583feb30a7cdf71973e830c": {
        ("CityD", "SPECIAL NOTES"): ("City", "special-notes heading"),
        ("CityD", "Special Hull Arrangement(No Fwd/Aft Hits)"): ("City", "special-notes body"),
    },
    "dba34a6ec5bfc54edf2766f0469ea0bf6a2fa48039cd1af103e75203780677de": {
        ("Times", "\u00ad"): ("Badloc ICG", "ship title hyphen"),
    },
    "3d3dd440029edc7cd8187e7c5a296bd8c8c83a20734786fc556b0a539e51eedb": {
        ("CityD", "SPECIAL NOTES"): ("City", "special-notes heading"),
        ("CityD", "Restricted Deployment (10%)"): ("City", "special-notes body"),
    },
}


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
    source_roles = dict(REVIEWED_SOURCE_FONT_ROLES.get(sha256(pdf), {}))
    if font_map:
        for key, value in font_map.items():
            if key in FONTS:
                raise ValueError(f"Invalid reviewed font override: {key}")
            if isinstance(value, str) and value.strip():
                # Backwards-compatible per-source mapping for a single reviewed role.
                mapping[key] = value
            elif isinstance(value, list) and value:
                # Where one PDF font is used in several areas, map the exact run
                # to the existing face appropriate for that area.
                for item in value:
                    if (not isinstance(item, dict) or set(item) != {"text", "face", "role"}
                            or not isinstance(item["text"], str) or not item["text"]
                            or item["face"] not in FONTS.values()
                            or not isinstance(item["role"], str) or not item["role"].strip()):
                        raise ValueError(f"Invalid reviewed font role: {key}")
                    selector = (key, item["text"])
                    if selector in source_roles and source_roles[selector] != (item["face"], item["role"]):
                        raise ValueError(f"Conflicting reviewed font role: {key}")
                    source_roles[selector] = (item["face"], item["role"])
            else:
                raise ValueError(f"Invalid reviewed font override: {key}")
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
    role_reviews = []
    unknown = set()
    count = 0
    for element in root.iter():
        if element.tag == f"{{{SVG}}}text":
            family = element.get("font-family")
            italic = element.get("font-style") == "italic"
            run = "".join(element.itertext())
            role = source_roles.get((family, run))
            if family not in mapping and role is None:
                unknown.add(str(family))
                continue
            mapped = role[0] if role else mapping[family]
            target = "City Medium Italic" if mapped == "City" and italic else mapped
            element.set("font-family", target)
            weight = "500" if mapped == "City" and not italic else "400"
            element.set("font-weight", weight)
            if role:
                role_reviews.append({"sourceFont": family, "text": run,
                                     "targetFont": target, "weight": weight, "role": role[1]})
            key = family + (":italic" if italic else "")
            if role:
                key += ":" + role[1]
            fonts[key] = target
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
              "reviewed_font_roles": role_reviews,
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
    parser.add_argument("--font-map", help="Reviewed JSON mapping source fonts to existing faces, or exact text/face/role rules for each SCS area")
    args = parser.parse_args()
    convert(args.source, args.destination, args.report,
            json.loads(pathlib.Path(args.font_map).read_text(encoding="utf-8")) if args.font_map else None, args.schematic)
