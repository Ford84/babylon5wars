# Tirrith Free State development plan and audit
Source: Raiders and Privateers, printed pp. 27–28, 87–89. Baseline inspected: main tree 8de7dbbc7dad3659b396d0c7235b6674c658c93c. Audit date 2026-12-23. Source inspection only; no runtime tests executed.

## Mandatory instructions (copy this section into every TFS PR description)
Reconcile with latest main before each stage; read this plan and AGENTS.md. Include stage, completed and outstanding work, evidence, blockers and acceptance criteria. Update this ledger in every PR. Reuse existing mechanics, weapon definitions, artwork and assets; never duplicate Freedom Station, distributed reactors/sensors, jump gates or campaign persistence. Preserve original SCS statistics, tracks, armour, arcs, typography and charts. Implement generic rules where practical; enforce for human and AI. Preserve damage, criticals and depleted inventories. Record source references and ambiguities. Use existing import/activation pipelines and scoped test planners; require Consolidated merge gate, never bypass required checks. Do not mark unverified stages complete or merge incomplete mechanics without authorisation.

## TFS1 source audit
- A: repository main confirmed; related open PRs #458 Tirrith map, #430 vector library, #415 campaign, #447 ballistic reporting, #437 asset consolidation, #438 Constellation. Recheck before integration.
- B: shared/weapons/particle-cannon.mjs exists (2d10+15, power 7, 1/2 turns, raking volley 10); source verification flag false, so verify activation and card against printed source. shared/weapons/standard-particle-beam.mjs uses standard-card helper (power 1, FC 4/4/4, Standard, intercept -2). Reuse both; confirm full card and runtime readiness. shared/weapon-catalog.mjs supplies shared lookup.
- C: shared/battle-command-ew.mjs lines 30–53 validates budget, terrain, LCV and command restrictions, no TFS minimum in inspected handler. shared/ship-condition.mjs lines 60,82,225 stores sensorLoss separately but combines temporary/command/hazard losses for effective output. Add configurable minimum DEW, critical-only accounting, clamp to usable output and reconcile nebula, shutdown, EW lock, purchased EW, AI and UI. Base minimum 4; reduce by floor(qualifying critical loss/2), never below zero. Verify critical recovery and persistence.
- D: shared/damage-plan.mjs lines 5–21 and 43–47 hardcodes HCV forward/aft charts and piercing paths. Extend hull-specific section selection and piercing routing, not just chart data. Verify official front/rear choice, side attacks, overflow and all modes.
- E: shared/fighter-catalog.mjs lines 77–81 includes Gorith, but no Delta-V, Double-V, Star Snake or Koist in inspected catalogue. fighterAllowedInHangar and fighterOptionsForCarrier exist; shared/fleet-setup.mjs fighterReserveProfiles filters by faction. Extend eligibility consistently for purchase, ammunition and UI; verify historical ratios against original text before enforcing. shared/fighter-hangar.mjs has launch/recovery validation and retained damage. External rails and shuttle/pod eligibility remain separate audit items.
- F: shared/ships/civilian/civilian-freedom-station.mjs already contains original TFS base (Civilian faction, 24 fighters, 4 shuttles, 583 physical boxes, 16 mounts, five reactors, two sensors, hit overrides). Its verification flags sourceReviewed/readyForCombat false; do not assume activation. Separate civilian-freedom-station-2258.mjs refit has 48 fighters, 8 shuttles, different weapons and provisional points; preserve both identities. shared/battle-command-power.mjs handles multi-sensor and base reactor containment. shared/campaign-condition.mjs lines 30–49,82 onward captures/restores condition, inventory and craft; integration tests still required. shared/hyperspace-fleet-admission.mjs exists but fixed gate transit not verified; coordinate #458. shared/orbital-satellite.mjs already has deployment, pivot, control and weapon locks. shared/battle-dew-mines.mjs exists; do not assume all Drazi mine mechanics are missing.
- G: confirmed reusable weapon records, Gorith, base records, hangar, campaign condition and satellite primitives. Confirmed HCV routing gap and EW handler extension need. Unverified: signed power deficit end-to-end, full weapon activation, exact fighter eligibility, AI/UI paths, fixed gate transit, Drazi mine types, external rails, shuttle/pod restrictions and complete runtime integration. Audit remains partial until these are inspected; no tests claimed.

## Schedule
TFS1 A–G: audit baseline, weapons, EW, hulls, craft, station/gate/persistence, gap analysis. Status: partial; resolve outstanding evidence above before affected implementation.
TFS2 A–E: faction, dates, shared particle cannon and standard particle beam, equipment eligibility.
TFS3 A–H: minimum DEW, critical accounting, UI/server validation, AI, hull-specific charts, signed -4 power deficit, persistence, focused tests.
TFS4 A–I: Blockade Runner source/vector/tracks/registration; System Monitor source/vector/tracks/registration; visual comparison. Use official SCS and existing import pipeline.
TFS5 A–I: audit Delta-V/Double-V, register missing fighters, verify Gorith, Star Snake, Koist, cross-faction eligibility, historical ratios, shuttles/pods, launch/recovery/persistence.
TFS6 A–H: models, provenance/licence review, GLB optimisation, textures, assignments, orientation and asset manifest.
TFS7 A–G: existing station registration, equipment, controller assignment, gate transit both directions, configurable preset and integrated battle.
TFS8 A–G: external rails, detection, launch/recovery, structural damage, missile eligibility, eligible Raider hulls, regression.
TFS9 A–I: Drazi mine audit, deployment, detection, damage, clearance, OSAT registration, restrictions, system integration, AI/tests. Reuse existing mine and satellite primitives.
TFS10: source fidelity, human/AI EW, critical recovery, hit routing, power deficit, weapon arcs/recharge, craft inventories, station/gate, campaign restoration, asset audit, latest main and required checks.
PR1 TFS1–4; PR2 TFS5–7; PR3 TFS8; PR4 TFS9. Apply relevant TFS10 criteria to each. No runtime changes in audit commit.

