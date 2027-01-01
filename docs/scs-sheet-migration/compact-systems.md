# Compact SCS systems and damage grids

A hull may use `scs.compactSystems` instead of `scs.systems`. The hull
registry expands compact systems into the existing system representation.
Ship-sheet imports also expand them before processing. Existing hull records
and saved damage IDs remain unchanged.

## System format

```json
{
  "id": "engine-a",
  "typeId": "engine",
  "section": "aft",
  "armour": 4,
  "grid": {
    "origin": [150, 300],
    "rows": [3, 2],
    "size": [6, 6],
    "gap": [0, 1]
  },
  "properties": {"freeThrust": 6}
}
```

The type references the shared component catalogue. Each installation retains
its own ID, section, armour and additional properties. A weapon type such as
`weapon:flak-cannon` supplies its weapon-card ID. Damage cells default to
`system-id:1`, `system-id:2` and so on. Set `grid.ids` to preserve other IDs.

Rows are centred within the widest row. Coordinates and sizes use SVG units.
Regular grid inputs support six decimal places. Size defaults to
`[6.75, 6.75]` and gap defaults to `[0, 0]`. For irregular source geometry,
use `grid.rects` with `rows` and optional `ids`. Each rectangle is
`[left, top, right, bottom]`. Do not combine explicit rectangles with
origin, size or gap.

Optional `grid.cellProperties` maps zero-based cell indices to additional
source fields such as polygon or value. It cannot replace a cell ID or rectangle.

## Encode and decode

```sh
python3 scripts/scs-catalogue/compact-sheet.py encode hull.json compact.json
python3 scripts/scs-catalogue/compact-sheet.py decode compact.json expanded.json
```

The encoder checks exact cell coordinates and IDs before choosing a regular
grid. It retains explicit rectangles when the regular representation cannot
reproduce the source. The commands refuse to overwrite output files.

## Render generated grids

The composer accepts `compactGrids` as a list of compact system objects.
An optional `region` selects `shipDiagram` or `upperDiagram`. The default is
`shipDiagram`. The coordinates are absolute sheet coordinates. Set
`compactGrids` to `true` to use the same specifications from
`shipData.record.scs.compactSystems`.

The renderer draws cell boundaries and includes individually identified
damage rectangles. It checks diagram bounds, reserved space, placement
overlap and the generated SVG against its recorded specifications. Use it
for new or altered grids in clear diagram space. It does not draw component
outlines, replace hull artwork or remove existing printed grids. Preserve
original reviewed vectors where their geometry is unchanged.

The Battlewagon round-trip test covers all 32 systems. Its 30 regular grids
use compact dimensions and its two irregular grids retain explicit rectangles.
This is a codec test. Stage 4 migrates the registered Battlewagon. See [the pilot](stage-4/README.md).
