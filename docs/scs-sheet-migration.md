# Migrating an existing SCS

Use `scripts/scs-catalogue/migrate-sheet.py` to retain original diagram vectors
inside a standard template. The source remains unchanged. The standard composer
builds headings, tables, keys and any additional reviewed catalogue placements
from the template plan.

```sh
python3 scripts/scs-catalogue/migrate-sheet.py inspect original.svg
python3 scripts/scs-catalogue/migrate-sheet.py build original.svg migration.json migrated.svg
python3 scripts/scs-catalogue/migrate-sheet.py validate migrated.svg original.svg
```

The migration JSON specifies the original diagram root IDs, source and target
bounds in SVG coordinates, and a component inventory. Example structure

```json
{
  "diagramRoots": ["original-diagram"],
  "sourceBounds": [0, 0, 200, 400],
  "targetBounds": [220, 270, 100, 200],
  "region": "shipDiagram",
  "components": [{
    "sourceId": "forward-engine",
    "catalogueId": "REPLACE-WITH-REGISTERED-ID",
    "damageCells": ["cell-1"],
    "armour": [],
    "weaponOrientations": []
  }],
  "templatePlan": {
    "template": "REPLACE-WITH-TEMPLATE-ID",
    "templateFields": {}
  }
}
```

Replace the illustrative IDs, bounds and template fields with actual values.
Use `compose.py template list` and `template show ID` to inspect templates.
The target bounds must fit the chosen region and retain the source aspect ratio.
Select diagram roots that contain the original component artwork, armour and
orientations. Ancestor transforms, styles and definitions are retained. Every
indexed component must be listed. Untagged legacy artwork requires manual
identification. List every damage cell and its ID, including cells named
`scscanNNN` or marked with `data-damage-cell`. Armour and orientation IDs must
belong to their component. Components without individually identified cells
need source indexing before migration.

The template plan uses the existing composer format. Add new components through
its reviewed catalogue placements. The composer continues to reject reconstructed
geometry. For altered components, first prepare a source-backed revision with
the intended changes and retain the original identifiers. Review the revision
against the source before migration. Check placement and clearance visually,
especially where new artwork overlays the retained diagram.

The output records the source file hash, component fingerprints and the retained
diagram fingerprint. Validation checks these against the supplied original and
validates the template separately. It rejects duplicate SVG IDs, missing indexed
components or cells, unresolved catalogue references and distorted scaling.
The source file is required for validation. Catalogue association does not
certify that the donor and target have identical mechanical values.
