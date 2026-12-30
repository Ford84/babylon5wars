# Section and arc placement guides

A draft SCS can suggest positions for weapon components using the ship section
and the catalogue firing arc. The bow is up and bearings increase clockwise
from zero at the bow. The suggested area is the intersection of the section
rectangle and the arc wedge, measured from the hull origin. It is a rough
layout aid, since the actual hull outline and mount coordinates can differ.

## Enable placement

See `assets/scs-catalogue/templates/examples/automatic-placement.json` for an
explicit example and `automatic-placement-source.json` for registry-derived
sections and arcs.

```json
{
  "placementLayout": {
    "region": "shipDiagram",
    "hullBounds": [220, 270, 250, 450],
    "gap": 4,
    "grid": 4,
    "showGuides": true
  }
}
```

Add this to a plan using a supported sheet template. A weapon placement without
`x` and `y` is positioned automatically when the layout is enabled. Supply
`section` and `placementArc` (a catalogue arc ID), or use `mount.arcId`.
When omitted, the composer reads the component's registered hull and system
for its section and verified mount arc. An unverified or missing source arc
requires an explicit selection. Registry lookup requires Node.js.

The layout uses the component's effective bounds, including generated geometry
and mount artwork. It reserves explicit placements, protected regions and
`occupied` rectangles, and avoids earlier automatic placements. It reports
an error if no clear position exists. The placement anchor defaults to the
centre of the effective bounds. Set `placementAnchor: [x,y]` in local
bounding-box coordinates to use a different anchor.

## Adjust a hull

The default sections are forward, port, starboard, aft and primary. Override
any section with a sheet-coordinate rectangle in `placementLayout.sections`.
Set `origin: [x,y]` to change the arc origin from the centre of `hullBounds`.
Bounds must be within the selected diagram region. `containFootprint` defaults
to true and keeps the whole component inside the hull bounds. Setting it to
false permits artwork to extend to the diagram region while retaining the
anchor inside the guide.

Use `placementLayout.assignments` to associate a catalogue component ID with
a default `section` and/or `arcId`. Per-placement values take precedence.
For mounts, `arcRotation` and `arcFollowsFacing` are taken from the mount
assembly. Without an assembly, `placementArcRotation` rotates the guide in
degrees. When both are supplied they must agree.

Use explicit `x` and `y` for a hand-adjusted position. Set
`autoPlace: false` when using the existing named-region placement workflow.
Set `showGuides: true` to display the shaded guide polygons in the draft.
Guides are hidden by default and retain their metadata for validation.

```sh
python3 -S scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/automatic-placement.json /tmp/placement.svg
python3 -S scripts/scs-catalogue/compose.py validate-sheet /tmp/placement.svg
```

The composer refuses to overwrite existing output files. Inspect the resulting
sheet and adjust the hull sections or manual positions where necessary.
