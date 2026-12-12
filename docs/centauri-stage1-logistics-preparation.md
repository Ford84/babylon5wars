# Centauri Stage 1 — logistics source preparation
Draft only. No hull registered or activated; no deployment. Main baseline 41ae5df79876d2b4e27e7691ae53c5dc345bb647.

All six exact one-page originals reopened from centauri_official.zip, with visual inspection of each rendered page. Ten candidate configurations. Printed values below are source observations, not approved runtime records.

| Archive member | SHA-256 | Revision | Configurations (service year, points) | Unique extracted cell positions |
|---|---|---|---|---:|
| Raiders-2/Centauri civilian freighter.pdf | 13336d5b35cd3c45a64d5a8ae86be8f1ed1c51e98f2ea970ec146d3bcd21aa33 | 1: 2E/RP2 | Civilian Freighter (2175,125) | 289 |
| Raiders-2/Centauri Light Transport.pdf | 37ac99d918dc57bb9e164da4401ef1d720265dccaa85cbd3c9abd985ddaed1f7 | 1: 2E/RP2 | Unarmed (2125,30), Armed (2125,70) | 188 |
| Showdowns-8/centauri armus - capit freighter.pdf | dba34a6ec5bfc54edf2766f0469ea0bf6a2fa48039cd1af103e75203780677de | 2: 2E/S8 | Armus (1730,175), Capit (1970,210) | 461 |
| Showdowns-8/centauri virlisi logistics ship.pdf | e6624ed833315db1e65d15e81c8208942528808f1b835bf14b240b981647a18d | 3: 2E/S8 | Virlisi (1969,280) | 746 |
| Variants-6/centauri asturias carrier.pdf | d1528df4b4267ec833d191ef67be2c26e34ac064aabf44adf144d3d9c7853c39 | 1: 2E/V6 | Asturias (1985,500), 2005 (510), 2012 (530) | 507 |
| Wars of the Centauri Republic/centauri orto troop transport.pdf | aa187ca0131b53bf1d2f077d592eef61cc88b462f0856429d61714b6c032b62f | 3: 2E/WCR | Orto (1971,315) | 829 |

Local source packet contains positioned text, font inventories, source vector cells with draft group assignments, source-page SVGs and numbered overlays. 3,020 candidate positions across the original six pages, including duplicate transport copies and alternate panels; one coincident Asturias square deduplicated, Orto's 12 smaller side-projector squares recovered separately. Exact d20 coverage verified on the transcribed charts. Source packet not committed; no original PDF or font bytes in Git. Draft SVGs may substitute unembedded source fonts and are NOT registered artwork.

## Mechanics
- Civilian Freighter: 4 cargo shuttles, 10 boxes/thrust 4/armour 0/defence 12/14. Existing Lias craft profile matches. One medium-ship structure track with forward and aft chart routes; no pivot/roll.
- Light Transport: two duplicate diagrams for each configuration; register one physical hull per entry. Unarmed cargo 20 boxes/control 1, armed cargo 18/control 2 and twin array. LCV single hit chart, combined control/drive, atmospheric; review against Compendium PDF p112.
- Armus/Capit: three 11-box cargo shuttles, thrust 4, armour 0, defence 13/13. Capit replaces mounts 1–3 with light particle beams and G/H cargo bays with a jump engine (delay 40). The conventional engine sits in aft; the Capit jump engine replaces G/H in primary, and primary 13–14 routes to it.
- Virlisi: 8 forward cargo shuttles, 11 boxes/thrust 3/armour 0/defence 13/13, plus 3 ordinary primary shuttles (9 boxes, thrust 3, defence 10/11). Independent bay routing needed.
- Asturias: Astur variant; printed Unique/Rare after Y2002/Uncommon after Y2008. Availability changes independent of refit dates. 2005 replaces mounts 1–3 with light particle beams and raises aft/main thrust armour 3→4, sensor 5→6. 2012 replaces remaining projectors (six and seven split into two beams each, nine mounts total). Three independent fighter bays (6+12+12) plus three ordinary shuttles. Exact date/family semantics and reconstructed SVGs pending.
- Orto: 18 forward cargo shuttles matching Armus/Capit, plus 12 primary 8-box Lakrit assault shuttles at 20 CP each; source card matches existing Lakrit. Extend exact source ID/hash capacity allowlist, not general faction-wide eligibility. No implicit marine complements.

Compendium PDF pp112, 114, 121, 139 reopened: LCV, variant availability, assault/cargo shuttle and cargo hold rules. Shared cargo and Lakrit modules extended with two distinct 11-box profiles and source-specific Orto capacity. Tests appended to existing cargo/Lakrit suites; full Node suite not run locally (DNS prevents checkout). These changes alone do not establish the mixed-bay lifecycle, visual support or source hull acceptance. Do not merge this draft until complete.

## Outstanding
Run the canonical importer on a complete local checkout, compare source weapon arcs and system ownership independently, resolve medium structure/LCV routing, cargo/assault mixed bay tests, Asturias date-dependent deployment and refit geometry, actual bundled fonts and static/live artwork. Generate genuine source-review receipts, register all supported hulls parent-first; keep unresolved hulls disabled. Run consolidated merge gate with selected historical typography and verify deployment. Schedule remains outstanding; no completion claim.

## Second pass — CI and mixed bay validation
First exact-head regression run 48896165485: 210/212 tests passed, including both new shuttle profiles and Orto Lakrit capacity. Two failures reflect existing Shadow integration: Patrol Cruiser now has a dedicated SCS; weapon installations can carry first-one technologyOrigin. Updated assertions retain exact metadata allowlist and canonical weapon-stat comparison, and explicitly check the Patrol Cruiser's own SCS rather than allowing arbitrary sheetless models. No runtime Shadow modifications. Added source fixture mixed-bay allocation, rate, loss and recovery checks for Orto and Virlisi to the existing Lakrit integration suite. Not yet tested at this new head. No hull activation.

## Third pass — deterministic interactive dice regression
Run 48903192541: 213/214 passed, including both corrected Shadow assertions and the two mixed-hangar fixtures. Remaining failure was the API test's assumption that acknowledgement of a D100 containment roll always completes the power transaction. Source inspection of handlePower, checkVictory and executeWithDice confirms roll 1 triggers a further Carrier Escape D20 request; effects are intentionally held until replay can finish. Replaced the nondeterministic test with two test-only controlled rolls (100 and 1, then escape 20), retaining stale/foreign roll and persistence checks and asserting atomic event counts. No game logic or production RNG changed. New-head CI pending.
