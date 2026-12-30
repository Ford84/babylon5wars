# SCS armour placement

The template composer can place editable armour markers for hull facings and
individual components. Values and facing assignments come from the reviewed
ship source supplied in the plan.

## Example

```sh
python3 scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/armour-placement.json draft.svg
python3 scripts/scs-catalogue/compose.py validate-sheet draft.svg
```

The example values, component capacities and hull bounds are illustrative.
Replace them with the ship's reviewed data.

```json
{
  "armourPlan": {
    "hullBounds": [200, 320, 240, 330],
    "facings": {"forward": 4, "port": 3, "starboard": 3, "aft": 2, "primary": 4},
    "components": [
      {"placement": 0, "facing": "forward", "value": 3, "side": "right"}
    ]
  }
}
```

`hullBounds` is a placement guide in sheet coordinates, expressed as
`[x,y,width,height]`. It does not draw a hull. The composer searches beside
the corresponding edge for forward, port, starboard and aft markers.
The primary marker is searched for inside the bounds. Set `positions` to
override individual facing centres with sheet coordinates, for example
`{"forward": [320, 330]}`. A supplied hull bound also checks that the
marker is on the appropriate half of the hull.

The four directional facings are required when a `facings` mapping is
provided. Use `requiredFacings` to specify a different set for a particular
hull. `primary` is optional. Component-only plans can omit hull facings and
bounds. A component's `placement` is its zero-based index in the plan's
placements list. Its optional `side` can be `above`, `below`, `left` or
`right`. Its optional `position` is an absolute marker centre.

## Clean artwork and spacing

Generated component geometry and assembled weapon mounts accept new armour
markers automatically. Imported artwork may already contain a printed marker.
For a source fragment you have checked and confirmed is free of armour
markers, set `armourClean: true` on its placement. The composer requires this
review before adding a component marker to an unmodified source fragment.

The default circular marker follows the source marker's dimensions and uses
the bundled City font for measurable text. Set `shape` to `diamond` where the
source calls for that shape. A component can override the shape. The default
`radius`, `strokeWidth` and `clearance` are 6.75, 1.5 and 2 sheet units.
Two-digit values are reduced to fit.

Placement stays within the diagram regions and checks the sheet boundary,
protected panels, the weapon-card
column, component bounds and other markers. It rejects a marker when no clear
position is available. Additional `occupied` rectangles in the sheet plan can
reserve space for manually drawn hull details. Collision checks use bounding
rectangles, so unusual silhouettes may need explicit positions.

The generated SVG records each marker's target, facing and value. Validation
recreates the markers from the plan and checks their artwork and placement.
Facing coverage and clearances do not establish the accuracy of the supplied
armour values or the hull silhouette. Review those against the source.
