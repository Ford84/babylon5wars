# Stage 5 bulk migration

The batch converts standalone and inline registered SCS modules to compact shared type
references and builds standard-template review sheets from the original SVG
vectors. The Stage 4 Battlewagon remains the live pilot. The other generated
sheets are review candidates. They have not been activated in the game.

## Results

| Result | Hulls |
| --- | ---: |
| Standalone SCS modules converted | 272 |
| Inline or shared mapping records converted | 2 |
| Standard-template review sheets built | 271 |
| Source vector checks rejected | 3 |
| Legacy hulls without a standalone module | 18 |
| Stage 4 pilot | 1 |

The two inline or shared mapping records are included in the batch preview. The 272 converted modules preserve 7,036 systems
and 113,670 damage cells. The original JavaScript records were compared with
their expansions. Explicit rectangles retain irregular source geometry.
Per-cell properties remain attached to the original damage IDs.

Of the 271 previews, 118 have no display-data notes. The remaining 153 carry
notes for missing or additional source fields and charts. Missing charts are
labelled “Not recorded” in the preview. The source records remain unchanged.
All previews need visual review of the diagram selection and typography.
The original SVGs remain available throughout.

## Files

- `manifest.json` pins original and converted SCS records.
- `sheet-seeds.json` lists the hull modules and source SVGs.
- `sheet-plans.json` pins source digests, source element ranges, transforms and
  source-record digests. Its exceptions identify selection failures.
- `build-report.json` records the generated SVG digests and display notes.
- `review-sheets.zip` contains the generated SVGs, named by hull ID.
- `legacy-hulls.json` lists the 18 legacy records for separate handling.

The builder retains indexed component elements and source objects near
registered damage cells. It checks source and record digests, component
selection, vector-only content, SVG references and transformed cell bounds.
It preserves the source object transforms. These checks do not establish
that all source panels were removed or that the drawing agrees with the
registered cells. Inspect the rendered sheet before promotion.

The three rejected sheets contain raster content in their selected artwork.
Resolve these from the source artwork. Objects extending past the original
page are clipped to its viewport only when all tracked cells remain inside.
The legacy records require an explicit mapping to their current definitions.
No missing combat data is inferred.

## Reproduce

Run from the repository root.

```sh
python3 scripts/scs-catalogue/migrate-bulk-systems.py verify
python3 scripts/scs-catalogue/migrate-bulk-sheets.py verify --jobs 6
python3 scripts/scs-catalogue/migrate-bulk-sheets.py build --output-dir /tmp/scs-review --jobs 6
python3 -m unittest discover -s tests/scs-catalogue -p 'test_bulk_migration.py'
node --test tests/compact-scs-cells.test.mjs
```

Planning again requires Inkscape. It uses the source catalogue's element IDs.

```sh
python3 scripts/scs-catalogue/migrate-bulk-sheets.py plan \
  --plans docs/scs-sheet-migration/stage-5/sheet-seeds.json \
  --output-dir /tmp/scs-plans --jobs 6
```

A reviewed preview with no display-data notes can be promoted using a JSON
file keyed by hull ID. Each entry must contain the exact `svgSha256` from the
report and a `visualReview` reference describing the completed review.
The command verifies the source, rebuilt SVG and archive before writing the
public asset and its presentation transform. Run without `--apply` for a
dry run.

```sh
python3 scripts/scs-catalogue/promote-bulk-sheets.py /path/to/reviews.json --apply
```

Promotion changes presentation coordinates only. It preserves original
mechanical records, damage IDs, weapon mounts, arcs and combat availability.
