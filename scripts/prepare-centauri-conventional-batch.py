"""Recreate the exact conventional Centauri batch through the existing draft pipeline.
No source-review receipt, runtime registration, or activation is performed.
Usage: python scripts/prepare-centauri-conventional-batch.py SOURCE_ZIP NEW_OUTPUT_DIRECTORY
"""
import argparse
import hashlib
import json
import pathlib
import subprocess
import tempfile
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "docs" / "centauri-conventional-batch1.json"

def sha(data):
    return hashlib.sha256(data).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=pathlib.Path)
    parser.add_argument("output", type=pathlib.Path)
    args = parser.parse_args()
    archive = args.archive.resolve()
    output = args.output.resolve()
    manifest = json.loads(MANIFEST.read_text())
    if output.exists():
        raise SystemExit("Output must be a new directory")
    if sha(archive.read_bytes()) != manifest["archiveSha256"]:
        raise SystemExit("Original archive hash mismatch")
    with tempfile.TemporaryDirectory(prefix="centauri-batch1-") as tmp:
        subset = pathlib.Path(tmp) / "centauri-conventional-source.zip"
        with zipfile.ZipFile(archive) as src, zipfile.ZipFile(subset, "w", zipfile.ZIP_DEFLATED) as dst:
            for row in manifest["sources"]:
                data = src.read(row["member"])
                if sha(data) != row["sha256"]:
                    raise SystemExit("Source PDF hash mismatch: " + row["member"])
                dst.writestr(row["member"], data)
        subprocess.run(["npm", "run", "import:ship", "--", "--prepare", str(subset), "--output", str(output)], cwd=ROOT, check=True)
    report = json.loads((output / "preparation-report.json").read_text())
    assembly = json.loads((output / "bundle-assembly-report.json").read_text())
    if report["errors"] or assembly["errors"] or assembly["preparationErrors"]:
        raise SystemExit("Source preparation contains errors")
    if assembly["totals"]["registrationAllowed"] != 0:
        raise SystemExit("Draft preparation must not register a hull")
    if assembly["totals"]["ships"] != manifest["sourceCount"] or assembly["totals"]["historicalConfigurations"] != manifest["historicalConfigurationCandidates"]:
        raise SystemExit("Unexpected source or historical configuration coverage")
    expected = {row["sha256"]: row for row in manifest["sources"]}
    if set(row["sha256"] for row in report["drafts"]) != set(expected):
        raise SystemExit("Unexpected source set")
    for digest, row in expected.items():
        folder = output / digest
        if sha((folder / "source.pdf").read_bytes()) != digest:
            raise SystemExit("Prepared original PDF hash mismatch")
        # Conversion digests are evidence from PyMuPDF 1.26.7, not a review receipt.
        for name, key in [("draft-schematic.svg", "staticSha256"), ("draft-live.svg", "liveSha256")]:
            if sha((folder / name).read_bytes()) != row[key]:
                raise SystemExit("Conversion differs from recorded artifact: " + row["member"] + " " + name)
    print("13 source drafts and 24 historical configuration candidates reproduced; activation remains prohibited.")

if __name__ == "__main__":
    main()
