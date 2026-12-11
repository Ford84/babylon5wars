# Universal visual ship sizing

This is an owner-approved display convention, not a Babylon 5 Wars physical-size or ramming rule. It uses the original, undamaged SCS ramming factor from the registered hull profile. It never alters combat statistics, hex occupancy, movement, damage, weapons, hull class or saved battle state.

## Reference and algorithm
Sharlin = 100% (17.5 tactical map units and 35 viewer units). Both target extents are proportional to the percentage, measured against the longest dimension of the normalised model. The same size decision feeds both tactical and showcase assets through `withVisualSize`.

The source of truth is `RAMMING_VISUAL_BANDS` in `shared/visual-size-catalogue.mjs`. The upper bounds are inclusive. Factor 1–100 maps to 20%, 101–115 to 25%, then the remaining approved graduated bands run through 690–709 = 175%; above 709 each additional block of 20 adds 5 percentage points, without a cap. Invalid, zero, negative and missing factors never receive an invented factor.

## Exceptions and migration
- The standard fighter (10%), super-heavy fighter (13%) and shuttle/breaching pod (15%) targets and existing racial modifiers/formation rules remain unchanged.
- The six approved Minbari reference ships remain 100% or 125%; Tigara, Tigarin and Leshath move to 70%. The new universal rule supersedes the earlier Minbari manual assignments for source-backed conventional hulls.
- Approved First One hull family and asset/pose sizes remain fixed, including the Vorlon Strike Cruiser substitute, Battle Destroyer family, Shadow double cruiser and dedicated Planet-Killer. New unrelated First One source hulls use the universal bands with the existing 1.25 multiplier. A hybrid or borrowed mesh does not confer First One scale.
- Existing installation sizes remain provisional and retain actual configured model extents. New OSAT or explicitly stationary platforms receive the corresponding provisional category and need review.
- Conventional historical refits and variants with valid source factors are independently calculated, even if they use the same mesh. Their source factor, not their parent's hull name or class, governs sizing.
- Known assets without a valid factor keep the legacy category (review required); unknown assets retain their existing model configuration and are marked missing data. No name-based guessing. The old family catalogue remains only for exceptions, legacy fallbacks and comparison.
- Individually approved departures can be added to `VISUAL_SIZE_OVERRIDES` by exact hull ID or family ID, with `{percent, reason}`. Percent is the base before any applicable First One multiplier. Do not add an exception merely because a hull is called a battleship.

## Audit
Run from repository root:
```sh
npm run audit:ship-sizes
npm run audit:ship-sizes -- --csv
node scripts/audit-visual-sizes.mjs > fleet-sizes.json
node scripts/audit-visual-sizes.mjs --csv > fleet-sizes.csv
```
The report contains every registered hull (including dated variants and custom refits) plus prepared models without an exact registered SCS ID. It records original structure boxes, original ramming factor, previous nominal category and percent, calculated base size, effective size and actual map/viewer extents, source, multiplier, differences and review warnings. A 30% structure/ramming discrepancy is an advisory flag only, not another sizing formula. Installation nominal percentages do not override their configured model extents. The prior percentage is the frozen pre-conversion manual catalogue, not a historical snapshot of all past releases.

The existing regression workflow publishes JSON and CSV as the `universal-visual-size-audit` artifact for sizing changes. The domain planner runs the focused catalogue and actual Three.js preview-geometry tests. Required consolidated merge gate remains mandatory. Browser visual inspection and production deployment are separate from automated tests.
