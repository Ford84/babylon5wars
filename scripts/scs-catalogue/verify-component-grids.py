"""Compare registered component geometry with independent SCS PDFs (PyMuPDF 1.26.6)."""
import argparse
from collections import Counter
import hashlib
import importlib.util
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile

import pymupdf

spec = importlib.util.spec_from_file_location("components", Path(__file__).with_name("component-library.py"))
library = importlib.util.module_from_spec(spec)
spec.loader.exec_module(library)


def documents(root):
    """Use content hashes, so renamed PDFs and PDFs in source archives work."""
    for path in sorted(root.rglob("*")):
        if path.suffix.lower() == ".pdf":
            yield path.read_bytes()
        elif path.suffix.lower() == ".zip":
            with zipfile.ZipFile(path) as archive:
                for name in archive.namelist():
                    if name.lower().endswith(".pdf"):
                        yield archive.read(name)


def signature(path):
    # The importer adds catalogue IDs and data annotations, which do not paint.
    return tuple(sorted((k, v) for k, v in path.attrib.items() if k != "id" and not k.startswith("data-")))


def count_cells(drawings, selection, proof):
    x, y, width, height = selection["viewBox"]
    dx, dy = proof.get("offsetToPdf", (0, 0))
    x, y = x + dx, y + dy
    frame = pymupdf.Rect(x - .1, y - .1, x + width + .1, y + height + .1)
    total = 0
    for drawing in drawings:
        if drawing["type"] not in ("s", "fs") or drawing["width"] < 1.3 or drawing["rect"] not in frame:
            continue
        # Some printed grids use one compound path, others a path per cell.
        for item in drawing["items"]:
            if item[0] in ("re", "qu"):
                rect = item[1] if item[0] == "re" else item[1].rect
                if 6.3 < rect.width < 6.9 and 6.3 < rect.height < 6.9:
                    total += 1
    return total


def verify(root):
    shared = library.ComponentLibrary().shared
    pending = {}
    for key, record in shared.systems.items():
        if key not in shared.held:
            proof = record["gridReview"]
            pending.setdefault(proof["pdfSha256"], {}).setdefault(proof["page"], []).append(key)
    totals = Counter(pdfs=len(pending), held=len(shared.held))
    for raw in documents(root):
        pages = pending.pop(hashlib.sha256(raw).hexdigest(), None)
        if not pages:
            continue
        with pymupdf.open(stream=raw, filetype="pdf") as pdf:
            for number, keys in pages.items():
                page = pdf[number - 1]
                svg = ET.fromstring(page.get_svg_image(text_as_path=True))
                printed = Counter(signature(p) for p in svg.iter(library.SVG + "path"))
                drawings = page.get_drawings()
                for key in keys:
                    record = shared.systems[key]
                    proof = record["gridReview"]
                    paths = Counter(signature(p) for p in library.component_paths(shared.export(key)))
                    if paths - printed:
                        raise ValueError("Selected paths missing from source PDF: " + key)
                    cells = count_cells(drawings, record["component"], proof)
                    if cells != proof["cells"]:
                        raise ValueError(f"{key} has {cells} source cells, expected {proof['cells']}")
                    totals.update(verified=1, cells=cells, paths=sum(paths.values()))
        if not pending:
            break
    if pending:
        missing = [shared.systems[keys[0]]["gridReview"]["sheet"]
                   for pages in pending.values() for keys in pages.values()]
        raise ValueError("Missing or changed source PDFs: " + ", ".join(sorted(missing)))
    return dict(totals)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", type=Path, help="Directory containing the source PDFs or ZIPs")
    try:
        print(verify(parser.parse_args().sources))
    except ValueError as error:
        parser.error(str(error))
