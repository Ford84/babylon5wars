# SCS sheet templates

The catalogue composer can start from a reusable, editable master sheet. The
`standard-ship` master is extracted from the Raider Battlewagon live SVG,
with the source artwork and its SHA-256 pinned in the manifest. It retains the
original page dimensions, fixed headings, panel outlines and typography.
Ship-specific text and artwork are removed. The master is a draft layout,
ready for components and verified ship data.

## Use the master

From the repository root, install the Python dependencies in
`scripts/scs-requirements.txt`. Then run

```sh
python3 scripts/scs-catalogue/compose.py template list
python3 scripts/scs-catalogue/compose.py template show standard-ship
python3 scripts/scs-catalogue/compose.py template check standard-ship
python3 scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/standard-ship-plan.json draft.svg
python3 scripts/scs-catalogue/compose.py validate-sheet draft.svg
```

The example is a layout demonstration. Its mounts are taken from the
Battlewagon, and it does not define a complete or playable hull.

A plan selects the template with `template` or the command line option
`--template standard-ship`. Supply the editable text in `templateFields`.
`template show` lists every field, its width limit and whether it is required.
Values are single-line strings or numbers. The three movement tables accept
arrays of 12 cells, aligned to the original source columns. Hit-chart rows use
`forwardHits1` through `forwardHits6`, `sideHits1` through `sideHits4`,
`aftHits1` through `aftHits4` and `primaryHits1` through
`primaryHits8`. Enter the chart entries and movement tables from the ship's
source. The composer does not calculate game statistics. Set
`allowIncompleteTemplate` to true only when deliberately making a partial
draft. Validation rejects drafts with missing required fields.

## Place catalogue artwork

Each placement takes a catalogue ID and a named region. Available writable
regions are `shipDiagram`, `upperDiagram`, `legend` and `weaponCards`.
The header, hit charts and sensor panel are protected. Omitting coordinates
stacks items down the region using its configured gap. For precise layouts,
supply both `x` and `y` in sheet coordinates. The artwork keeps its source
size. The composer rejects out-of-region placements, overlaps with protected
areas or other catalogue items, and non-card artwork in the card column.

Weapon mounts linked to mechanical records automatically add their associated
data cards to the `weaponCards` column. Repeated mounts share one card.
Explicitly placing the same weapon card also prevents automatic duplication.
The SVG retains catalogue IDs, weapon records and arc metadata on inserted
groups. Arc placement and orientation still require checking against the
ship's source.

Existing workflows using `--base` remain available. A base SVG and a template
cannot be selected together. The output is an editable SVG. Review it visually
and verify source statistics, hit-chart coverage, firing arcs, hull geometry
and typography before using the ship import process.

## Maintain the master

The manifest and shell live in `assets/scs-catalogue/templates/`. The manifest
records source element IDs, the source digest, field limits, named regions,
reserved borders and the shell digest. The builder restores the source
elements with their original transforms and substitutes editable text slots.

```sh
python3 scripts/scs-catalogue/build-sheet-template.py
python3 scripts/scs-catalogue/build-sheet-template.py --check
node --test tests/scs-catalogue.test.mjs
```

Review the rendered sheet whenever the pinned source, element selection or
bounds change. The validator checks recorded placement boxes and required
fields. It cannot certify the shape of a manually edited path or the accuracy
of the source statistics. Use the [ship import guide](ship-import-guide.md)
for the separate import and activation process.

## Generated hit charts

Use [SCS hit charts](scs-hit-charts.md) to preserve source ranges or propose
ranges for custom systems and place the resulting tables on the sheet.

## Component critical profiles

Placed catalogue components carry links to the applicable critical profiles.
See [SCS component critical links](scs-critical-links.md) for the catalogue
viewer, CLI inspection and specialised-system review statuses.

Template text measurement uses the checked-in font metrics at runtime.
After changing the bundled fonts, regenerate and check the metrics with
FontTools installed from `scripts/scs-requirements.txt`.

```sh
python3 scripts/scs-catalogue/build-template-font-metrics.py
python3 scripts/scs-catalogue/build-template-font-metrics.py --check
```

## Component recognition key

The standard sheet automatically builds the bottom-left ICON RECOGNITION key
from placed ship components. Each distinct system kind or mechanical weapon
gets one row, in first-placement order. Structure is omitted. The fixed-width
frame grows or shrinks with the rows. Recognised icons come from the pinned
Battlewagon source artwork in `legend-icons.json`. Other systems use the
selected catalogue component drawing, scaled to fit, with text removed.

The optional `componentKey` plan object supports `items` (replace the
automatic catalogue ID list), `extra` (append IDs), `exclude` (catalogue IDs
or identities), `labels` (short labels keyed by catalogue ID or identity)
and `icons` (source icon names from the registry or catalogue component IDs,
keyed the same way). Identities use `system:<kind>` or `weapon:<id>`.
Use `"componentKey": false` to retain the original empty frame.

For example, use `"labels": {"weapon:medium-laser-cannon": "Med Laser"}`
inside `componentKey` if a label exceeds the available width. The composer
rejects labels that do not fit and keys that exceed the page limit. SVG
validation checks the generated artwork and frame against the recorded
catalogue data.

## Component geometry

Use [SCS component geometry](scs-component-geometry.md) to generate centred
damage grids and enclosing outlines for custom components. The composer
uses the generated bounds for placement and validates the resulting SVG.

## Weapon mount assembly

Use [SCS weapon mount assembly](scs-weapon-mounts.md) to number mounts, attach
catalogue arcs and reserve clearance around the assembly.

## Armour placement

Use [SCS armour placement](scs-armour-placement.md) for facing and component
markers, value labels, coverage checks and clearance validation.

## Ship data and sensors

Use [SCS ship sheet data](scs-ship-sheet-data.md) to populate header fields,
movement tables and the sensor panel from a hull record.

See [section and arc placement guides](scs-placement-layout.md) for automatic weapon placement.
