# Shared component source drafts

These are review drafts for the 74 groups marked `requires-source-review` in
the shared-component proposal. Each folder contains `component.svg` and
`key.svg`, extracted from the named existing source SVG. The key is a
scaled selection of the same source artwork, with SVG text excluded. It is
a proposed key, and requires checking against the source legend.

The manifest records the source hash, element IDs, bounds and review flags.
The script uses connected source bounding boxes to isolate likely component
artwork. It may include neighbouring marks or omit parts of an outline.
Nine groups are flagged `outline-not-established`; these need an alternative
source or manual source-element selection. Text converted to paths may remain.

The preview sheets show the original source region, component draft and key
draft. No artwork or mechanical approvals have been granted by this step.
Weapon data-card review remains separate.

To reproduce, install Inkscape and run from the repository root

```sh
python3 scripts/scs-catalogue/extract-shared-review-drafts.py \
  --output /tmp/scs-shared-drafts
```
