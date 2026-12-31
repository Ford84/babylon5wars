# Original-vector component library

The library indexes the existing SCS source selections by catalogue ID. It
retains each sheet's variant, source hash, element references, bounds and
mechanical hints. The original SVG remains the artwork authority. The library
extracts those elements with their ancestor transforms and referenced
definitions. Cropping uses SVG clipping where the source selection requires it.
No component paths are drawn by the library.

## Shared reference workflow

Open the [catalogue](../assets/scs-catalogue/index.html) from the checkout.
Select a component and use **View key icon** or **View linked weapon card**.
The browser previews source regions. The composer extracts only the selected
elements. The [review register](scs-shared-component-audit/review.md) covers
the 109 references. Independent PDF comparisons verified 104 grids.
Five shared references and two additional Confederation variants are held
for damage-grid review. Four Confederation cards have separate,
user-approved custom artwork. Their SVGs and weapon-record digests are
bound in [the card register](../assets/scs-catalogue/custom-artwork/card-approvals.json).
They use the catalogue typography and reused icons. Card approval permits
card placement and linking, but does not approve the held component grids.
Use `shared-audit` to inspect the remaining holds.

The approved custom cards are the Type VIII Interceptor, Type XII Heavy
Pulse Interceptor, Type XVIII Phaser and Photon Torpedo. The original source
card status remains recorded separately. Changing the SVG or mechanical
record requires a new review.

For a new standard sheet, use the shared ID in the placement plan. For example,

```json
{"id":"weapon:flak-cannon","region":"shipDiagram"}
```

This places the original Telgar mount. It also adds the original key icon
and one Flak Cannon card per sheet. The group carries the registered
weapon record and critical link. For an arc and number, supply a `mount`
specification with the target ship's verified bearings and facing.
Shared vectors include the donor's printed damage grid and any integral
ratings. Use an installation's own source ID for different geometry.
The composer preserves the individual ID and adds the shared reference.
Keep the target's damage cells, armour, ammunition, sections and arcs in
its ship record. A shared link never authorises replacing those values.

```sh
python3 scripts/scs-catalogue/component-library.py shared-audit
python3 scripts/scs-catalogue/component-library.py shared-list
python3 scripts/scs-catalogue/component-library.py export weapon:flak-cannon /tmp/mount.svg
python3 scripts/scs-catalogue/component-library.py export weapon:flak-cannon /tmp/key.svg --part icon
python3 scripts/scs-catalogue/component-library.py export component-civilian-freedom-station-2258-w-29 /tmp/card.svg --shared --part card
python3 scripts/scs-catalogue/compose.py show weapon:flak-cannon
```

The [manifest](../assets/scs-catalogue/shared-components.json) uses inclusive
numeric ranges such as `scscan1600..1623`. The source file, selected elements,
bounds, rules snapshot and system ID are bound to the review digest.
The link digest covers the full resolved installation map. Recheck against
the source before updating any digest. Regenerate the visual catalogue with
`python3 scripts/scs-catalogue/build-browser.py` after reviewed changes.

## Browse and inspect individual source instances

```sh
python3 scripts/scs-catalogue/component-library.py list --kind sensor
python3 scripts/scs-catalogue/component-library.py inspect COMPONENT_ID
python3 scripts/scs-catalogue/component-library.py export COMPONENT_ID /tmp/component.svg --draft
python3 scripts/scs-catalogue/component-library.py audit --extract
```

Draft exports preserve the source vectors and include provenance metadata.
They may contain adjacent artwork, labels or incomplete outlines. Compare
them with the original sheet before approving them. An outline-selection
status alone does not establish visual completeness.

## Review component and key artwork

The review file is `assets/scs-catalogue/component-artwork-reviews.json`.
For each reviewed ID, provide an `icon` containing `elements`, `viewBox`
and optionally `clip`. These must select original elements from the same
source sheet. Component `elements`, `viewBox` and `clip` can also be
corrected in the review entry. Inspect the resulting selection and export
both parts with `--draft`, using `--part icon` for the key artwork.

After comparing both parts to the source, set `status` to `approved`, add
a review `note` and copy the `selectionSha256` from the current
`inspect` output. The fingerprint binds the source hash, component selection
and icon selection. Changing either selection invalidates approval.
`rejected` and `pending` selections cannot be exported without `--draft`.
The Python API provides `ComponentLibrary.selection` and `export` for later
placement integration.

The 18 legacy standalone component fragments have no original element
references in the catalogue. They remain unavailable for export until a
review supplies source element references. Generated weapon cards are excluded
from this component library.

## Source instance audit

The separate instance audit covers 7,546 selections from 316 sheets and 18
legacy fragments. Of 33 historical approvals, the Confederation hybrid shield was withdrawn
after comparison with the original PDF. The effective review returned by
`inspect` takes precedence over the earlier visual record.
For new work use the shared selections, which include corrected outlines,
tips and key icons. A pending instance does not require a duplicate review
when the shared source is suitable.

## Visual review and vector enforcement

Start the local review screen from the repository root

```sh
python3 scripts/scs-catalogue/review-components.py
```

Open the loopback address printed by the command. Filter by ID, source or
component kind. The screen compares the source region, extracted component
and selected key icon. Edit the source element IDs and bounds under
**Source element selections**, then preview them again. The component and
icon must both be visible and vector-only before approval. Enter a review
note and confirm the comparison to save an approval. Draft and rejection
decisions are also saved locally in the review JSON. The server listens on
127.0.0.1 and changes only that file.

The library rejects embedded images, external resources and executable SVG
content. The audit found 120 indexed selections containing raster images
and blocked them. The remaining 7,426 selections can be extracted as
vectors, subject to visual review. The 18 legacy fragments still need
source element selections. A vector-only result does not by itself establish
that a crop is complete.

One source comparison has been reviewed for the Battlewagon forward
structure. The [component](../assets/scs-catalogue/templates/examples/approved-forward-structure-component.svg)
contains the original 12 by 4 grid and the [key icon](../assets/scs-catalogue/templates/examples/approved-forward-structure-icon.svg)
uses a 2 by 2 selection of original cells. The shared structure reference uses these same selections.

## Placing reviewed vectors

Set `approvedArtwork` on a placement to use the reviewed original component
and its reviewed key icon. The composer rejects pending, rejected or
non-vector selections. It validates the placed vectors and key against the
reviewed source.

```json
{"id":"component-raider-battlewagon-v3-2e-sf-forward-structure",
 "region":"shipDiagram","approvedArtwork":true}
```

## Hull structure blocks

For a custom hull grid, use a structure catalogue ID and a `structure`
object on the placement. Supply the section, capacity and exact damage
cell IDs from the reviewed ship record. Rows must sum to capacity. The
grid is drawn as editable SVG paths and individual cell rectangles.
Rectangular outlines are the default. The existing geometry options
also support stepped outlines and centred rows.

```sh
python3 scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/hull-structure.json /tmp/hull-structure.svg
python3 scripts/scs-catalogue/compose.py validate-sheet /tmp/hull-structure.svg
```

The example uses the Battlewagon forward section's 48 cell IDs. The hull
grid is a data-driven drawing of damage cells. Use `approvedArtwork`
when the original source outline and grid should be retained instead.
The two options are mutually exclusive on a placement.
