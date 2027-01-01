# Stage 7 — presentation release and verification

Stage 7 enables the source-preserving standard-template sheets that pass the
release checks. The original SVGs and registered ship records remain in place.
The release registry supplies the presentation transform, source revision and
SHA-256 evidence. A stale source revision falls back to the original sheet.

## Outcome

| Result | Sheets |
| --- | ---: |
| Stage 5 candidates without display-data notes | 118 |
| Newly released presentations | 117 |
| Held for failed grid alignment and draft status | 1 |
| Candidates held for display-data notes | 153 |
| Source selections rejected for raster content | 3 |
| Legacy hulls awaiting explicit source mapping | 18 |

The Stage 4 Battlewagon remains enabled separately. Release does not change
combat readiness, weapon arcs, armour, damage IDs or saved battle conditions.
Each deployment continues to receive its own mutable damage tracks.

## Checks

The render audit compares five points on each edge of every registered damage
cell against the original and migrated images at twice page resolution. A cell
passes when at least 16 of its 20 samples have ink within one pixel. Every cell
must pass on both images. The release also excludes drafts and candidates with
display-data notes. Contact sheets were inspected for layout and obvious
selection problems. Some source panels remain visible within the preserved
diagram. The audit measures grid alignment and does not approve the underlying
component artwork or establish missing source values.

The release verifier checks the source SVG and ship record digests, candidate
archive digests, viewer-safe vector content, deployed assets and registry.
Runtime tests compare every released system and damage cell against the source.
The viewer applies the presentation transform to its overlay layer. Registered
geometry and original sheet references remain unchanged for other consumers.

## Commands

Run from the repository root.

```sh
python3 scripts/scs-catalogue/release-sheets.py verify
python3 -m unittest discover -s tests/scs-catalogue
node --test tests/scs-release.test.mjs tests/scs-sheet-presentations.test.mjs tests/battle-scs-instance.test.mjs
```

To rerun the render audit, install Inkscape and Pillow and run
`python3 scripts/scs-catalogue/release-sheets.py audit`. Rendering the batch
takes longer than verification. Run `apply` to regenerate the release assets
and registry from the pinned evidence. Review the resulting changes before
committing them. The audit is in `grid-audit.json`.

The held draft requires a source-aligned drawing. Display notes, raster
selections and legacy mappings remain tracked in Stage 5. They require
source-backed resolution before further releases. No missing values are
inferred by this workflow.