## TFS1H follow-up source verification (2026-12-23)
- Signed power deficit: shared/advanced-ship-state.mjs lines 74–119 passes signed extraPower to powerBudget, computes shortage and rejects excessive purchases; lines 202–217 implement AI deficit handling. shared/battle-command-power.mjs line 72 uses prepareShipPower; src/PowerActions.jsx lines 54,69 exposes printed surplus and crew bonus. Reuse; test -4 on System Monitor, recovery, shutdown and AI. No new power engine.
- AI EW: shared/battle-ai-combat.mjs aiEWCommand lines 27–50 allocates offensive and residual defensive EW, including nebula and scout exceptions. No minimum DEW enforcement in inspected paths. Share a single minimum calculation with server validation and UI; UI EW component still needs locating before implementation.
- Fighter eligibility: shared/fighter-catalog.mjs lines 101–110 already provides hull-specific allowedFighterIds and a specific civilian-freedom-station-2258 exception for contemporary conventional six-craft flights. Preserve that exception; do not impose historical TFS restrictions on the independent refit without explicit scenario choice. Original base and mobile TFS hulls need authorised list support across faction boundaries.
- Missiles: shared/ship-missile-technology.mjs purchaseMissileMagazine validates rack, type and year; purchaseShipMissiles is existing entry point. Add TFS allowlist at purchase and transfer boundaries as applicable, not a new missile engine.
- Pods/shuttles: shared/breaching-pod-catalog.mjs maps faction to profile; inspected profiles Centauri, Narn, Minbari, Earth, no TFS suppliers. shared/standard-armed-shuttle-rules.mjs already implements upgrade and identification. Extend registration/eligibility, verify original source profiles.
- Mines: shared/minefield-scenario.mjs lines 11–51 explicitly uses CENTAURI_MINE_CARDS and Centauri cost validation. shared/battle-minefield.mjs provides setup, EW, movement observation and visibility. Existing tests battle-minefield, battle-stationary-mine-fire, battle-small-craft-mine-fire and mine-attack-lifecycle. TFS9 must generalise card selection and add verified Drazi profiles, not rewrite the lifecycle. Orbital satellite engine and tests already exist.
- Remaining unverified: fixed gate transit implementation on #458, external fighter rails, precise Drazi mine and supplier equipment cards, EW UI path and runtime activation checks. Gate and rails are later-stage dependencies; verify before TFS7/TFS8 respectively. Exact source equipment rules before TFS5/TFS8/TFS9. No runtime tests executed. TFS2 faction and shared weapon registration can proceed after checking latest main and weapon readiness; do not claim full audit closure or complete TFS1H until remaining evidence is recorded.

## TFS2 registration progress
A: registered Tirrith Free State in shared/ship-races.mjs.
B/E: shared/tfs-faction.mjs records independence 2248 and equipment policy from Raiders, Pirates & Privateers p28. Metadata only; wire purchase eligibility in TFS5/8/9. Hull service dates belong to TFS4 and do not override pre-independence base history.
C/D: reuse particle-cannon and standard-particle-beam; inspected existing definitions (2d10+15 raking, 7 power, 2 turns, FC 5/4/2, intercept -1; 1d10+6 standard, 1 power, 1 turn, FC 4/4/4, intercept -2). Particle cannon readyForCombat remains false; do not activate without tests. No duplicate weapon definitions.
Outstanding: branch was six commits behind main at comparison; reconcile before merge, run focused registration and weapon checks, verify activation and integrate policy. No tests executed. TFS2 partial, not merge-ready.

## TFS2F acceptance
Reconstructed branch from main 808105c, retaining original audit branch. Added tests/tfs-registration.test.mjs for faction isolation, policy and both shared cards. Tests pending GitHub CI. Particle Cannon readiness remains false pending runtime evidence; no activation claimed. Equipment policy enforcement deferred to designated stages. Draft PR for verification, not merge approval.

## TFS2F evidence and TFS3A
PR #460 run 51427093775 regression job 158910617959: 47 passed, zero failed, including all three TFS registration tests. Main comparison zero behind before TFS3A. Weapon card statistics verified, full Particle Cannon firing/rearming not established; readiness flag retained. TFS3A generic helper shared/compulsory-defensive-ew.mjs and focused tests committed. Config minimum 4, reduction per two qualifying sensor critical losses; temporary output caps and EW prohibition do not change critical loss. TFS3B must identify sensor-only critical accounting (existing sensorLoss also includes command damage); TFS3C/D connect server/UI/AI and resolve command-lock interactions. No runtime enforcement yet. TFS3A CI pending; TFS2F full weapon readiness outstanding.

## TFS3B sensor critical accounting
Main comparison zero behind at start. Authoritative sensor critical resolver increments qualifyingSensorCriticalLoss separately from aggregate sensorLoss; command and temporary losses do not increment it. Critical repair reverses both sensor output and qualifying loss through existing repair operations. Legacy conditions default to zero qualifying loss rather than guessing from mixed sensorLoss; new TFS hulls have no legacy records. Campaign condition snapshots already copy effects; dedicated round-trip test deferred to TFS3G. Added focused tests for legacy/command isolation and repair. CI pending; server/UI/AI integration remains TFS3C/D. Particle Cannon full readiness remains outstanding.

## TFS3C server and player EW allocation
Main comparison zero behind at start. Shared compulsoryEWForHull and validateCompulsoryDefensiveEW now used by battle-command-ew.mjs and ElintActions.jsx. Server rejects under-allocation before mutation; UI defaults to compulsory allocation, displays minimum and blocks invalid submission. Hull property compulsoryDefensiveEW to be registered in TFS4. Ordinary EW pool used, not specialist ELINT pool. Nebula prohibits allocation; existing command fixed-allocation lock takes precedence (provisional conflict policy, verify against source before final acceptance). Tests cover shared validation, critical loss, unconfigured hull and exceptions; full command/UI integration tests pending TFS3H. AI integration TFS3D outstanding. Latest CI pending; Particle Cannon full readiness outstanding.

## TFS3D AI integration
Main comparison zero behind at start. battle-ai-combat.mjs aiEWCommand uses shared compulsoryEWForHull and allocateCompulsoryEW for configured hulls, reserves minimum before offensive allocation, respects offensive cap and target availability, preserves existing nebula and command-lock branches. Configured AI uses conventional personal EW only; specialist support/mine/ping allocations cleared as a conservative policy for Blockade Runner. Unconfigured hull paths unchanged. Added 234 budget/loss/cap combinations and no-target test; latest CI and full AI battle integration pending. Hull registration TFS4; command-lock precedence provisional; Particle Cannon readiness outstanding.

