# Reviewed SCS component vectors

The production sheet composer uses original catalogue vectors for every ship
component, including hull structure. It does not draw replacement damage grids.
The catalogue links each installation to a shared, PDF-verified source vector.
The placement retains the installation ID and its mechanical links.

Select a shared ID such as `kind:structure`, `kind:reactor` or
`weapon:medium-pulse-cannon`, or a linked catalogue installation ID.
The shared vector supplies the visible outline and printed grid. Check its
capacity and arrangement against the target ship before import. A shared
reference does not establish that the target installation has the same grid.

The composer rejects `componentGeometry`, per-placement `geometry` objects,
`structure` objects and `approvedArtwork: true`. Remove these overrides and
select a suitable reviewed vector. If none exists, hold the placement for
source review. Do not substitute a generated grid.

Vector sizing, placement, armour, hit charts and recognition keys remain
available. SVG validation rejects sheets containing generated component
geometry or legacy artwork overrides. Existing sheets are not migrated
automatically. Review their original source and damage cells before replacing
any artwork.

The standalone geometry module remains available for historical analysis.
Its output is not accepted on production sheets.
