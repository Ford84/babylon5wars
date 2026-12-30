# SCS artwork catalogue

Open [the visual catalogue](../assets/scs-catalogue/index.html) in a browser from the checkout. Search by weapon, hull, component or ID and filter by artwork type. Select an item to inspect its source region and copy its catalogue ID.

The catalogue currently indexes 316 live sheets, 961 weapon-card regions and 7,546 registered ship-system regions. It also includes 99 generated data cards covering every record in the current weapon catalogue, plus the original curated fragments. Repeated source appearances are retained so a variant can use the matching artwork.

## What the selections contain

- **Curated source** fragments are standalone SVG copies from the Battlewagon and Confederation Constellation.
- **Source selections** preserve the original SVG elements and their transforms. Shared card borders and compound paths are clipped to the selected region. These selections may contain adjacent artwork.
- **Outline selection** means an enclosing source shape was found near the registered damage grid. It still needs visual review.
- **Needs outline review** means the component may share the hull outline or lack a separable boundary. Check it against the original before insertion.
- **Generated from record** cards use the copied source frame and registered data. They provide a fallback where a matching printed card is unavailable. No weapon icon or armour is inferred. The complete mechanical record remains available through the `weapon` command.

A source name match alone does not verify a weapon's statistics. Inspect the original sheet, labels, component numbers, armour, arcs and damage cells before declaring a draft complete. Source selections are editable after insertion. Remove neighbouring artwork and reflow damage rows where the target requires it.

## Weapon arc references

The visual catalogue includes a **Weapon arcs** filter. Open
[the arc catalogue](../assets/scs-catalogue/index.html?type=arcs) from the checkout.
Search for an ID such as `arc-300-060` or a bearing such as `300`. Bearings run
clockwise from the bow. 000° is forward, 090° starboard, 180° aft and 270° port.

IDs use `arc-START-END` with three digits per bearing. The end may wrap
through zero. `arc-000-000` is the full 360° symbol. There are 31 direct
source selections and 42 rotated selections. Rotated selections retain the
source hex grid upright and rotate the shaded sector around its hub. Every
symbol contains a shading layer followed by seven source hex outlines, so
the grid remains visible over the shading. All references now use the same
source grid, centred on the same point, in a 20 × 20 SVG viewBox. The sector
is scaled uniformly about its hub to match the reference grid.

```sh
npm run catalogue:scs -- list --kind weapon-arc
npm run catalogue:scs -- arc 300 60
npm run catalogue:scs -- arc 0 360
npm run catalogue:scs -- arc-info arc-300-060
npm run catalogue:scs -- show arc-300-060
```

The `arc-info` command returns start, end, coverage in degrees and the
bow-clockwise bearing reference as JSON. Full-circle arcs use an end of 360°.
Placed SVG groups carry the same values in `data-arc-start`,
`data-arc-end`, `data-arc-coverage-degrees` and
`data-arc-bearing-reference` attributes. `data-arc-verified` remains
`false` until the ship's mount is checked against its source.

Use the ID in a placement plan just like a component. The arc lookup returns
an unverified mechanical arc for review. Confirm the printed mount's firing
arc and numbering before importing. A missing span has no indexed source
symbol and requires source review. Composite arcs can be placed separately
where the source sheet uses separate symbols.

Rebuild arc references after source changes with Inkscape and FontTools
installed. The scanner checks the original path geometry and source digests.

```sh
python3 scripts/scs-catalogue/build-arcs.py
python3 scripts/scs-catalogue/standardise-arcs.py
python3 scripts/scs-catalogue/build-arc-previews.py
python3 scripts/scs-catalogue/build-browser.py
```

## Weapon components and automatic cards

In a placement plan, insert the weapon component by its catalogue ID. The
composer attaches its registered weapon ID, card ID and mechanical record to
the SVG group. It then places one card per weapon ID in the card column, in
first-use order. Repeated mounts share the card. The record is the snapshot
built from the weapon modules by `build-index.py`.