## TFS3E non-standard hull routing
Reopened Raiders, Pirates & Privateers printed p28 and Blockade Runner SCS (PDF p88): special hull arrangement no Fwd/Aft hits, side chart 1–5 thrust, 6–8 beam, 9–18 structure, 19–20 primary; primary 8–10 Fwd/Aft thrust. Added hull hitRouting='side-only' helper and integrated live vorchanHitToken, beam piercingSections (also used by ballistic piercing), and damagePlan. Provisional interpretation rotates HCV geometry: lateral attacks use facing side, end-on defender chooses side; lateral piercing crosses both sides and primary, end-on piercing chosen side and primary. Source SCS does not explicitly resolve these cases; verify against general special-hull rules before acceptance. Existing structure overflow engine reused, but live overflow, forced chart/reroll, choice UI/AI and all-mode integration tests remain outstanding. TFS4 must register chart rows and exact system overrides. Focused planner tests added; CI pending. Main zero behind at start. Particle Cannon readiness outstanding.

## TFS3F System Monitor power deficit
Reconciled branch with main 56ebc96 (12 commits, five non-overlapping files) using two-parent commit. Existing calculateReactorBudget and passivePowerChoices in advanced-ship-state.mjs support signed extraPower, deactivation, reactor loss, purchase limits and shutdown; PowerActions.jsx displays printed surplus and shortage. No duplicate runtime mechanic. Added synthetic -4 hull tests using 7-power cannon and four 1-power beams, destroyed systems, shutdown and passive allocation. Final System Monitor hull registration and live player/AI tests remain TFS4/TFS3H. CI pending; Particle Cannon readiness outstanding. Existing automatic shutdown policy retained.

## TFS3G campaign persistence
Main zero behind at start. Inspected shared/campaign-condition.mjs: capture copies authoritative condition including all effects and damage tracks; restore validates pinned catalog/revision and matching track IDs, rebases clocks, restores finite inventory and replaces carrier craft lists. No separate TFS persistence format needed. Added tests/tfs-campaign-condition.test.mjs for qualifying sensor loss including zero after repair, side/primary tracks and armour fields, reactor loss, snapshot isolation, depleted ammunition/marines and surviving craft. Printed -4 remains hull metadata, not portable damage. Synthetic fixtures only; actual repair-to-capture and worker battle initialization, actual hull power calculation after restoration and final SCS track mapping require integration verification. CI pending; no runtime changes. TFS3H must inspect all accumulated failures and resolve provisional rules before acceptance.

## TFS3H integrated regression (in progress)
Main zero behind at start. Run 51436619024: 1586 tests, 1482 passed, 104 failed. Predominant regression null hull hitRouting access in vorchanHitToken; fixed with optional chaining (5f393da). Updated exact faction list regression for TFS (f3624eb). Other failures include Freedom Station asset identity and linked fighter test; inspect fresh run before attributing or changing unrelated code. TFS3H not accepted: latest CI pending, remaining failures, provisional command lock and side-only routing rules, live integration and Particle Cannon readiness outstanding. Do not merge or mark complete.

## TFS3H.2 regression closure
Run 51437947010: 1590 tests, 1589 passed, one failed. Null routing and faction corrections verified. Main already intentionally overrides Freedom Station tactical mapSize to 30 while catalogue preview retains mapSize 42 and previewSize 84. Corrected stale deep equality expectation in freedom-station-2258-layout.test.mjs (b28def4), preserving all other identity and rotation assertions. No production asset change. Main zero behind at inspection. Fresh consolidated gate pending; Particle Cannon live readiness and provisional rule interpretations remain outstanding. Do not mark TFS3H accepted until evidence recorded.

## TFS4A source extraction
TFS3H.2 run 51439325616 passed all 1590 regression tests, AI acceptance and consolidated gate. Main zero behind at inspection. Original Blockade Runner PDF page 88 extracted locally as PDF and 300 DPI PNG; source transcription committed in docs/tfs/blockade-runner-source.md (8e587ff). Scan is not vector artwork; exact arc tracing and box mapping TFS4B/C. Printed p28 confirms compulsory DEW reduction. End-on/piercing and command lock interpretation still provisional; Particle Cannon live readiness still outstanding (not a Blockade Runner weapon). Source preparation only; do not activate or claim mechanics acceptance until outstanding verification resolved.

## TFS4B.1–5G — Blockade Runner reconstruction
Consolidated editable review draft: docs/tfs/blockade-runner-draft.svg. Source-traced hull, reused library bodies, provisional weapon arcs, City font references, 277 ship cells and 9 shuttle cells, ratings, charts and information panels. Removed duplicate beam cell artwork; added unrounded movement reference (not verified printed table). Source counts, exact arcs, component resizing, overlaps, original typography and Chromium inspection remain open. No registration or activation. Branch was 29 commits behind main at consolidation; reconcile before acceptance. TFS4B.5G partial, not source-reviewed.

## TFS4B.6D/E — source comparison
Ubuntu run 51566222919 passed all required checks; screenshot artifact 17759922703 inspected against printed p87. Corrected reactor/cargo identities, armour placements, side thruster positioning, removed spurious structure outlines, restored sensor DEW diamond and printed speed 1–12 table. Forward thrust corrected to 18 cells; total 280 provisional cells. Updated screenshot assertion. Fresh rendering and source geometry/arc review remain required; no activation.

## TFS4B.6E.3–4 — information layout and geometry
Run 51567724307 passed. Restored source information panels and section labels in b8bae67. Reopened printed p87 and enlarged arc diagrams: mounts 1/2 identical port-biased semicircle, 3/4 mirrored. Forward thrust is 5×3, not 6×3; revised total 277. Source-traced directional thruster outlines replace unsuitable library geometry; existing remaining library artwork retained. Numeric arc boundary convention and final Chromium comparison remain outstanding. No activation.

## TFS4B.6E.5 — draft weapon mapping
Static SVG enumeration confirms 277 ship cells across 17 tracks and nine shuttle cells. Mounts w_01–w_04 map respectively to beam-1–beam-4, cells 1–4, armour 3, Standard Particle Beam; mounts 1/2 port, 3/4 starboard. Machine-readable draft: docs/tfs/blockade-runner-weapon-mapping.json. Arc angles deliberately null and verified false pending exact source boundary inspection. Run 51569433100 still in progress at inspection; no fresh screenshot artifact. Static count is not final rendered/source acceptance. No activation.

## TFS4B.6E.6 — typography and arc confirmation
Commit b1f5717 passed run 51571806611 including consolidated gate. Artifact 17762312336 inspected: 277 ship cells, nine shuttle cells, both City fonts, no out-of-sheet text. Aft labels separated; sensor panel clearance improved. Reactor lower rating still touches armour circle and engine rating touches outline; retain as visual polish before operational acceptance. Printed p87 enlarged arcs show semicircles with diagonal diameters, snapped to hex bearings: w_01/w_02 240–60 clockwise; w_03/w_04 300–120 clockwise. Mapping committed cd6434e; numerical values derived from graphic, not printed numerals. Boundary inclusivity and rolled-ship behaviour to test in TFS4C/D. No activation or merge. New commits require fresh checks.

