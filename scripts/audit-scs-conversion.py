"""Audit the supplied SCS ZIP without publishing original PDFs or font binaries."""
import argparse
import importlib.util
import json
import pathlib
import zipfile

spec = importlib.util.spec_from_file_location("import_scs", pathlib.Path(__file__).with_name("import-scs.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

def audit(archive, font_map=None):
    items = []
    with zipfile.ZipFile(archive) as source:
        for name in sorted(source.namelist()):
            if not name.lower().endswith(".pdf"):
                continue
            pdf = source.read(name)
            try:
                first, report = module.convert_bytes(pdf, font_map)
                second, repeat = module.convert_bytes(pdf, font_map)
                status = "reproducible" if first == second and report == repeat else "nondeterministic"
                items.append({"source": name, "status": status, **report})
            except ValueError as error:
                items.append({"source": name, "source_sha256": module.sha256(pdf),
                              "status": "review_required" if str(error).startswith("Unmapped fonts:") else "failed",
                              "error": str(error), "visual_acceptance": "pending"})
    return {"archive_sha256": module.sha256(pathlib.Path(archive).read_bytes()),
            "pymupdf": module.fitz.VersionBind, "sheets": items,
            "summary": {s: sum(i["status"] == s for i in items)
                        for s in ("reproducible", "review_required", "nondeterministic", "failed")}}

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("archive")
    parser.add_argument("report")
    parser.add_argument("--font-map")
    parser.add_argument("--allow-unmapped", action="store_true", help="Report known font review debt without treating it as a conversion failure")
    args = parser.parse_args()
    mapping = json.loads(pathlib.Path(args.font_map).read_text()) if args.font_map else None
    result = audit(args.archive, mapping)
    pathlib.Path(args.report).write_text(json.dumps(result, indent=2, sort_keys=True)+"\n", encoding="utf-8")
    print(json.dumps(result["summary"]))
    summary = result["summary"]
    if not result["sheets"] or summary["failed"] or summary["nondeterministic"] or (summary["review_required"] and not args.allow_unmapped):
        raise SystemExit(1)
