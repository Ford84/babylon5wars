# SCS artwork catalogue

The catalogue in `assets/scs-catalogue/` contains editable SVG fragments copied from the registered Raider Battlewagon and Confederation Constellation artwork. It currently includes eight weapon cards and eighteen ship components, including structure, sensors, command, engines, shields, hangar and three weapon mount examples. These are artwork examples with their original damage cells, labels, mount numbers and orientations. They do not define combat rules or new ship statistics.

## Browse and insert

From the repository root, use Python 3.

```sh
python3 scripts/scs-catalogue/compose.py list
python3 scripts/scs-catalogue/compose.py show sensors
python3 scripts/scs-catalogue/compose.py preview /tmp/scs-catalogue.svg
```

Open the preview in Inkscape or a browser. The manifest lists each fragment's source, source digest, fragment digest, original viewBox and editable text fields. The preview labels are outside the artwork.

Create a placement plan, for example

```json
{
  "occupied": [[0, 0, 200, 100]],
  "placements": [
    {"id": "sensors", "x": 220, "y": 110},
    {"id": "medium-laser-cannon", "x": 510, "y": 100}
  ]
}
```

```sh
python3 scripts/scs-catalogue/compose.py compose plan.json /tmp/draft-live.svg --base /path/to/base-live.svg
```

Coordinates are the top-left corner of each fragment in the base SVG's viewBox units. Without `--base`, the command creates a blank 612 × 792 sheet. The output must be a new file. The tool preserves the original scale and namespaces SVG IDs for each insertion. It rejects unknown IDs, overlapping placements, reserved-area intersections and placements outside the viewBox.

List existing artwork to protect in `occupied` as `[x,y,width,height]` rectangles. The tool does not detect collisions with unlisted base artwork. Remove the old component from a separate draft of the base before replacing it. Inspect the rendered sheet for collisions with hull outlines, arcs and labels.

## Edit labels

Use `show ID` to find the field keys and original text. A placement may include a `fields` object mapping those keys to replacement strings. Edits are limited to a single line no longer than the original and no wider by the bundled font's advance widths. Changed text uses the original position and font, while unchanged text retains its source glyph positions. Install the existing SCS requirements for text editing.

```sh
python3 -m pip install -r scripts/scs-requirements.txt
```

A text edit does not change a weapon icon, damage grid or source-backed rules. Select a matching original card or review all changed fields and artwork against the new source. Resize or redraw component outlines and damage rows in the SVG editor where the target differs. Centre incomplete rows and check clearance, armour markers, facing and mount numbers.

## Maintain the catalogue

The committed fragments are directly usable without Inkscape. To reproduce them, install Inkscape and run `python3 scripts/scs-catalogue/extract.py`. The extractor checks the source digests and uses Inkscape's generated object IDs and bounds. If a source or Inkscape export changes, review the selections and rendered output before updating the catalogue. The first Confederation phaser card uses a copy of the adjacent source frame resized to the card's printed height.

Add a source-backed selection to the extractor and regenerate the manifest and fragments. Avoid treating a catalogue sample as a verified replacement for every hull. The catalogue does not infer damage capacity, firing arcs or a weapon's rules. Import the completed sheet through the normal [ship import guide](ship-import-guide.md), with the original source comparison and typography checks. Live artwork insertion does not generate a static schematic or enable a hull.

Run `node --test tests/scs-catalogue.test.mjs` for the focused catalogue checks. The central test planner selects these checks for catalogue changes.