## TFS4C–C.2 — pending operational mapping validation
Mapping 9ab2ae2 contains 17 systems and 277 ship cells, physical thruster sections, explicit port/starboard/primary overrides and compulsory EW. Importer requires 612×792 rectangle bounds; e8dc9d8 normalises coordinates from 1087×1400. f4f5be8 adds tests for unique bounded cells, row totals, all d20 chart rolls, override targets, weapon tracks/arcs and EW. Live server EW validation and damage override lookup inspected. Pending CI, full importer acceptance, live movement/damage/critical and overlay tests on registered hull, source count reconciliation and shuttle coordinate mapping. No activation or merge.

## TFS4C.3 — integrated condition and damage tests
65c35fa adds experimental hull fixture using existing client battle registry, with verified flags only on fixture components because newCondition filters unverified systems. Exercises actual newCondition, hullThrusters, vorchanHitToken, standard volley armour and mount damage, resolveShipCritical and compulsory EW reduction. No production registration. CI pending; destruction, overlay and full importer acceptance remain outstanding. Fixture class and critical return contract require test confirmation.

## TFS4D.1 — reconciliation and source review
Prior acceptance run 51578016993: 1767/1767, typography, AI and merge gate passed. Reconciled main f13056d3 via e1bbb58; 17 upstream files, one overlap battle-ai-combat.mjs, preserved new piercing target logic and compulsory DEW. Reopened original Raiders and Privateers printed p87: forward thruster 5x3=15, aft 7x3=21, each side 3x5=15; ratings 6/12/6/6, armour 4/5/4/4. Reactor 4x8=32, cargo 5x2=10, engine 5x4=20, sensors 4x3=12, side structures 4x10 each, primary 4x8, command 4x2, four weapons 4 each, hangar 1. Total 277 ship boxes plus 9 shuttle. Original printed sheet confirms 320 points, 2249, no jump, compulsory 4 DEW. Sensor critical reduction requires separate rules text verification; arc numerical interpretation and production overlay acceptance remain pending. No activation. Fresh CI required after reconciliation.

## TFS4D.2 — permanent hull identity
Added tfs-blockade-runner-v1-2e-rpp using v2 imported definition and normal registry (fcddaba, b59d603). No activation manifest or evidence changes. Uses canonical heavy_combat class, existing mapping and weapon card. Registration regression 0182dc3 checks permanent lookup, 17 condition tracks, 277 boxes, weapon resolution and inactive status. Source hash, production artwork and shuttle coordinates, arc verification, final EW review, movement and power acceptance remain pending. Draft verification.valid=false intentionally. CI not yet confirmed; no merge.

## TFS4D.3 — permanent SCS assets
Prior run 51587234260 succeeded; branch zero behind main at start. Installed schematic and live SVG (d72c962, 9e6d731), scaled draft coordinates to canonical 612x792 with independent axes matching existing mapping. Live SVG uses presentation attributes instead of inline styles to satisfy ScsArtwork allowlist; font faces rely on app fonts. Hull asset URL and nine shuttle rectangles registered (8d2c594). Static asset and shuttle mapping regression added (2b4af4f). Production React rendering and visual comparison remain unverified, as do final source fingerprint, arcs and EW review. No activation or merge. Fresh CI pending.

## TFS4D.4 — registered hull mechanics integration
Prior workflow 51592598673 succeeded; zero behind main at start. Commit 0de31db replaces experimental hull fixture with permanent catalogue lookup for live condition, side-hit routing, weapon damage/overflow, criticals and destroyed output. Adds canonical beam profile, printed movement arrays, effective free thrust, reactor budget and compulsory EW allocation tests. These are component-level integration tests, not full battle command or movement execution acceptance. Numerical arc boundaries, source EW reduction review, firing/interception execution and full human/AI battle remain pending; no activation. CI pending.

## TFS4D.5 — production SCS overlay browser acceptance
Prior workflow 51595107507 succeeded; zero behind main at start. Commit 52cf23e mounts actual ShipSystems React component in Chromium via Vite, using permanent hull and canonical condition, checks live artwork and 277+9 cells, renders 21 ship and 3 shuttle marks, captures intact/damaged PNG and JSON. Test harness uses synthetic condition, not live battle; browser execution, exact production overlay geometry and manual visual inspection still pending. No activation or merge.

## TFS4D.6 — battle acceptance tests
Prior workflow 51601565463 passed after React DOM import correction; branch zero behind main at start. Added mirrored Runner and damaged Runner vs Vorchan production AI scenarios (0db688d), bounded three-turn and JSON reload tests (d1c2287), human-issued authoritative power/initiative/EW/movement-done/fire-empty turn and invalid DEW rejection (58946a6). CI pending. Human test is scripted, stationary and does not fire; actual human movement/fire/interception and explicit arc boundary acceptance, source EW review, manual SCS screenshot inspection remain outstanding. No activation or merge.

### TFS4D.6 regression corrections
Run 51616889352: missing cargo transfer rate and human fire actor order corrected in c989515 and 6f6fd21; transfer rate 1 provisional. Run 51667065978: only AI shots assertion failed; mirrored Runner completed three turns with zero shots. Permanent profile overrode previously mapped arc verification, preventing targeting. d9ccb0c preserves mapped arcs while retaining inactive hull. Source graphic re-inspected; numerical boundary/roll tests and full CI pending. No assertion weakened, no activation or merge.

### TFS4D.6B — human movement and fire
Workflow 51668835027 passed; zero behind main at stage start. Commit 2c6ec9c adds scripted human acceleration using aft thrust, one hex advance, compulsory EW, offensive beam and defensive reservation, authoritative fire journal and turn progression. CI pending. Actual interception against an incoming shot, arc boundary/roll checks and manual visual review remain outstanding. No activation or merge.

### TFS4D.6C — final mechanical tests
Workflow 51672591499 passed; zero behind main. Commit e6406ac adds all six axial bearings for each mapped beam, inclusive boundaries, rolled mirror and human reserved beam interception against incoming Vorchan plasma, checking expenditure. CI pending. Arc tests validate existing mapped interpretation, not independent source geometry. Manual visual review, source fingerprint and activation evidence remain outstanding. No activation or merge.

