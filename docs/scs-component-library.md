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
