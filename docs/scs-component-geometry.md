# SCS component geometry

The composer can generate editable damage grids and enclosing component
outlines for custom or altered components. Unspecified components retain their
catalogue artwork. Generated geometry replaces the selected component drawing
with a schematic outline and damage grid. It retains the catalogue link,
critical profile and weapon-card association.

## Generate a component

Add a `componentGeometry` mapping to the sheet plan, keyed by catalogue ID.

```json
{
  "componentGeometry": {
    "component-raider-battlewagon-v3-2e-sf-w-01": {
      "capacity": 10,
      "columns": 4,
      "cellIds": ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]
    }
  }
}
```

The capacity is the number of damage boxes. Supply it from the reviewed ship
record. The composer does not infer capacity from artwork. Rows are centred,
including incomplete rows. Use `rows: [4, 3, 3]` for an explicit layout
instead of `columns`. A placement can also carry its own `geometry` object
to override the mapping, or `geometry: false` to retain source artwork.

The default cell size is 6.75 sheet units, with no gap between cells, 2.25
units of padding and a 0.75-unit outline stroke. Set `cellSize`, `cellGap`,
`padding` and `strokeWidth` to override these values. The `stepped` outline
follows the centred row widths. The `rectangular` outline encloses the
widest row. Stepped outlines require padding no greater than half the row
pitch. Shared cell edges are drawn once.

Cell identifiers are scoped to the component. Supply `cellIds` in row order
when restoring existing identifiers. The SVG stores each cell's identifier,
position and size for downstream importers. Geometry generation does not
change the game registry or certify the supplied capacity.

## Placement and checks

Named regions use the generated dimensions for placement. Explicit
coordinates refer to the top-left of the generated bounding box, including the
outline stroke. The composer rejects overlaps with other component bounding
boxes, protected panels and page boundaries. These checks are conservative
for stepped shapes. Use manual coordinates for layouts that need a particular
arrangement.

The sheet validator reconstructs the outline and grid from the recorded
geometry and checks their artwork, dimensions and position. Review the
result against the ship source, especially specialised outlines and any
armour or labels that were part of the original component drawing.

## Example

```sh
python3 scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/custom-component-geometry.json draft.svg
python3 scripts/scs-catalogue/compose.py validate-sheet draft.svg
python3 -S -m unittest discover -s tests/scs-catalogue
```

The example demonstrates layout only. Its capacities are illustrative and
are not verified Battlewagon statistics.
