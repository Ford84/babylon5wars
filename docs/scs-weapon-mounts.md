# SCS weapon mount assembly

A placement with a `mount` object assembles a numbered mount, its selected
catalogue arc and its existing mechanical weapon and data-card links. The
composer uses the combined bounds for placement and collision checks. It
reserves clearance around the number and assembly. Legacy placements remain
unchanged unless assembly is enabled.

## Example

```sh
python3 scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/weapon-mount-assembly.json draft.svg
python3 scripts/scs-catalogue/compose.py validate-sheet draft.svg
```

The example arc choices and facings are illustrative. Verify them against the
ship source before using the sheet.

Each mount requires an `arcId` from the arc catalogue. Numbers are assigned in
placement order, skipping explicitly reserved `number` values. Duplicate
numbers are rejected. Repeated weapons continue to share their data card.

```json
{
  "id": "component-raider-battlewagon-v3-2e-sf-w-01",
  "region": "shipDiagram",
  "mount": {
    "arcId": "arc-330-090",
    "facing": 60,
    "sourceFacing": 0,
    "arcFollowsFacing": true
  }
}
```

Angles run clockwise from the bow. Supply both `facing` and `sourceFacing`
to rotate the artwork about its centre. Their difference rotates the arc
shading only when `arcFollowsFacing` is true. Otherwise the selected arc
retains its catalogue bearings. `arcRotation` adds a clockwise rotation to
the shading. The seven-hex grid remains upright and the arc coverage is
unchanged. The composer does not infer facing or arc choice from the drawing.

Optional `arcAnchor: [x,y]` sets the arc centre in the unrotated component's
local coordinates. It defaults to the centre. `arcSize` controls the displayed
symbol size, default 20 units. `numberPosition: [x,y]` sets the text baseline
in page-aligned coordinates relative to the unrotated component's top-left.
The default places the number to the right. `fontSize` defaults to 6.75 and
`clearance` to 1.5. Number positions that intrude on the component or arc
clearance are rejected.

For batch use, set `weaponMountAssembly` to an object with `enabled: true`,
`defaults` and a `mounts` mapping keyed by catalogue component ID. Per-placement
`mount` options override the mapping and defaults. Set `mount: false` to
retain a particular legacy placement. Every enabled mount still needs an
explicit arc ID.

## Clean source artwork

The three Battlewagon example mounts have reviewed source selections in
`assets/scs-catalogue/mount-artwork.json`. Other mounts require either
`geometry` from the [component geometry generator](scs-component-geometry.md)
or a clean source selection. Supply `mount.artwork` with `elements` from
the catalogue component and a source-coordinate `box: [x,y,width,height]`.
Select the component and its damage boxes, excluding the old arc and number.
The box must lie inside the catalogue component's bounds. A selection can
also be added to the registry for reuse. The source file digest is checked
when extracting the artwork.

The validator reconstructs the assembly, checks its bounds, number
uniqueness, mechanical link and artwork. Source interpretation and the
firing arc remain subject to review. Generated assemblies retain
`data-arc-verified="false"`.