### TFS4D.6E — artwork correction pass
Branch zero behind main. Commits 9dbf6d4, bd9e4c6, dce0d62 adjust rating labels, redraw arc icons and add four power diamonds across draft/schematic/live. Damage coordinates unchanged. New Chromium checks pending; artwork positioning and fidelity require screenshot inspection. Arc icons are reconstructed, not exact source vectors. Independent source geometry and sensor critical rule verification remain outstanding; cargo rate provisional. No activation or merge.

### TFS4D.6E — acceptance reinspection
Run 51677832996 all required checks passed. Artifact 17805601795 manually inspected: 277 ship cells, 9 shuttle cells, City fonts loaded, no overflow, synthetic marker error 0.00152. Source p28 (PDF p29) confirms hardwired 4 DEW reduced by one per two EW points lost to sensor criticals; existing rule matches. Source p87 shows one weapon power diamond in weapon data, not at each mount; latest screenshot showed side ratings on damage cells. Corrected across three SVGs in 3dedfef/d04d0b6/3958068, restoring source-style arc symbols and rating placement. Numerical arcs unchanged; source graphic interpretation remains approximate. New render required before visual signoff. Cargo transfer rate provisional. No activation or merge.

### TFS4D.6E — corrected render review
Run 51680090914 passed; artifact 17806761877 inspected. Side ratings clear of tracks and single power diamond in weapon panel. Minor engine/aft rating alignment imperfections remain; reconstructed artwork not exact source facsimile. Artwork correction pass accepted for functional presentation, not exact reproduction. Independent arc interpretation and provisional cargo rate remain activation review items. No activation or merge.

### TFS4D.7A — activation capability preparation
Zero behind main. Added exact source-fingerprinted Runner faction capability and registered tested compulsory DEW and side-only hit routing in the source mechanic registry. Existing source-reviewed promotion path permits deferred model. Remaining: validate schema and capability report, resolve source arc/cargo assumptions, generate authentic source/record/asset fingerprints via stage command, update manifest and fleet tests. No activation or merge.

### TFS4D.7C — Permanent activation
Run 51691844719 passed and emitted source-reviewed evidence. Installed exact evidence and enabled Runner in permanent manifest; raw hull remains inactive by contract. Added fleet catalogue, 320-point, 2249 date and real condition/shuttle restoration tests. Final CI pending. Cargo rate, end-on routing and arc interpretation remain documented conventions; model deferred. No merge.

### TFS4E — System Monitor source extraction
Runner activation run 51695200197 passed. Monitor original PDF page 89 and printed p28 inspected; source transcription in system-monitor-source.md. Engine efficiency corrected to 2/1. Exact cell counts and arc geometry require further high-resolution verification before mapping. No Monitor activation or merge.

### TFS4F.8A/C/D — Vector audit
See vector-component-arc-audit.md for component counts, armour, ratings and all 22 arc interpretations. Runner runtime arcs agree. Monitor V2 33% deployment restriction recorded; no runtime profile yet. Editable typography and production asset replacement pending; no activation changes.

### TFS4F.9 — Visual acceptance inspection
Run 51942119518 passed all required checks. Artifact 17909752252 inspected against RPP printed p87: 286 production cells, max error 0.000009765625 SVG units; 21 component marks and 3 shuttle marks; armour reductions 4→3 and 4→0. All five fonts loaded. Visual review found 25 replacement characters in hit tables and turn cost; production SVGs corrected to spaces preserving positioned text and source archive. Asset fingerprints updated; regression and fresh visual inspection required before closure. No Monitor activation or merge.

### TFS4F.9 — Final acceptance and closure
Run 51946738751 passed on 77d5358. Artifact 17912215307 downloaded and production intact, damaged and armour-loss screenshots visually inspected. Hit tables and turn cost now legible without replacement glyphs; component and shuttle marks remain aligned and armour reductions correct. TFS4F.9 accepted and closed for production SCS artwork. Existing documented mechanical conventions and deferred model remain unchanged. Next: System Monitor permanent hull registration and operational mapping. No merge or Monitor activation.

### TFS4G.1 — Operational candidate preparation
Prepared V2 2E/SF2 candidate with source-audited 18 mount arcs, 487 ship and 18 shuttle cells expected, permanent -4 power, no compulsory DEW, 33% limited deployment pending rules implementation. Candidate artwork preserves editable vector source and normalises 31 replacement glyphs to spaces provisionally; source comparison required. V1 RPP extraction is a separate revision; reconcile all candidate stats with V2 before registration. No live hull, activation or combat readiness claimed. Next: exact geometry extraction and V2 source reconciliation, then runtime registration and weapon readiness.

### TFS4G.2 / TFS4G.3A — Revision comparison and raw geometry extraction
V2 editable text compared against V1 source transcription: movement, defence, power, points, service date, weapons, hit charts and hangar agree; V2 explicitly prints Limited Deployment (33%). Original V1 visual comparison not repeated. Extracted all 505 unique white 6.75-unit square paths (both horizontal-first and vertical-first SVG path forms), transformed into 612×792 coordinates; all in bounds. Source path indices retained. Component assignment and visual overlay verification remain pending; no runtime registration or activation.

### TFS4G.3B — Component assignment
Assigned all 505 extracted cells to 36 named tracks using source path runs, spatial bounds, printed mount labels and audited counts. Stable component-local IDs and source-cell provenance retained; row-band ordering provisional pending visual overlay review. All cells assigned exactly once. No runtime registration or activation. Next TFS4G.3C visual review, particularly mount identity and cell ordering.

### TFS4G.3C — Overlay verification preparation
Reparsed every assigned original SVG path independently; all 505 bounding rectangles match exactly (maximum error 0). Generated labelled, numbered overlay SVG on original candidate artwork. Refined ordering to group rows within 1 SVG unit before sorting left-to-right, avoiding rounding-boundary splits. Rendered visual inspection remains required before sign-off; no runtime registration or activation.

### TFS4G.4 — Permanent inactive hull registration
User accepted proposed SVG appearance. Registered V2 System Monitor with 34 ship tracks, 487 ship cells, 18 shuttle cells, 18 mounts, complete hit charts, -4 power and 33% deployment metadata. No compulsory DEW. Fighter types, production SCS, combat readiness and activation remain gated. CI verification pending.

