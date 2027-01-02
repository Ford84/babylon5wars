# SCS ship data and sensor panel

Use `shipData` to populate the standard sheet's header, combat statistics and
movement tables from a registered hull or an explicit custom record.

```sh
node scripts/scs-catalogue/export-ship-sheet-data.mjs raider-battlewagon-v3-2e-sf
python3 scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/ship-sheet-data.json draft.svg
python3 scripts/scs-catalogue/compose.py validate-sheet draft.svg
```

The example EW allocations are illustrative. The registry export reads the
existing game hull and sensor records. It requires Node.js. A custom plan can
instead provide `{"shipData":{"record":{...}}}` using the exported JSON
structure. Include an ID and source information with the record.

## Header and movement

The composer formats the name, class, service year, points, ramming factor,
jump delay, defence, power, initiative and manoeuvring fields where supplied.
It uses the twelve printed turn-cost and turn-delay entries by default.
When the record contains ratios, it can calculate missing tables using
`ceil(speed × numerator / denominator)` for speeds 1–12. A known divisor and
all twelve printed entries can also determine a unique numerator. Ambiguous
ratios remain unresolved.

The validator reports a warning when printed entries differ from a supplied
ratio. Set `shipData.movementBasis` to `ratios` to explicitly use the
calculated tables. The default is `printed`. Special cases and incomplete
records may need reviewed `shipData.fieldOverrides`. Conflicting manual
`templateFields` are rejected. Required fields still need values.

## Sensor panel

The panel restores the original grid and displays the recorded sensor rating
as `SR`. The rating is taken from the hull, or from a single sensor array
when available. Multiple arrays are recorded individually. Their ratings are
never silently summed.

```json
{
  "sensorPanel": {
    "showStrength": true,
    "defensiveEW": 2,
    "targets": [{"target": "1", "offensiveEW": 3}],
    "extraEW": 0
  }
}
```

Up to six target rows are supported. The left cell holds a short target
reference and the right cell its offensive EW allocation. Without supplied
allocations the cells remain blank. The total is checked against the recorded
strength plus explicitly supplied `extraEW`. This check does not purchase EW
or resolve power costs.

The SVG embeds the source snapshot and generated data. Validation checks the
header, tables, sensor grid and panel against that snapshot without querying
the live registry. Review source-specific exceptions and warnings before
importing a sheet.

## Inventory integration

Registry exports include a compact `inventory` snapshot with system IDs,
weapon mounts, published hit charts and hit-location overrides. For full
records, the standard template generates the component key from the entire
inventory, including systems without placed artwork. Published chart ranges
are retained. Repeated installations share a key row per system or weapon.
Header-only records remain supported.

```json
{
  "template": "standard-ship",
  "shipData": {"registryId": "raider-battlewagon-v3-2e-sf"},
  "inventoryLayout": {"requireRouting": true}
}
```

The validator recomputes the key and charts from the embedded snapshot.
`requireRouting` rejects unresolved chart targets and systems without a
route. Without it these appear in `inventoryWarnings`. Reference artwork
from another hull is reported for review. Supply
`inventoryLayout.componentMap` to map a system ID to a catalogue component
ID, and `targetMap` to map additional chart tokens to lists of system IDs.
Use `componentKey.labels` and `componentKey.icons` for reviewed key overrides.
Long labels require an explicit shorter label. Explicit key lists must cover
all included inventory identities. Exclusions are supported through
`componentKey.exclude`.

Set `inventoryLayout.enabled` to false for a manually assembled draft.
The inventory integration does not place artwork or register a ship in game.
