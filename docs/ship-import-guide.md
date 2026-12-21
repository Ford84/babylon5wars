# Ship import guide — source-first, single-pass

The importer registers an accurately transcribed, mechanically understood SCS. It is not a release certification programme. A 3D model is optional.

## 0. Bulk preparation directly from original sources

```sh
pip install -r scripts/scs-requirements.txt
npm run import:ship -- --prepare /path/to/centauri_official.zip --output /tmp/centauri-drafts
```

Pass one or more PDFs, ZIP archives or directories. The destination must be new. An optional `--font-map FILE` uses the converter's reviewed font mapping rules. No `--apply` is allowed. The preparation pass reads actual game hulls and executable weapon records, skips exact registered source digests, and learns candidate grid/outline templates from verified systems in registered originals present in the supplied archives. Include the complete faction archive, not only unregistered sheets, for reference coverage. It groups adjacent damage cells, ranks same-footprint system candidates using nearby vector outlines, extracts printed card matches, datacard values and position-aware d20 chart rows, identifies vector arc wedges and refit/availability evidence, and generates draft SVGs and numbered review overlays. Original PDF, positioned text, extracted evidence and unresolved fields stay together in a digest-named folder.

`preparation-report.json` is the archive-wide queue; each `ship-draft.json` has a partial disabled record and review evidence. `componentIdentification` uses the labelled icon key, scale/rotation-invariant vector outlines, compound sensor/jump-engine symbols and unoutlined armoured hull grids. Unassigned cells remain separate. `registeredComponentAudit` compares candidate geometry and types against existing verified systems from exact source PDFs without changing those records. `identifiedComponents` and `identifiedCells` count suggestions (including unknown labelled icons), not verified systems. `numericEvidence` on each identified component retains printed armour circles, adjacent system power diamonds, power diamonds on uniquely matched weapon cards, and thruster/engine/sensor/hangar icon ratings. The Second Edition Rules Compendium (PDF pages 5, 11, 15, 21–22 and 135) defines these symbol meanings. Zero is preserved only when printed; competing symbols, missing values and alternate cards remain review items. `numericCandidates` and `unresolvedNumericFields` measure extraction coverage, not verified accuracy. Existing exact-source systems and weapon catalogue power values are compared without changing runtime data. `weaponMountCandidates` links unencircled printed mount numbers, labelled weapon icons and uniquely matched weapon cards to shaded seven-hex firing-arc diagrams, including 360-degree diagrams. Bearings are measured from page-up and quantised to 30-degree lanes only within a nine-degree tolerance, retaining raw source bearings. This is candidate extraction, not a change to the game's firing-arc rules. Competing or shared diagrams, alternative firing arcs, unnumbered weapons, fighter and nonstandard arc diagrams remain review items. `registeredWeaponAudit` compares existing mount geometry, printed number, catalogue ID and arc boundaries without rewriting registered ships. `structuralSectionEvidence` associates components and weapon mount candidates with labelled divider strokes and matching, complete printed hit-location charts. Source text can recover split chart rows only with exact d20 coverage and without conflicting positioned text. Shared side charts retain separate port/starboard candidate IDs; port/starboard orientation labels without side charts do not establish separate damage sections. `PRIMARY Hit` is retained as redirect evidence, not a physical system. Crossing dividers, competing chart labels, incomplete charts, conflicts and generic station section diagrams remain review items. `registeredSectionAudit` compares source candidates to existing registered sections by exact damage-cell ownership. No runtime hit charts or section assignments are changed by preparation. `historicalRefitEvidence` retains dated or named conversion panels, their printed points and service dates, cumulative refit dependencies, replacement/addition/removal instructions, armour and sensor rating tables by printed year, conditional service notes, and explicitly shaded/hatched damage-cell candidates. Bounded alternate diagrams are separated from the base component search, with separate weapon/arc candidates; ambiguous unbounded panels remain manual review, and their possible alternative points/year values are not promoted into the base draft. The full original PDF, text and artwork remain intact. Exact registered source hashes still skip new base drafts, but source PDFs with historical evidence now receive a `refit-review.json` and appear in `historicalRefitReview` rather than silently suppressing other configurations. No new service periods, traits, replacement systems or variant records are generated by inference. Refits require independently reviewed, unconditional hull definitions and the same registration gate as other ships. Grid shape matches are suggestions, not verified ownership; shared arcs, full-circle arcs, ambiguous labels, armour, ratings, historical transformations, section assignment, small-craft and unsupported source rules still need review. Font problems are reported instead of silently substituting data. Multi-page, rotated or non-standard-size PDFs retain the original bytes and page-specific text/statistic evidence in `layout-review.json`; `layoutReview` in the archive report lists these separately from processing errors. They do not produce executable records or converted geometry. A successful preparation exit does not mean the layout queue is resolved. The output deliberately does not contain `ship.json` or `source-review.json`, so a draft cannot be registered by the existing importer. Complete those files and name the artwork to the final ID after comparison, then run the existing batch import once. No automatic activation or changes to runtime rules.