```json
{
  "placements": [
    {"id": "component-death-four-horsemen-draft-w-02", "x": 100, "y": 200},
    {"id": "component-death-four-horsemen-draft-w-03", "x": 140, "y": 200}
  ]
}
```

The default area for a 612 × 792 sheet is `x=505.5, y=76.8, width=91,
height=700`, with a 4-unit gap. Override it with a `weaponCardArea` object
containing `x`, `y`, `width`, `height` and optional `gap`. A sheet may
instead declare a root-coordinate marker such as
`<g data-weapon-card-area="505.5 76.8 91 700" data-weapon-card-gap="4"/>`.
The composer checks occupied rectangles and reports insufficient space.

Existing tagged cards and cards on an exact indexed source sheet are detected.
For an untagged edited sheet, supply `existingWeaponCards` entries with
`weaponId` and `box: [x,y,width,height]` so they can be recognised and
reserved. List other protected artwork in `occupied`. A manually placed card
also satisfies the requirement for that weapon.

The attached group includes `data-weapon-id`, `data-weapon-card-id`,
`data-weapon-record` and `data-weapon-card-match-basis`. A source card
matched by name alone still needs checking against the record. The composer
fails for an unlinked weapon rather than guessing its mechanics.

## Browse and insert

```sh
npm run catalogue:scs -- search "medium laser cannon" --kind weapon-card
npm run catalogue:scs -- search "primus sensors" --kind ship-component
npm run catalogue:scs -- show component-centauri-primus-v3-2e-sf-sensors
npm run catalogue:scs -- weapon mass-driver
npm run catalogue:scs -- audit
```

Create a placement plan using IDs from the catalogue.

```json
{
  "occupied": [[0, 0, 200, 100]],
  "placements": [
    {"id": "sensors", "x": 220, "y": 110},
    {"id": "weapon-record-mass-driver", "x": 510, "y": 100},
    {"id": "arc-300-060", "x": 300, "y": 110}
  ]
}
```

```sh
npm run catalogue:scs -- compose plan.json /tmp/draft-live.svg --base /path/to/base-live.svg
```

Coordinates are top-left positions in the base viewBox. Omit `--base` for a blank 612 × 792 sheet. The output must be a new file. The tool preserves scale, namespaces IDs and rejects overlapping placements, reserved areas and out-of-bounds positions. List existing artwork to protect in `occupied` as `[x,y,width,height]` rectangles. Unlisted base artwork is not checked for collisions.

Curated fragments support a `fields` object using keys from `show`. Edited text must fit the original font's advance width. Source-region selections retain positioned glyphs and should be edited in an SVG editor. Install `scripts/scs-requirements.txt` for text editing or generated card rebuilding.

## Maintain the catalogue

```sh
python3 scripts/scs-catalogue/build-index.py
python3 scripts/scs-catalogue/build-record-cards.py
python3 scripts/scs-catalogue/build-browser.py
python3 scripts/scs-catalogue/audit-index.py
node --test tests/scs-catalogue.test.mjs
```

Index rebuilding requires Inkscape, Node and Python 3. Set `SCS_BOUNDS_CACHE` to a local directory to cache source-digest-checked Inkscape bounds. Source SVG digests and selected element IDs are checked when artwork is extracted. The audit checks all source digests and element references. Automatic bounds selection does not certify visual correctness.

The curated extraction can be reproduced with `python3 scripts/scs-catalogue/extract.py` after reviewing the pinned source digests. Preserve the original card metadata when updating curated fragments.

Import completed sheets through the [ship import guide](ship-import-guide.md). Artwork insertion does not create a static schematic or enable a hull.


## Sheet templates

Start new layouts with the [standard sheet template](scs-sheet-templates.md). The composer supports named regions, editable ship fields and automatic weapon-card placement.
