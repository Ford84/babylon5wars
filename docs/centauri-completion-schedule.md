# Centauri completion schedule

**Baseline:** 10 December 2026. This is the agreed order of work for completing the official Centauri catalogue, following conventional Batch 1. Stages are sequential by default, not calendar deadlines. Update the status and evidence in this document as each stage is completed.

## Completed baseline

- [x] Conventional Batch 1: 26 of 27 prepared configurations registered, including historical refits.
- [x] PR [#237](https://github.com/Ford84/babylon5wars/pull/237) merged into main at [6f31ace](https://github.com/Ford84/babylon5wars/commit/6f31aceda819ecf1d7a133a7f5892c68d3da6e2a).
- [x] Consolidated merge gate passed on PR head `da2df44`, including historical typography.
- [x] Cloudflare production version 335 deployed at 17:33 GMT on 10 December; all 26 records, activation entries and review evidence verified in deployed Worker code.
- [ ] Direct visual selection of all 26 configurations in the authenticated live fleet builder. The deployed registry was checked, but direct browser interaction was unavailable.
- [ ] Soladon: complete prepared SCS retained outside playable registry; original Uncommon/Rare condition unresolved (Stage 8).

### Source-sheet coverage baseline

Planning inventory: 95 original PDFs in `centauri_official.zip`, 70 represented and 25 outstanding (73.7% represented). The archive filenames and planned outstanding list were rechecked when preparing this schedule. The 70 represented figure is the preceding catalogue assessment, not a fresh source-by-source mechanical acceptance audit. Each PDF is counted once, even if it contains several variants, alternate configurations or dated refits.

| Publication | Total | Represented | Outstanding |
|---|---:|---:|---:|
| Ships of the Fleet | 36 | 36 | 0 |
| Variants-4 | 3 | 3 | 0 |
| Variants-6 | 14 | 7 | 7 |
| Showdowns-5 | 6 | 2 | 4 |
| Showdowns-8 | 3 | 1 | 2 |
| Raiders-2 | 6 | 4 | 2 |
| Wars of the Centauri Republic (WCR) | 27 | 17 | 10 |
| **Total** | **95** | **70** | **25** |

## Remaining stages

| Stage | Scope | Original PDFs | Estimated complexity | Status |
|---|---|---:|---|---|
| 1 | Logistics and transport | 6 | Medium | Next |
| 2 | Historical fighters | 4 | Medium | Pending |
| 3 | Jump ships and electronic warfare | 2 | Medium | Pending |
| 4 | Upgraded warships | 3 | High | Pending |
| 5 | Remaining privateers | 3 | Medium–high | Cestus/Dux candidate registration; Liuli/Raiders blocked |
| 6 | Bases and orbital defences | 3 | Medium–high | Four configurations registered on candidate; Worthus implementation convention and integrated gate require review |
| 7 | Specialist warfare | 3 | High | Pending |
| 8 | Soladon source resolution | 1 | Source dependent | Source reviewed; conditional deployment still blocked |
| **Total** | | **25** | | |

### Stage 1 — Logistics and transport

- [ ] Civilian Freighter — Raiders-2
- [ ] Light Transport — Raiders-2 (review armed and unarmed configurations)
- [ ] Armus / Capit Freighter — Showdowns-8
- [ ] Virlisi Logistics Ship — Showdowns-8
- [ ] Asturias Carrier — Variants-6
- [ ] Orto Troop Transport — WCR

Reuse existing cargo, hangar, fighter purchase, transport and boarding mechanics where supported by the original sheets and rules. Review alternate configurations and dated changes before registration. Test only new or changed mechanics; verify cargo overlays and capacity, fighter and shuttle complements, and applicable boarding operations.

### Stage 2 — Historical fighters

- [ ] Glaive Light Fighter — WCR
- [ ] Phalan Assault Fighter — WCR
- [ ] Phalan-M Missile Fighter — WCR
- [ ] Phalan-I Heavy Interceptor — Variants-6

Review source-defined flight sizes, thrust, weapon and ammunition data, interception, carrier eligibility, variant limits and service periods. Integrate with the shared fighter catalogue and historical carriers, including Aurillia, Kasta and Sakar where source-supported. Verify purchases, launch, recovery and changed combat behaviour. Do not substitute existing modern fighter statistics.

### Stage 3 — Jump ships and electronic warfare

- [ ] Strela Light Jump Ship — WCR
- [ ] Equata Intruder — Variants-6

Review historical refits, jump engine operations, ELINT and restricted deployment against original sources. Reuse existing shared jump and EW modules; test source-specific differences, dated configurations and fleet restrictions.

### Stage 4 — Upgraded warships

- [ ] Centaurum Upgraded — Showdowns-5
- [ ] Optine Upgraded — Showdowns-5
- [ ] Talvan Upgraded — Showdowns-5

Reopen the unreliable-ship rules and the original SCS. Establish critical-hit and system malfunction behaviour, affected systems, triggers, timing and exceptions before implementing one shared reusable rule module with focused tests. Register only configurations with fully supported rules. Do not infer the exact malfunction table or penalties from the ordinary hull.

### Stage 5 — Remaining privateers

- [ ] Privateer Cestus Attack Ship — Variants-6
- [ ] Privateer Dux Jump Cruiser — Variants-6
- [ ] Privateer Liuli Destroyer — Variants-6

Review raider conversion rules, faction/service eligibility, cargo and jump arrangements, and Liuli directional hit-location rules. Reuse existing privateer data patterns without copying unverified restrictions or chart mappings.

### Stage 6 — Bases and orbital defences

- [ ] Daverous Civilian Base — WCR
- [ ] Worthus Starbase — WCR
- [ ] Legion Orbital Satellites — WCR (review A/B configurations)

Reuse the shared starbase and orbital satellite mechanics. Confirm section charts, rotation/control, deployment, immobility, grouped units and any source-specific equipment. Test changes to existing mechanics only where necessary.

### Stage 7 — Specialist warfare

- [ ] Seltat Minesweeper — Showdowns-5
- [ ] Leevan Minesweeper — WCR
- [ ] Tavor Siege Vessel — WCR

Review minesweeping, specialist shuttle operations and Mass Driver requirements in primary sources. Implement missing mechanics as reusable modules with focused regression tests; preserve unsupported candidates outside the selectable catalogue. Distinguish scenario-specific rules from general fleet availability.

### Stage 8 — Soladon source resolution

- [ ] Soladon Escort Cruiser — Variants-6

Existing prepared bundle: [ship-imports-prepared/centauri-soladon-v1-2e-v6](../ship-imports-prepared/centauri-soladon-v1-2e-v6/). The source sheet prints Celerian Variant (Uncommon/Rare), 475 CP, service year 2002; the exact condition governing the change of availability remains unknown. Locate the original narrative or other authoritative clarification, document its provenance, implement any needed conditional deployment, and complete normal source-reviewed registration. Until resolved, retain the disabled candidate and do not invent a restriction. This source investigation may proceed in parallel without blocking the other stages.

## Per-stage completion requirements

Follow [AGENTS.md](../AGENTS.md), [ship-import-guide.md](ship-import-guide.md), [development-map.md](development-map.md) and [testing-guide.md](testing-guide.md).

- [ ] Reconcile the stage queue with current main and exact original PDF archive members; enumerate every supported historical refit and variant. Count configurations separately from original PDFs.
- [ ] Transcribe printed SCS data, numbered weapons and firing arcs, damage cells, armour, movement, hit charts, hangar contents and restrictions. Document source publication, revision, page and fingerprint. Do not invent missing data.
- [ ] Reuse existing mechanics or implement genuinely missing source-backed mechanics and focused tests; document rule references in [rules-index.md](rules-index.md).
- [ ] Produce faithful static and editable SVGs. Complete mandatory per-configuration historical typography review using actual source font identities and geometry; inspect source and rendered artwork.
- [ ] Independently review the original SCS, records and both SVGs. Register supported configurations using the normal importer and source-review receipt in a single operation, parent-first where required. Keep unresolved candidates disabled.
- [ ] Require the consolidated merge gate on the integrated revision, including the focused historical typography check when applicable. Do not bypass or repeat unrelated test suites.
- [ ] Merge after the required checks pass; verify production deployment, catalogue eligibility and direct visual selection when browser access is available. Record commit, PR, tests, deployment and any deferred items.
- [ ] Update this schedule with actual counts and evidence rather than treating planned work as completed.

## Final Centauri closure

After Stages 1–8, reconcile the complete original archive against the registered catalogue. Audit historical variants, fighter availability, model associations, tactical display sizes, source restrictions, and representative fleet gameplay. Models remain optional for ship import; use the dedicated model replacement workflow for missing or revised assets. Close or explicitly record outstanding source/mechanics exceptions. Report the final source-sheet coverage, registered configuration count, production revision and verified acceptance results.

This is a dependency-ordered plan, not a release date commitment. Complexity ratings and stage order are planning estimates; original sources and existing mechanics determine the actual implementation scope.
