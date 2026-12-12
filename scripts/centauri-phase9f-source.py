#!/usr/bin/env python3
"""Phase 9F: source geometry and disabled evidence preparation, not a ship importer."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

import fitz

MANIFEST = Path(__file__).resolve().parents[1] / "docs/centauri-phase9f-source.json"

def require(condition, message):
    if not condition:
        raise ValueError(message)

def groups_for(page):
    cells = sorted({
        tuple(round(v, 3) for v in item[1])
        for drawing in page.get_drawings()
        for item in drawing["items"]
        if item[0] == "re"
        and abs(item[1].width - 6.45) < .03
        and abs(item[1].height - 6.45) < .03
    }, key=lambda r: (r[1], r[0]))
    groups = []
    while cells:
        group = [cells.pop(0)]
        for a in group:
            matches = [
                b for b in cells
                if (abs(a[0]-b[0]) < .04 and abs(abs(a[1]-b[1])-6.45) < .05)
                or (abs(a[1]-b[1]) < .04 and abs(abs(a[0]-b[0])-6.45) < .05)
            ]
            for b in matches:
                cells.remove(b)
                group.append(b)
        groups.append(sorted(group, key=lambda r: (r[1], r[0])))
    return groups

def build_evidence(source, data, dest):
    require(hashlib.sha256(data).hexdigest() == source["sha256"], "Source digest mismatch")
    with fitz.open(stream=data, filetype="pdf") as pdf:
        require(len(pdf) == 1 and tuple(pdf[0].rect) == (0, 0, 612, 792), "Unexpected source layout")
        page = pdf[0]
        groups = groups_for(page)
        require([len(g) for g in groups] == source["groupCounts"], "Source group inventory changed")
        require(sum(map(len, groups)) == source["expected"]["all"], "Source cell total mismatch")
        owned = {}
        def take(ids, owner):
            result = []
            for i in ids:
                require(1 <= i <= len(groups) and i not in owned, "Missing or duplicate group: " + str(i))
                owned[i] = owner
                result += groups[i-1]
            return sorted(result, key=lambda r: (r[1], r[0]))
        base = {}
        for row in source["systems"]:
            sid, kind, region, armour, ids, *rating = row
            base[sid] = dict(kind=kind, diagramRegion=region, armour=armour,
                             sourceCells=take(ids, sid), printedRating=rating)
        shuttle = [take([i], "shuttle") for i in source["shuttleGroups"]]
        require(len(shuttle) == source["shuttles"] and all(len(x) == source["shuttleStats"]["boxes"] for x in shuttle), "Shuttle track mismatch")
        panel = []
        retired = set()
        for mounts, weapon, armour, ids in source["variant"]["replacements"]:
            require(not retired.intersection(mounts), "Duplicate retired mount")
            retired.update(mounts)
            for number in mounts:
                require("w_%02d" % number in base, "Missing base mount")
            panel.append(dict(retiredMounts=mounts, weaponId=weapon, armour=armour,
                              panelCells=take(ids, "variant-panel")))
        require(len(owned) == len(groups), "Unassigned source group")
        # The top four cells in the Cestus reactor are shaded and absent in the
        # Privateer configuration; the top cargo row is hatched and removed for Raider.
        base_cells = {sid: list(row["sourceCells"]) for sid, row in base.items()}
        variant_cells = {sid: list(cells) for sid, cells in base_cells.items()}
        for change in source["variant"].get("cellChanges", []):
            sid = change["system"]
            full = base[sid]["sourceCells"]
            row = [r for r in full if abs(r[1] - full[0][1]) < .04]
            require(len(row) == change["count"], "Shaded/hatched row mismatch")
            if not change["baseActive"]:
                base_cells[sid] = [r for r in full if r not in row]
            if not change["variantActive"]:
                variant_cells[sid] = [r for r in full if r not in row]
        for number in retired:
            del variant_cells["w_%02d" % number]
        total_base = sum(map(len, base_cells.values()))
        total_variant = sum(map(len, variant_cells.values())) + sum(len(p["panelCells"]) for p in panel)
        require(total_base == source["expected"]["baseHull"], "Privateer cell total mismatch")
        require(total_variant == source["expected"]["variantHull"], "Raider cell total mismatch")
        require(sum(map(len, shuttle)) == source["expected"]["shuttles"], "Small craft cell total mismatch")
        for name, chart in source["charts"].items():
            rolls = [r for start, end, _ in chart for r in range(start, end+1)]
            require(rolls == list(range(1, 21)), "Incomplete chart: " + name)
        dest.mkdir()
        result = dict(status="disabled-evidence-not-importable", source=source, baseSystems=base,
                      activePrivateerCells=base_cells, retainedRaiderCells=variant_cells,
                      replacementPanelCells=panel, shuttleCells=shuttle,
                      counts=dict(privateer=total_base, raider=total_variant,
                                  shuttle=sum(map(len, shuttle))),
                      sourceFonts=page.get_fonts(), warnings=[
                        "Variant panel coordinates are original source positions, not final hull coordinates.",
                        "No verified weapon arc bearings, source review receipt, or activation."
                      ])
        (dest / "source-evidence.json").write_text(json.dumps(result, indent=2)+"\n")
        # Local-only numbered original comparison. Never add original source PDFs,
        # preview rasters or extracted font files to the repository.
        for i, group in enumerate(groups, 1):
            rect = fitz.Rect(group[0])
            for cell in group[1:]:
                rect |= fitz.Rect(cell)
            page.draw_rect(rect, color=(1, 0, 0), width=.6, overlay=True)
            page.insert_text((rect.x0, rect.y0-2), str(i), fontsize=6, color=(1, 0, 0), overlay=True)
        page.get_pixmap(matrix=fitz.Matrix(2, 2)).save(dest / "local-review.png")
        return dict(key=source["key"], privateer=total_base, raider=total_variant,
                    shuttle=sum(map(len, shuttle)), groups=len(groups))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    manifest = json.loads(MANIFEST.read_text())
    require(manifest["status"] == "source-draft-only", "Unexpected source state")
    with zipfile.ZipFile(args.archive) as archive:
        results = [build_evidence(s, archive.read(s["archiveMember"]), args.output / s["key"])
                   for s in manifest["ships"]]
    print(json.dumps(results, indent=2))

if __name__ == "__main__":
    main()
