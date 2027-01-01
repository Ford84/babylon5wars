# Stage 8 — historical presentation cleanup

This batch resolves missing movement labels only where the original SVG
explicitly prints N/A. The source record and its geometry remain unchanged.
Zero-filled placeholder movement tables are suppressed in the presentation.
Other missing fields, charts and additional source tables remain held.

| Outcome | Sheets |
| --- | ---: |
| Stage 5 candidates with display notes | 153 |
| Candidates with only the eligible movement-label notes | 5 |
| Released after grid and visual review | 3 |
| Held for grid alignment | 1 |
| Held for source-panel selection review | 1 |
| Candidates still held from the original 153 | 150 |

The grid-alignment hold is Centauri Worthus. Narn Ja'Dul remains held because
the preserved source selection includes original header and legend fragments.
The three raster selections and 18 legacy mappings from Stage 5 remain separate
work. The similarly named civilian Freedom Station in this batch is distinct
from the 2258 raster selection.

The audit binds each candidate to its source SVG, source record, generated SVG
and cell-grid scores. Visual decisions are recorded against the generated SVG
digest. Only passing, explicitly reviewed candidates enter the separate
historical presentation registry. The existing Stage 7 registry is unchanged.

From the repository root, run the following to verify the released assets and
registry.

```sh
python3 scripts/scs-catalogue/clean-historical-presentations.py verify
node --test tests/scs-historical-presentations.test.mjs
```

The `audit` command rerenders the five candidates using Inkscape and Pillow.
Install the repository fonts for faithful rendering. Review the rendered
candidate before updating its visual decision. The `apply` command writes
passing assets and the registry using the pinned evidence.
