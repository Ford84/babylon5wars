# Phase 9F — remaining privateers (partial registration)

**Current status (13 December 2026): standard Cestus and Dux registered on the candidate branch; Liuli and three Raider conversions remain disabled.** The earlier source-preparation chronology below is retained as historical evidence, not a description of the current registration status.

Baseline 5632547ad43c4dd9e635b2ed26b99d1801e2de64, merged PR #324. Original local Variants-6 PDFs for Cestus, Dux and Liuli reopened, rendered and compared with positioned source text. Each sheet also prints a distinct Raider conversion, giving six configurations to review. All are disabled source evidence, not canonical hulls.

| Configuration | Printed year | CP | Hull cells (draft) |
|---|---:|---:|---:|
| Privateer Cestus | 1870 | 280 | 258 |
| Raider Cestus | 2002 | 300 | 247 |
| Privateer Dux | 1910 | 480 | 428 |
| Raider Dux | 2002 | 460 | 406 |
| Privateer Liuli | 1935 | 370 | 278 |
| Raider Liuli | 1965 | 400 | 264 |

The exact source SHA-256s, printed cards, movement, chart rows, source region labels, geometric group inventory and conversion panel transcriptions are in `centauri-phase9f-source.json`. The cell counts exclude shuttle tracks (Cestus 9, Dux 18, Liuli 18) and are calculated from source rectangle items; final source review remains mandatory. All three source files use approximately 6.45pt cells rather than the 6.75pt Phase 9E layout. Cestus keeps the four hatched cargo cells and excludes the four shaded reactor cells in the Privateer, reversing those conditions for the Raider. Liuli conversion replaces each pair of side plasma mounts with one medium plasma cannon and renumbers the starboard replacement to 5. The exact panel geometry must be translated into independently reviewed final artwork.

## Reproducible local evidence

`python scripts/centauri-phase9f-source.py /local/centauri_official.zip --output /tmp/centauri-phase9f-evidence`

Requires PyMuPDF. A fresh output directory receives three source-evidence JSONs and local numbered review rasters. The script verifies exact digests, all connected-group counts, complete single ownership, shuttle counts, configuration totals and d20 chart coverage. It does not create ship.json, source-review.json or runtime assets. Original PDFs and preview images stay local.

## Mechanics and unresolved items

- Dux: printed Restricted Deployment (10%), 20-turn jump delay, forward hangar 12 fighters and two shuttles. Review existing deployment rules, historical fighter availability and whether the Raider conversion retains the printed restriction. Do not infer faction/service exclusivity or change the printed points.
- Cestus: printed cargo icon rate 1 and the conversion panel's four-cell cargo/reactor swap. Use existing cargo and reactor mechanics after physical tracks, weapon arcs and source panel translation are reviewed.
- Liuli: the source has only Side Hits and Primary Hits, despite retaining forward/aft defence 15. Its forward particle weapon occurs on both charts; the primary chart also includes Fwd/Aft Thrust. The Compendium's ordinary direction/structure rules and Kitchen Sink §5.5.1 (p43) explicitly refer special arrangements to the relevant ship description. The original Variants-6 narrative has not been located in the supplied material. Do not silently duplicate Side Hits into invented forward/aft charts. Current shared validator requires ordinary forward/aft charts for non-LCV/OSAT/Shadow hulls; ordinary resolver assumes incoming chart or a forward/aft choice. A source-specific reviewed rule and focused direction, spine, candidate selection, structure overflow and destroyed-section tests are needed.
- Reuse the canonical weapon catalogue only after comparing the printed cards. Original arc bearings have now been checked (see below); physical system/variant layout review, actual-font static/live reconstruction, canonical registration, integrated acceptance and deployment are not complete.
- The existing Phase 9E registration and all current ships remain unchanged. Models deferred.

Preparation evidence only. No activation, gameplay change, integrated tests or deployment claimed.