### TFS4G.5 — Production SCS installation
Installed approved V2 original-vector schematic and live artwork with 487 ship and 18 shuttle geometry markers. Connected permanent hull to production asset URL. Added Chromium test using real ShipSystems viewer for five fonts, all 505 cell bounds, intact and damaged rendering, two shuttle tracks and armour reductions; wired into existing typography workflow. Results and rendered screenshots pending. Hull remains inactive.

### TFS4G.5 — Accepted at 9c3a96a
GitHub run 51952937747 passed the consolidated gate. Reviewed browser artefact 17913743216 recorded 505 aligned cells (maximum SVG error 0.000026), all five fonts, 28 ship marks, five shuttle marks and port structure/sensor armour reductions. Intact and damaged screenshots visually reviewed.

### TFS4G.6 — System Monitor Particle Cannon
Base 770fb424, zero commits behind main. Rechecked Raiders, Pirates & Privateers 2E/RPP PDF p89 against V2 and the Compendium PDF p42 raking rule. Reused the shared Particle Cannon and existing registeredForShipFire path. The catalogue keeps readyForCombat false for promoted imports. No global promotion, hull activation or rules change was necessary.

tests/tfs-system-monitor-cannon.test.mjs exercises ten individual mount tracks, four armour and eight boxes, seven power released against the printed four-point deficit, FC +5/+4/+2, range -1 per two hexes, defensive -1, offensive and defensive recharge and disabled/arc exclusions. Every mount fires via player orders on turn one, splits 2d10+15 into 10/10/9 with paired sevens, is blocked on turn two and can be declared on turn three. Basic AI resolves both five-cannon end-on groups with the corresponding beams powered down. Command and readiness coverage uses the inactive registered hull in isolation. Fleet selection remains disabled.

Local focused acceptance passed 117/117 including 16 cannon cases, TFS, catalogue, targeting, orders, resolution, guided combat and CI routing. The consolidated gate remains required before merge. Outstanding work includes wider hull acceptance, fighter integration and fleet activation.

### TFS4G.8 interim implementation evidence
- User approved base-hull interpretation: 33% means one third of eligible faction vessels, rounded up; not a verified publisher rounding rule. Shared tactical fleet validation now applies this to Monitor only (2e6ebd6); boundary tests fdc2069. Campaign acquisition enforcement remains separate and unverified.
- Existing Gorith profile enabled for Monitor purchases (02fd676), capacity tests b617bde. Double-V, Star Snake and Koist require source-backed registration; no fabricated profiles. Historical fleet fighter ratios remain outstanding.
- Ordinary shuttle initialisation, printed stats, damage retention and destroyed hangar tests submitted (60f5154). Live launch/recovery and regression results remain unverified.
- Monitor remains inactive. TFS4G.8 final acceptance not yet certified.

### TFS4G.8F regression checkpoint
User reports successful regression for 4173e6b (run 51970820852). Campaign fleet adapter inspected: campaignFleetRules.validate and validateCombined both invoke shared validateFleet, which invokes fleetDeploymentLimits. Thus the Monitor ratio is inherited by campaign roster validation without a second implementation. Activation remains gated; missing fighter profiles and live craft acceptance are not certified by this checkpoint.

### TFS4G acceptance scope clarification
User explicitly approved acceptance using only currently registered fighters (Gorith). Double-V, Star Snake and Koist remain source-authorised future TFS5 registrations, not Monitor activation blockers. Do not fabricate or test absent fighter profiles. Complete remaining operational, persistence and activation-preparation changes as a batch before requesting further regression; automatic push-triggered CI may still run. Integrated inventory regression e046494 reported successful by user; shuttle launch/recovery test 131676a pending verification.

### Revised ship acceptance policy (user direction)
For Monitor and subsequent TFS hulls, verify source SCS components, damage cells, armour, arcs, hit charts and correct runtime bindings; confirm required mechanics exist and are connected. Reuse established mechanics without exhaustive per-hull behavioural tests. Target tests only at new/changed mechanics or concrete suspected defects. Practical gameplay is the remaining behavioural acceptance route. Consolidate G.8–G.11 into a source/binding audit and activation preparation; do not require individual human/AI or persistence tests absent a specific concern. Existing CI merge gates remain intact. Gorith-only current fighter acceptance remains approved.

### TFS4G.11 consolidated activation submission
Source-reviewed activation evidence f83f64e, manifest eb84993, catalogue assertion 1f5f40c, exact faction capability recognition c345fd8. Runtime record inspected: 34 tracks, 487 ship cells, two nine-cell shuttle tracks, 18 mounts. Fingerprints computed from fetched source and SVG content using verifier's stable JSON source-only algorithm. Prior visual review reused; no fresh visual claim. Existing campaign validator and shared craft/combat mechanics reused. Gorith only; other fighters deferred to TFS5. Model deferred under source-reviewed policy. Final automated activation verification and merge/deployment pending; no manual regression requested.

### TFS4G closure
User confirmed checks passed following 6256cc3 (mandatory standalone source page and refreshed fingerprint). Monitor accepted under streamlined source-reviewed policy; no additional per-hull combat testing required. Merge/deployment and practical gameplay remain separate. Unregistered fighter types deferred to TFS5.

### TFS5A — 2258 Freedom Station user-approved complement
Supersedes earlier broad civilian purchasing exemption: restrict new purchases to Delta-V, Double-V, Gorith, Star Snake and Koist. Default fresh 2258 complement 24 Delta-V and six each of the four other types (48 total, eight flights); user explicitly authorises Delta-V on the 2258 refit despite historical external-rail rule. Preserve existing saved damage, losses and inventories; never replenish on import. Original 2243 base remains distinct. Source search identified Ships of the Fleet 1-2 (Drive 1SeDCsNem-gwq9yeE8AfGP0js7t5-n1hq) and 2-2 (1o-9I0AlyJj8oIJmJIzAKCxXKmsvAw5Hh) as candidate Star Snake/Koist sheets; exact pages and stats pending. Raider base profiles staged 9547f14. Do not activate incomplete fighters or install partial default complement. Implement shared eligibility and default provisioning once all five are operational; account for eight-flight capacity and preserve existing campaign saves. No manual regression requested.

### TFS5B — League fighter graphical source verification
Downloaded original Ships of the Fleet 1-2 PDF (SHA-256 c3bd6bed4dcf2c66ce7dee3acab6429b2d377cde78fa232585644c8e65bb56e2). Rendered and inspected PDF pages 265 (Star Snake, 8 structure boxes) and 276 (Koist, 11 structure boxes), both revision 2: 2E/SF, eight six-fighter flights, separate dropped-out/destroyed markers. Verified armour and printed stats. Staged profiles in 8952af9; Koist reuses exact existing beam, Star Snake uses local particle gun installation override for 1d3+5 and -2/hex; standalone weapon identity and runtime resolution audit outstanding. Raider weapon profiles and special equipment still require reconciliation. All four remain nonselectable until operational review. No manual regression requested; automatic CI may run. Freedom Station default and restriction not yet installed.