## 1. Read the source and prepare the data
Open the original published SCS. Record its publication, printed revision, page, SHA-256 and stable ship ID. Use `ship-imports/ship.template.json` and `docs/ship-schema-reference.md`. Transcribe every relevant printed value: statistics, movement charts, power, sensors, defence, weapon cards and numbered mounts, firing arcs, system armour, damage boxes, hit charts, hangar contents and special notes. Never infer a missing value. Keep the original PDF outside Git.

## 2. Resolve mechanics
Use the existing shared modules for weapon types, systems and rules. A new weapon using established mechanics needs only its source-backed card in `shared/weapons/` and catalogue registration. Implement genuinely new behaviour in the appropriate reusable module, with a targeted test and a source reference in `docs/rules-index.md`. Do not duplicate existing behaviour. Use `sourceMechanics` for printed requirements that are not understood by the runtime yet. Free-form specialNotes are not executable.

Run `npm run import:ship -- ./bundle` to inspect the bundle. The capability report/implementation plan identifies unknown weapons, systems, special mechanics and invalid data. A complete but unsupported bundle can be preserved using `--development --apply` (or automatic development routing). It stays outside the playable catalogue in `ship-imports-pending/<id>/`. Resolve the requirements, refresh with `npm run import:ship -- ship-imports-pending/<id> --refresh --apply`, then review and import normally. No placeholder weapon is executable.

New factions must also have real fleet/race, craft and racial-mechanic support where required. Existing Centauri and Minbari imports retain their current rules. Adding a model alone does not establish faction gameplay support.

## 3. Transpose the original SCS to SVG
Use the existing PDF converter and original vector artwork. Prepare static `<ship>-v<number>-schematic.svg` and editable `<ship>-live.svg`. The live SVG has editable text, project fonts and the original 612 × 792 coordinates. For example:

```sh
python scripts/import-scs.py ./bundle/source.pdf ./bundle/example-live.svg --schematic ./bundle/example-v1-schematic.svg
```

Install the pinned Python requirements. Use the actual original revision, review font mappings, and retain accurate system damage rectangles. The optional --schematic argument exports the original PDF as paths in the same invocation. Inspect the live SVG and its damage alignment; check against the source, not a generated record. Original PDFs and fonts are not added to Git.

### 3a. Mandatory historical SCS typography review

For **every** historical SCS configuration, including changes to already registered sheets:

1. Inspect the original PDF's font names, embedding status and positioned text; compare with the actual bundled CSS font faces. An unembedded font can produce substituted outlines even when the PDF viewer looks convincing. Never treat such outlines as the correct face. Source font indices are local to a PDF, not a universal mapping.
2. Restore the actual source typography in the live SVG. In the standard Centauri layout, verify Badloc ICG (ship name and name/counter fields), OCR-A BT (speed, turn cost and turn delay), Engravers Gothic BT (armour and system ratings), Omni Black (section names and weapon mount numbers), and City (body text). Use source-specific exceptions only when the original confirms them. Preserve individual glyph origins, size, rotation, colour, alignment, and all damage geometry; do not let whitespace glyphs or automatic kerning move chart columns.
3. Record a per-configuration source-backed typography entry in `docs/historical-scs/typography/<hull-id>.json`: original `sourceSha256`, `requiredFonts` (each with `family`, `role` and nonempty `samples` of source-verified visible text), and `sourceReview` describing the actual font comparison. Include every applicable face, not just City. Record any known static-fallback discrepancy and resolve it before declaring static artwork fully verified. The live artwork must not silently fall back to an incorrect face. Do not reuse a review from another PDF or configuration without checking it.
4. Render the actual game SCS with the bundled fonts. The focused CI typography check requires every changed registered historical live SVG to have the corresponding typography entry, confirms font loading and actual custom-font use in Chromium, checks the sample text and captures screenshots. Inspect the screenshots at full size for title, movement table, all armour/weapon numbers, section labels, clipping and damage-box alignment. Record the visual result in the existing source review; a browser or XML pass alone is not visual acceptance.
5. Only mark the historical sheet complete when its source comparison, typography and geometry checks have passed. Require the consolidated merge gate on the integrated revision. Do not bypass a failed or missing typography check. This is a narrow artwork check, not an additional full battle or Designer acceptance cycle.

