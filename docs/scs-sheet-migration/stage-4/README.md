# Stage 4 representative migration

The Raider Battlewagon is the first migrated sheet. Its original source is also
the source of the standard ship template. The game presents the migrated sheet for the
registered hull, which uses compact system definitions. Its existing availability
and combat readiness are unchanged.

The sheet uses the standard heading, statistics, movement tables, hit charts,
sensor panel and component key. The four weapon cards and the ship diagram
come from the original source. The diagram retains source vector elements and
their transforms. The source page panels are excluded. A uniform scale and
translation put the diagram into the template. All system and shuttle damage
coordinates use the same transform in the presentation adapter. The reviewed
source record retains its original coordinates and fingerprint. No new component
outlines were drawn.

The source SVG and the previous schematic remain in the repository. The
manifest pins the source digest and the original complete hull record digest.
The source element ranges retain paint order. They were selected from the
source bounds with a margin around the excluded areas. A rendered comparison
of the selected and full clipped diagrams at 850 pixels showed no difference
before the source footer was moved to the page credit.

## Reproduce and validate

Run from the repository root. The build command requires a new output path.

```sh
python3 scripts/scs-catalogue/migrate-preserved-sheet.py build \
  docs/scs-sheet-migration/stage-4/battlewagon.json /tmp/battlewagon-migrated.svg
python3 scripts/scs-catalogue/migrate-preserved-sheet.py validate \
  docs/scs-sheet-migration/stage-4/battlewagon.json \
  public/images/raider-battlewagon-v3-2e-sf-migrated.svg
python3 -m unittest discover -s tests/scs-catalogue -p 'test_preserved_migration.py'
```

Validation checks the source and original record digests, all 32 systems,
522 system damage cells, 20 shuttle cells and the 13 mount records. It checks
that no recorded cell crosses a clipped area, that the preserved diagram
matches the selected source vectors, and that the template content matches
the hull. The tests also check deterministic output and reject changes to the
diagram, source geometry and template.

The compact record references the shared component types. Preserving source
vectors does not grant new approval to unreviewed catalogue selections.
Other hulls remain on their existing sheets. This pilot does not establish
that every indexed source has been reviewed.