### TFS5C.6 — Default integration preparation
2258 hull already has eight six-fighter bays and eight shuttle spaces. Fresh fleet entry creation now copies the approved eight-flight default only when all five profiles are selectable. Existing saved entries are not modified. Non-Earth ammunition defaults are capped at each profile capacity; cross-faction eligible reserve profiles and Double-V navigator purchase metadata connected. Activation remains gated pending alternative Delta-V armament, fighter artwork/operational review and regression reconciliation. No manual regression requested.

### TFS5C.7 — Operational activation submission
463640e enables the four source-reviewed primary fighter profiles on the development branch, removing the fresh Freedom Station default gate. This is provisional pending consolidated CI and review; alternative Delta-V armament remains a separate configuration outstanding, not represented as a simultaneous weapon. Fighter-specific artwork, special equipment and legacy campaign compatibility are not certified by this commit. No manual regression or merge requested.

### TFS5C.8 — Primary fighter regression acceptance
User confirmed checks passed following 87bd937. Primary fighter activation and approved 2258 default complement regression accepted. Alternative Delta-V armament, fighter-specific artwork, special-equipment binding review and legacy campaign compatibility remain outstanding; do not treat regression success as certification of those items. No manual rerun requested.

### TFS5D.2A — User-directed rail classification
2243 four original bays external-standard (24 Delta-V); 2258 original bays external-standard and four _2 bays internal (24 each). Assignment of original versus additional bays is an implementation assumption. Shared installation validation, eligibility, purchase limits and bay allocation updated; external fighter spaces cannot substitute for ordinary shuttle spaces. Regression fixtures revised. Existing physical damage IDs retained. Rail-specific launch/service/damage rules, legacy incompatible saved complements, activation evidence fingerprints and consolidated acceptance remain to verify. Alternative Delta-V staged, not activated. No manual regression requested.

### TFS5D.2A — Classification regression acceptance
User confirmed checks passed following 008d52e. Accept classification, capacity and revised carrier fixtures; retain outstanding source verification of external rail servicing, launch/recovery and damage rules, and legacy incompatible campaign complements. FCS reconstruction remains deferred until these are reconciled. No manual regression requested.

### TFS5D.2B.4 — Structural rail criticals
Guided and automatic end-of-turn checks use the natural d20 once per damaged supporting block. A 16–20 destroys an attached external rail and its aboard fighters without an escape roll. The owner chooses between eligible installations, with automatic resolution preferring the fewest fighters. Both Freedom Station profiles treat each registered external bay as one six-fighter installation with a separate shuttle space. This follows the bay classification in 2A and assumes the printed rows do not establish additional independent rails. No fighter-to-box assignments are stored.
GitHub acceptance pending for tests/guided-criticals.test.mjs and the Consolidated merge gate. Verify combined individual losses, emergency initiative and campaign restoration, including legacy complements, before resuming FCS work.

### TFS5D.2B.5 — Integrated rail damage and escape verification submitted
Focused GitHub regression cases in tests/guided-criticals.test.mjs now exercise the live structural critical resolver and guided battle critical handler for both Freedom Station hull revisions: natural 15/16 boundary without modifiers, persistent destroyed-rail state, fighter capacity reduced to zero while the ordinary shuttle position remains, unaffected internal and adjacent bays, and the separate destruction of aboard fighters without an individual emergency escape roll. Existing tests continue to cover the per-box loss/escape allowance. Source: Rules Compendium PDF p.64, External Fighter Rail Criticals. No new rail-box identity or assignment system is introduced. GitHub CI is triggered by the push; user requested no local tests and no monitoring. These cases do not yet establish full battle-phase emergency launch/initiative or campaign legacy-save acceptance. Await GitHub results before certification; continue with TFS5D.2B.6 afterwards.

### TFS5D.2B.5 — Integrated rail damage and emergency escape verification submission
Added tests/tfs-external-rail-integration.test.mjs (d5b96c5) for natural 15/16 rail critical boundary, unmodified roll, destruction of aboard fighters only, preservation of adjacent internal and external bays and shuttle space, existing compulsory individual loss accounting and escape table, emergency versus normal external launch initiative, and JSON persistence of railDestroyed. No individual rail-box positions are introduced. GitHub-only regression and Consolidated merge gate pending; do not claim tests passed. This focused submission verifies rule components and their shared state contracts, not a complete interactive player escape-selection workflow. Existing implementation automatically chooses survivors for individual rail losses; player choice remains a separate review item. No local tests or monitoring requested.

### TFS5D.2B.6 — Campaign persistence and legacy complement compatibility
The portable condition validator and battle restoration now reconcile saved Freedom Station (2243/2258) craft against their pinned independent bay definitions. Legacy records lacking bay IDs receive deterministic compatible assignments based on actual surviving fighter and shuttle groups. Explicit assignments are retained; incompatible fighter types, overfilled bays and destroyed external rails are rejected rather than silently replacing, deleting or replenishing craft. Structural/hangar damage, railDestroyed effects, ammunition, pilot and fighter condition remain saved as-is; no individual rail-box occupancy is added. Regression coverage: tests/tfs-rail-campaign-compatibility.test.mjs. GitHub CI and Consolidated merge gate pending; no local tests or workflow monitoring requested.

### TFS5D.2B.7 — Final integrated acceptance and Consolidated merge gate
Acceptance candidate submitted on PR #460. Integration checks: external-rail critical (natural 15/16 threshold, no modifiers, whole-rail fighter destruction), independent mandatory hangar loss and escape allowance, preserved shuttle and adjacent bays, railDestroyed JSON persistence, legacy 2243/2258 saved complement reconciliation, no implicit replenishment. The focused external rail test's hull registry import was corrected in 3f4a36d. The existing pull_request-triggered Simulator regression workflow is the GitHub-only execution path; no local tests, no workflow polling, no merge. **Acceptance is NOT certified** until GitHub's required regression checks and Consolidated merge gate report success on the current head. If any check fails, resolve it before signing off TFS5D.2B or proceeding with FCS reconstruction.

### TFS7 — Freedom Station and jump gate integration acceptance