The Balciron test family is the reference: `docs/historical-scs/balciron-test-family.md`. Its restoration script is source-specific; do not assume the same PDF font indices for other families. Run the focused check locally with a Vite server on port 5173 and the project's isolated Playwright installation: `node scripts/balciron-font-browser.mjs <hull-id> [<hull-id> ...]`. CI selects affected historical IDs automatically. For unregistered drafts complete the same source/visual review during preparation; the automatic check runs when the registered live assets are proposed.


### 3b. Historical reconstruction drafts

Use preparation/audit evidence to identify printed refit panels and original vector cells. Prepare a source-specific region recipe and run:

```sh
npm run import:ship -- --reconstruct /local/original.pdf --base-record ship-imports/BASE/ship.json --target-record ship-imports/REFIT/ship.json --recipe /local/refit-recipe.json --output /tmp/refit-draft
```

The new directory contains draft-live.svg, draft-schematic.svg and reconstruction-report.json. Static text is outlined from the actual bundled TrueType files using pinned FontTools and source glyph origins. Optional --font-dir selects the actual font directory (defaults to public/fonts); unknown faces, missing glyphs and unsupported layouts fail closed. No source, registration, review receipt or runtime asset is modified.

The recipe contains sourceSha256, baseId, targetId, year (effective servicePeriod.start), points, erase (array of {rect, evidence}), copy (array of {source, destination, evidence}) and optional labels (array of {rect, evidence, font, text, x, y, size}). Rectangles are [x,y,X,Y] in original 612 × 792 coordinates; label x is an array of individual glyph origins. Each edit needs source evidence. Destination rectangles must fit within erased regions; source artwork is translated without scaling. Start from the original PDF and original base record for every configuration, including cumulative changes. For the original historical configuration use the identical record as both base and target. Optional expectedUnassignedSourceSquares asserts the source-square count. A reviewed label may use overlayBlank:true to fill a source blank without erasing its outline; the converter rejects overlap with printed source text, erased or copied regions, and registered damage cells. Optional restoreBackground contains regions (a subset of erase), paths (original SVG path index and dSha256 of the path's d string) and evidence. It restores only self-contained original hull paths with untransformed source parents, clipped to erased regions without active cells. Source groups are expanded with unique IDs so the static outline exporter can reach text. The importer independently checks digest and identity, matches registered target cells against retained or translated vector squares, rejects cuts, ambiguous matches and visible retired cells. It reports unassigned source squares. It does not infer regions, certify written evidence, resolve weapon/armour/arc semantics or guarantee label fit. Compare all displayed values and render both drafts before normal source review. No --apply is supported.

## 4. Double-check
Compare the completed ship.json, both SVGs, and the weapon/system/rule references against the original sheet. Consult the Second Edition Rules Compendium and relevant official supplement for mechanics; use Kitchen Sink as supplementary material, identifying discrepancies. Confirm every mechanical requirement is understood, not just listed. A second source reading is required; a hash proves identity, not accuracy.

Create `source-review.json` in the bundle only after the actual inspection, with:
```json
{
  "sourceSha256": "the actual SHA-256 of source.pdf",
  "sourceReview": "Describe the actual second comparison of all printed data, mounts, damage tracks, arcs, hit charts, SVG and rules, including any source-specific decisions."
}
```
Do not copy the example as a completed review. The importer checks the digest against local `source.pdf` and `ship.json`. It automatically records the reviewed data and SVG fingerprints. No separate CI receipt, model review, battle certificate or promotion PR is required.

## 5. Import and enable
Bundle contents: `ship.json`, `source.pdf`, `source-review.json`, static schematic SVG, live SVG, and an optional GLB gzip (or valid existing-model reuse). Set input selectable and automaticCombatReady to false; the importer enables them once all requirements and review are satisfied.

```sh
npm run import:ship -- ./bundle
npm run import:ship -- ./bundle --apply
```

The first command is read-only; the second registers the hull and SCS modules, shared catalogue references, assets and reviewed availability together. It preserves the transcribed JSON and leaves the original PDF local. Unreviewed ready bundles cannot register; unknown mechanics remain in development. Use `--batch` for a directory of bundles, with the same review required for each ready ship. Use a clean checkout; don't run simultaneous imports. Verify the diff and open one PR.

## Optional model
Omit modelUrl/modelFormat/modelConfig when no model is available. A generic tactical token is used; the ship remains selectable and its SCS remains accessible. A later model registration/replacement is separate. If supplying a model, validate the bytes and identity, orientation, scale, and declared reuse relationship; no mandatory fleet-wide graphical test. Do not substitute the Vorchan for an unrelated model-less hull.

## Testing and existing records
Ordinary imports run only focused checks: schema, supported mechanics, source review/registration, SVG and changed assets; new/changed mechanics receive directly relevant tests. No compulsory full battles, full browser suite, mutation audit or Designer suite. Changed registered historical live SCSs require the focused typography check in §3a. Full regression remains available manually for releases. Require the existing consolidated merge gate before merge; deployment only builds/deploys.

Historical source modules, saved IDs and existing approvals remain unchanged. For an already registered but disabled v2 hull, the compatibility command is:
```sh
npm run stage:ship -- exact-hull-id --source=/local/original.pdf --review=/local/source-review.json --apply
```
This is one source review, not a separate acceptance cycle. Legacy accept/activate commands remain for historical diagnostics only. Never activate unsupported or unreviewed data.

## Direct source audit (no prepared bundle)

Run the read-only audit against an original SCS PDF, a ZIP archive, a directory, or multiple inputs:

```sh
pip install -r scripts/scs-requirements.txt
npm run audit:scs -- /path/to/minbari.zip > scs-audit.json
npm run import:ship -- --audit /path/to/earth.zip /path/to/narn.zip
```

The audit automatically loads the authoritative in-game hull records and reads the original PDF text and vector geometry. No ship.json, SVG, hand-written expectations or review receipt is needed. Match by exact original PDF SHA-256 and one-based page; unmatched records/pages are listed, not matched by guesswork. A record with no source digest needs its original identified before automatic comparison. The report gives source evidence, runtime values, matches/differences and areas needing review. Differences can represent documented service surcharges, source-specific interpretation or a genuine error; investigate before changing data. The geometry comparison validates individual coordinate candidates, not their system ownership. Complete printed hit-chart ranges are compared; labels, unclear weapon card fields, armour, arcs and special rules require source review. Scans and ambiguous text are not passes. Unmatched PDFs may be different revisions, fighters, other publications or unregistered ships; audit does not automatically import them. No gameplay simulation or 3D model needed. `--strict` fails on detected data differences or PDF read errors, not on missing coverage; never interpret a clean strict exit as full certification. The audit never writes to the game or modifies the originals.

### Dedicated fighter and small-craft source pages
Fighter-style sheets are routed separately when the printed flight-level combat heading, fighter/flight labels, jinking limit and free thrust are present. The source PDF stays intact and each identified page receives `fighter-page-N/fighter-draft.json`, a source schematic and an overlay. `fighterDrafts` lists these independently of ship drafts, including pages within multi-page layout review documents. Evidence includes per-fighter cost only when printed as such, service year or printed era, manoeuvring and defensive values, separate damage and dropout/destruction cells, directional armour circles, printed weapon card fields and shaded fighter hex masks. The latter are not converted to ship angular arcs. Missing or conflicting values, non-standard individual craft, special equipment, ammunition and incomplete geometry require review. A fighter catalogue record is compared only on an exact PDF digest and page match; name similarity is not approval. No fighter catalogue additions, ship.json, source-review receipts or activation writes are made.

### Stage 8: assembling coherent, non-executable review bundles
`--prepare` now runs the bundle assembler after successful extraction. The digest folders receive `bundle-candidate.json` (ship), `fighter-page-N/fighter-bundle-candidate.json` (fighter) and, where needed, `refit-bundle-candidates.json`. The original PDF and evidence/SVG hashes are retained, and `bundle-assembly-report.json` is the consolidated queue. To assemble previously extracted results without re-running Python, use `node scripts/assemble-scs-bundles.mjs PREPARED_DIRECTORY`. Existing candidate files are never replaced unless byte-identical; use a fresh extraction directory for changed evidence. Each ship candidate assembles provisional systems, source-coordinate damage cells and rows, uniquely linked mounts with matching printed power and executable weapon card, complete d20 charts with provisional component IDs, and separately identified shuttle tracks. Duplicate cells/IDs, missing or contradictory fields, unresolved sections/cards and alternative geometry are blockers; the actual v2 schema lists required fields and invalid values. The printed title can be proposed only from an unambiguous source title; final ID, faction, publication, revision and runtime rules still require review. Fighter candidates retain printed manoeuvring, damage/status tracks, flight geometry and weapon/hex-mask evidence, without forcing a ship schema or assuming a standard flight size. Historical candidates preserve explicit panels, dependencies and rating columns as deltas; they do not invent service ranges or clone base statistics. Existing registered base hulls remain untouched. Candidate records have `verified: false`, disabled flags and `registrationAllowed: false`; this is not a schema or acceptance bypass. Only independently reviewed `ship.json`, named SVGs, original `source.pdf` and genuine `source-review.json` can enter the existing reviewed registration path. Fighter catalogue registration is a separate reviewed development task. A 3D model remains optional, not an assembly blocker.

### Full faction archive validation (stage 9)
Run `node scripts/validate-scs-archives.mjs /path/to/archives /path/to/new-validation-directory` with the seven original ZIPs listed in `scripts/scs-archive-manifest.json`. The validator checks exact archive hashes and PDF counts, independently inventories PDF digests/pages and fighter routing, runs the real preparation and assembly against the live repository catalogue, then reconciles every unique source and duplicate member with its expected route. It verifies candidate source/artifact digests, disabled flags, absence of registration files, existing source ID matches and historical queues. `archive-validation-report.json` and `archive-source-inventory.json` report technical failures separately from mandatory source-review items. The validation kit CI artifact contains repository code only, not original PDFs, so archive validation can run locally without adding copyrighted source archives to Git. Passing validation means the sources are accounted for and the candidate output is internally consistent, never that every printed value has been independently verified or that any candidate may be registered.

### 3c. Automatic historical reconstruction planning (draft only)

Run the planner against the exact original PDF and the complete registered historical family. Supply the base record once and each refit record with a repeated `--target-record` argument:

```sh
npm run import:ship -- --plan-refits /local/original.pdf --base-record ship-imports/BASE/ship.json --target-record ship-imports/REFIT-1/ship.json --target-record ship-imports/REFIT-2/ship.json --output /tmp/refit-plan
```

The planner writes `refit-plan.json` and one `candidate-YEAR.json` for each era (including the base). Normal `--prepare` also writes a source-family plan for known historical records when the original PDF contains refit evidence. The planner checks source hashes, effective service dates, independently extracted vector cells, explicit cumulative dependencies, mount changes, printed rating tables, bounded alternate panels and unambiguous card frames. It proposes non-overlapping erase regions only when no active or unassigned source square is touched, and can replace same-width City date/point digits at their exact original positions. Missing/ambiguous cell ownership withholds all automatic erases. The report lists unresolved icon/arc/number extents, blank rating glyph placement, card/key layout, chart labels and source discrepancies; it never guesses these. Active alternative banks are preserved at their registered coordinates.

**Do not render a raw candidate.** `candidateOnly:true` is rejected by `--reconstruct`. Copy the candidate into a separately reviewed recipe only after resolving all layout and source review items, applying verified hull restoration and full icon/arc regions, verifying exact fonts and final cell counts, and remove the candidate marker from that reviewed copy. Neither command registers ships, changes approval receipts, or accepts `--apply`. Preserve the final actual-font/static/live browser checks and approval fingerprints.

### 3d. Centauri batch draft validation

See `docs/historical-scs/stage4-batch.md` for the exact-record validation and optional actual-font draft rendering command. The original archive and external recipe ZIP are required; no active artwork or review receipt is changed.

## Original component artwork

Use the [SCS vector library](../scripts/scs-vectors/README.md) to select verified source assemblies and their damage geometry. Match the installed system and box count before positioning a group. Keep regenerative shield values inside the facing symbol, separate from physical damage tracks.
