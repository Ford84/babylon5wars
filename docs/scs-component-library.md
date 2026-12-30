# Original-vector component library

The library indexes the existing SCS source selections by catalogue ID. It
retains each sheet's variant, source hash, element references, bounds and
mechanical hints. The original SVG remains the artwork authority. The library
extracts those elements with their ancestor transforms and referenced
definitions. Cropping uses SVG clipping where the source selection requires it.
No component paths are drawn by the library.

## Browse and inspect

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

## Stage 2 results

The source index contains 7,546 extractable component selections across the
316 audited sheets. All extracted successfully after correcting a referenced
SVG definition collision. The 18 legacy fragments remain pending source
selection. No component or key icon has been visually approved by this
automated check. Key icon selections and visual approval remain review work.
Mechanical linking, original weapon-card recovery and placement integration
remain subsequent stages.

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
uses a 2 by 2 selection of original cells. Other selections remain pending.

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