Existing fleet selection assigns the 2258 station to a participant, fixes its deployment at (11,103), and validates exactly one station. Battle initialisation installs the fixed gate and lunar hazard on the normal-space Tirrith board. The station and gate retain their existing equipment, damage and persistence systems.

Added tests/tfs-station-gate-integration.test.mjs for both participant assignments, fixed placement, gate activation and direction restrictions. Existing gate combat, persistence, fighter and ballistic tests remain applicable. The fixed gate permits normal-space entry to hyperspace. The fixed gate provides map departure to hyperspace. It has no destination board or return route in this scenario. Added integration coverage for opening and traversing the gate through the marked entry side. Additional starships are deferred. Acceptance awaits the GitHub gate on this revision.

### TFS8 — External fighter rails and Raider eligibility

Source: Raiders, Pirates & Privateers printed p. 28. Delta-V uses external rails; internal bays support Double-V, Gorith, Star Snake and Koist. The published historical composition is advisory. TFS missile stocks are basic, heavy and anti-fighter only.

Existing shared rules cover rail-specific launch/recovery timing, rail criticals, aboard fighter losses, emergency launch initiative and campaign restoration. The Freedom Station rail fixtures and tests from TFS5D remain in force. This change applies missile restrictions to transfer choices, declaration and completion, including restored orders. Added focused tests for rail eligibility and missile transfer boundaries. No changes to fighter combat or hull statistics.

Acceptance requires the scoped regression and Consolidated merge gate on this revision. Raider-origin external-standard and double-V installations retain their existing distinct compatibility rules.

### TFS9 — Drazi orbital satellites and supplier eligibility

The user excluded standalone Drazi mines. No mine profiles were inferred. The supplied Dudroma A/B, Dudroma-C and Shodroma sheets are registered as Drazi Freehold OSATs, with the source damage tracks, weapons, arcs and live and schematic artwork. Existing satellite deployment, pivot and command-control rules are reused. The Particle Hammer is registered as a standard particle weapon. TFS supplier restrictions remain in force.

Corrective closure uses the existing Drazi Freehold race identity, avoiding the duplicate Drazi entry that failed the earlier race-filtering test. The source profile, fingerprints and catalogue tests were updated together. See docs/tfs/drazi-satellite-source-review.md. The #474 missile-transfer changes and tests are included in this integration.

### TFS10 — Final integrated acceptance candidate

Reconciled the branch with main at 2dcaad1 and the TFS8 work from #474 at 9b4e93f. Preserved the newer Lupa source and activation evidence. The source review covers both TFS hulls, their registered weapon and SCS bindings, the Freedom Station, satellite deployment and the fixed gate. Existing mechanics remain authoritative.

Focused checks cover human EW, AI fire, side hit routing, the Monitor's signed power deficit, sensor critical loss and campaign restoration on real TFS hulls. Existing tests cover individual cannon recharge, fighter and shuttle inventories, rail damage, missile transfers, station/gate operation and legacy complement restoration. Added tests/tfs-final-integration.test.mjs and routed it through the existing CI planner. The focused local suites passed 55 tests, and the previously failing race-filtering test passed separately. The final integrated GitHub Consolidated merge gate is still required. Acceptance is not certified until it passes on the current head.

### TFS6B — Fighter orientation, scale and registration

Candidate corrections reuse the five existing GLBs. Apply a negative quarter-turn about X to map and preview, preserving the Double-V node assembly. Register the four missing showcase entries alongside the existing Gorith. Shared visual sizing remains 1.75 map and 3.5 preview units. Focused tests check both bindings, sizing, texture references and geometry identity. The source-axis interpretation requires visual acceptance in both viewers. No combat changes. TFS6B remains pending visual review and the Consolidated merge gate.

### TFS6B — Visual review and closure evidence

Reviewed a combined textured orthographic projection of Gorith, Delta-V, Double-V, Star Snake and Koist using the five committed GLBs and their embedded textures. See [the comparison](tfs6b-textured-review.svg). The candidate quarter-turn gives consistent longitudinal alignment. Double-V retains its two vertically offset instances, which overlap in the top view. Shared fighter sizing and showcase registration are covered by the focused tests. Regression and Consolidated merge gate passed at af2abd1ece3b8003322413e7afd98a6544dfafa3.

The comparison uses a CPU projection with sampled texture colours. The local Chromium executable was unavailable, so live game rendering, lighting, six-facing behaviour and preview interaction remain unverified visually. Confirm these in the deployed viewer before claiming in-game visual acceptance. TFS6C covers specialist craft models.

### TFS6C — Specialist craft model integration

Mako, Shallana and Troshanthi now use the neutral shuttle representation pending dedicated GLBs. It’Taka retains its fighter-flight token and sizing. No dedicated specialist meshes were found in the repository. No substitute textured assets were registered. The existing purchase and combat rules remain unchanged. Focused tests cover all four identifiers and existing Scion mapping. Dedicated asset sourcing and textured visual acceptance remain outstanding.

### TFS6D — Blockade Runner and System Monitor model readiness

The main-tree audit found no dedicated GLB, STL or OBJ for either hull. The three Tirrith terrain GLBs are environmental assets and cannot serve as hull models. Both hull definitions set modelDeferred. Their existing tactical tokens remain in use. Focused coverage in tests/tfs-hull-model-readiness.test.mjs checks the identity and absence of a borrowed model URL.

| Hull | Stable ID | Model status |
|---|---|---|
| Blockade Runner | tfs-blockade-runner-v1-2e-rpp | Dedicated GLB required |
| System Monitor | tfs-system-monitor-v2-2e-sf2 | Dedicated GLB required |

Use the model-only import procedure in docs/model-replacement-guide.md when source GLBs are available. Register each hull separately, preserve gameplay and SCS identities, check bow orientation and visual size, then verify the tactical and preview renderers and the Consolidated merge gate. No model activation or visual certification is claimed. TFS6D asset integration remains open pending the source files.

### Integrated TFS6B–D acceptance

The combined integration retains the five fighter rotations and showcase bindings, specialist craft fallbacks and deferred hull identities. The focused tests cover all three changes. The new tfs-models browser suite loads the actual textured GLBs in the tactical map and showcase, checks six facings and records screenshots for each fighter. Local Chromium acceptance passed for all five models, including embedded texture checks. The screenshots were reviewed in the live renderers. The Consolidated merge gate must pass on the integration PR before merging.

Dedicated Mako, Shallana, Troshanthi, Blockade Runner and System Monitor assets remain outstanding. Their existing fallbacks are intentional.