## Reconciliation with Stage 5 draft #307
Recovered only its disabled source profile and focused tests, not stale shared files. Independently reopened all three originals and checked the 38 wedge associations against the actual filled path endpoints and interior (including mirrored and shared wedges). All matched within 0.1 degrees. Source path sequence and angle evidence retained for both versions of each hull. Corrected the Liuli duplicate rectangle at (299.546,568.224,306.000,574.678), drawn again offset by 0.001pt; 316 physical source cells, 44 primary structure boxes, 278/264 active hull cells. Combined archive: 1,075 unique source cells. Dux Tactical Laser power diamond is 4, not 2 as previously transcribed into the draft manifest. Light Particle Cannon power diamond is 5 on all three source sheets; correct the existing shared record (other stats unchanged). Original rules and source archive search did not yield the Liuli-specific narrative; no assumption about its direction routing or Raider eligibility. New source consistency test compares both draft representations. No canonical registration or production change.

## Draft record generation

The original PDF evidence can now be turned into six full, disabled v2 candidate records using `node scripts/prepare-centauri-phase9f-records.mjs <source-evidence-directory> <new-draft-directory>` after running `scripts/centauri-phase9f-source.py`. This builder preserves physical box groups, assigns chart tokens to physical systems, checks configuration totals and overlapping rectangles, and writes schema/capability reports and explicitly unreviewed Raider weapon placements. A separate local draft build using the recovered 9E code passed schema checks for all six, with no missing or unsupported mechanical capability for the standard Cestus and Dux. Liuli retains its absent fore/aft charts and missing narrative; Raider variants retain unresolved faction/service and fighter admission. No source-review receipt, canonical artwork or runtime activation is granted. Prior source-preparation commit cff57f4 passed 58/58 focused tests and the consolidated gate (run 1612). The new builder requires validation against the original archive and current branch before canonical import.


## Standard hull registration
Reconciled with main cbf55a129fa12c040ceb6fcdc227c9d1d65c22fc. Exact original-archive extraction and record builder executed successfully: all six v2 schemas pass, standard Cestus and Dux report zero unsupported or missing capabilities. Fresh visual comparison of all three original pages, 38 wedge associations checked by extractor, and physical source cells revalidated. Standard base artwork generated by `python scripts/prepare-centauri-phase9f-artwork.py /path/to/centauri_official.zip /path/to/disabled-drafts /new/output` with the pinned converter. Inactive conversion panel, unused cards and icon key removed from both. Cestus's reactor retains 12 active cells at original positions, cargo 8; the hatched interiors cleared and inactive shaded row removed. Dux retains 10% restriction and exact original CityD note glyph paths (not a substitute font); dual-purpose printed side chart selects only installed Tactical Laser. Five actual bundled font PostScript identities confirmed in standalone Chromium and both 2x views visually checked. All 713 active hull/shuttle cells passed 12 edge samples per cell on each of two renders, no missing samples. See `docs/phase9f-review/standard-artwork.json`. Canonical batch importer applied with actual source-review receipts: 2/2 registered and enabled. New real registered-hull tests check activation fingerprints, hit charts, cargo, jump drive, fleet limits and battle initialisation. Focused local suite 41/41 passed. Local archive excludes unrelated public assets; full integrated game and registered browser gate remain separate.

Liuli remains disabled because the special arrangement prose is absent; the original sheet says No Fwd/Aft Hits, not how to handle spine choice and overflow. All three Raider conversions still need source-backed faction/service admission, fighter eligibility for Dux, and reviewed variant artwork. No historical service end or fleet policy inferred. Temporary local-workspace export workflow removed. No merge/deployment performed.

## Reconciliation after Phase 9G merge — 13 December 2026
Main 32ee6a0 includes merged PR #333. Previous Phase 9F regression #1640 passed; its scope omitted registered-game browser acceptance. Reconciled all six overlapping files, retaining all current main entries and appending the two reviewed privateer definitions and acceptance records. Canonical module index contains 263 distinct module paths; activation and acceptance registries increase from 243 to 245 entries. Daverous, Legion-A/B and Worthus receipts are unchanged. Added regression requiring exactly one canonical record and valid activation fingerprints for each of the six Phase 9F/9G units. No privateer source records or artwork changed, and Liuli/Raider activation remains blocked. New integrated checks required before merge; no production deployment.
