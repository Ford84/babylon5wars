# Project status — 2 December 2026
Last verified application release: e855c484623d628235347e87cbe3096add3b2321.
GitHub import run 46955920035: 402/402 tests, build successful, five editable SVGs pushed. Cloudflare build 12cd3635-e677-4902-a78d-15a44973b7a6 succeeded. These are historical verified results, not a guarantee about later HEAD.
## Implemented
- Modular battle controller and UI, shared weapon/fighter catalogues, hull validation, asset registry and loaders.
- Vorchan, Vorchar, Mograth, Mogratti and Primus catalogue entries; Sentri, Razik and Rutarian fighter purchases and combat paths.
- Fighter declarations, ship/fighter targeting, defensive allocation, guided attack acknowledgement and damage paths. Full interactive dice system is not complete.
- Textured fighter and Primus models; five editable SCS assets and static fallback renderer.
- Locked dependency installation, asset audit, regression tests and production build gate.
## Outstanding / verification debt
- Centurion Attack Cruiser imported and enabled for user manual testing in release 0.8.1: 725 points, nine weapon mounts, 26 systems, 485 damage squares, editable/static SCS and textured model. Runtime selection and automatic combat are enabled; visual/gameplay acceptance remains pending user testing. Source bundle stays disabled for importer safety; runtime entry lives in shared/imported-ships.mjs.
- Browser-test actual editable SCS activation (fallback can mask failures), font fidelity, model orientation/scale, damage alignment and complete fighter gameplay.
- Review fighter drop-out timing and other source-dependent edge cases before changing rules.
- Reproduce SCS importer output from original PDFs; successful archive import does not prove the checked-in converter reproduces it. Verify font embedding rights.
- Stage 12 implemented (921b18f): login version/build/date from release.json and Vite build metadata; CI and browser verification pending. Increment release.json for intentional releases; build commit/date are automatic. Stage 13 initial neutral hull registry and Vorchar compatibility exports committed (f5faaf3); tests/deployment pending. Further universal mechanics extraction remains incremental; stage 14: bundle importer and shared imported registry implemented (41558b2); end-to-end execution and deployment pending; stage 15: six reusable deterministic scenarios implemented (f3d20c7); execution pending; carrier/ELINT and browser coverage outstanding; stage 16: universal interactive dice (Work mode).
## Efficiency baseline
At refactoring milestone: controller 55,135 -> 14,910 characters; BattleActions 30,879 -> 4,539; main 15,448 -> 7,626. Combined 101,462 -> 27,075 (73.3% reduction in entry-point size, not total code). Compare matched future tasks by file reads, bytes, tool calls, elapsed time and regressions. No Work quota telemetry available.

## Stage 17 weapon research
Weapon categories (10), general modes (7), initial special-behaviour register and current catalogue mapping documented in docs/weapon-rules-reference.md (d6f9a07). Source references are one-based PDF pages. No mechanics changed. Named weapon exceptions and supplements are not exhaustively audited. Stages 18–22 remain implementation work. User reports existing game works correctly after stages 12–15; exact visual test coverage not independently observed.

## Stage 18 — initial weapon-type registry
shared/weapon-types.mjs recognises ten categories, rejects unknown types and refuses executable armour defaults for unsupported categories. weapon-catalog.mjs now derives existing armourMode metadata from the registry without changing card shape or statistics. Legacy fighter cards are mapped explicitly. Overkill and interception metadata are descriptive until their consumers are migrated; ionic support remains partial. tests/weapon-types.test.mjs adds four compatibility/validation tests. CI and deployment verification pending. No unsupported mechanics enabled; further rule implementation requires reopening the original Compendium.

Stage 18 follow-up: ship damage derives legacy matter flag from type overkill policy; ship interception resolution, defensive command and UI eligibility use type metadata. Existing fighter-specific flags and interception ratings remain unchanged. Five type tests added in total. Unsupported categories remain disabled at catalogue construction. Legacy matter flag still couples armour bypass and overkill in downstream APIs; decouple if future types require different combinations. CI run not yet available; deployment and browser verification pending.

## Stage 19 — firing mode registry
shared/weapon-modes.mjs registers seven modes; Standard, Raking (including parameterised legacy labels) and Piercing are executable for ships. Linked remains partial in existing fighter engine. Sustained, Flash and Pulse are unsupported. Catalogue validates ship mode declarations; targeting reads hit modifier, excluded targets and minimum OEW; damage reads small-hull dice loss and raking size; guided combat reads resolution category. Existing weapon-specific raking overrides and downstream section/volley adjudication retained. Five tests added. No new mode algorithms or weapon statistics introduced. CI/deployment and browser verification pending. Source basis is Stage 17 research register and existing code, not a fresh Compendium audit.

## Stage 20 — special weapon behaviours
shared/weapon-behaviours.mjs registers 17 behaviours and composes three existing flags (variable charge, armour erosion, guardian interception). Catalogue assignments replace specialRules; legacy raking overrides retained. Weapon resolution uses variable-charge flag and firing-option shot count for initial history; guardian geometry and interception eligibility use guardian flag. Other Guardian mode switching, UI, command validation and fighter exclusive-energy-fire remain legacy paths; unsupported registry entries reject composition. Four tests added. No new rule algorithms or source corrections; Stage 17 register and current code are the compatibility basis. CI/deployment pending.

## Stage 21
Weapon JSON validator, dry-run/apply CLI, isolated staged catalogue, four tests and docs/weapon-import-guide.md added. Fixed-charge single-shot ship records only; no special behaviour or fighter imports, no automated promotion. No official weapon imported. CI and end-to-end CLI verification pending.

## Stage 22 verification
Commit 9223a30: GitHub run 46966160320, job 143767560441, 433/433 tests passed, zero failed/skipped; asset audit 13 checked, zero errors, one legacy Vorchan path warning; Vite build 2.15s. Cloudflare build d9019b0b-e274-4965-948c-e3daccc70a64 succeeded 2026-12-02 20:43:51 UTC. Added isolated CLI integration test in d91775d (expected 434 tests; execution pending). Remaining limitations: staged promotion manual, fighter imports and special behaviour imports blocked, legacy Guardian UI/commands and fighter energy restrictions, downstream matter flag coupling, unsupported types/modes, browser gameplay not independently verified. Passing tests demonstrate covered compatibility, not full rulebook fidelity. No production data changed.

Stage 22 follow-up: GitHub run 46966657197, job 143769390758, commit 1e654df: CLI integration test passed (test 393); 434/434 tests passed, zero failures/skips, build 2.21s. Isolated synthetic weapon dry run, apply, catalogue reload, duplicate rejection and unapproved ship installation rejection verified. Manual promotion and live firing of a newly imported official weapon remain untested.

## Race selection and White Star / Covran preparation
- Race-first lists added to fleet setup and the model viewer: Centauri and Minbari. Model browsing remains independent of the battle's shared STL setting.
- White Star Standard Model v3 prepared with 23 systems, 275 ship damage boxes, five weapon mounts, two EM shields and separate combat-flyer source data. Its textured model is in the Minbari viewer; unsupported combat remains staged. See WHITE_STAR_PREPARATION.md.
- Covran Scout v2 imported from the completed native package with all 399 damage rectangles matched to its source PDF. Hit-chart IDs, jump-engine kind, model orientation/scale, hull-specific engine power and per-mount Guardian modes corrected. Import bundle remains disabled; activation is a separate reviewed change. See COVRAN_IMPORT.md.
- Local checks: 445/445 tests passed; asset audit 20 assets, zero errors and one existing optional Vorchan-model warning; production build passed. New targeted assertions subsequently passed 6/6. These checks do not verify browser rendering. The cloud browser could not connect to the local preview server; WebGL, actual editable-SCS activation and visual acceptance remain pending.

Runtime follow-up for 0.8.2: Covran enabled separately for manual testing after source/command review. The source bundle remains disabled; White Star remains preview-only. A fleet-selection test checks Covran purchases at 730 points and rejects White Star battle selection.

Final local activation checks: 446/446 tests passed, zero failures/skips; asset audit 20 assets, zero errors and the existing optional Vorchan-model warning; production build passed. Commit/deployment results are reported in the release conversation; browser acceptance remains pending.

## Interactive dice — 3 December 2026, release 0.9.4
- Shared dice port and request runner added. Fighter flight / Combat Flyer attack, weapon damage, location and drop-out rolls now wait for their owner. Primary location dice wait until required by the actual ship damage location.
- Existing initiative, guided ship combat and critical Roll buttons use the same authoritative injected dice port. Previously silent tie-breaks, jump-engine / reactor checks, hyperspace currents and carrier escape use saved requests. Automatic simulation mode retains its noninteractive path.
- Live API enables interactive dice for new and existing guided battles. Requests and results persist in the battle snapshot; the checkpoint remains server-private. Opposing commands, duplicate rolls and stale revisions cannot reroll or apply partial damage. Passive opponent rolls continue automatically.
- Browser component check verified owner-only Roll, animated two-die damage result and Continue. Authenticated SQLite API test verifies reload persistence and wrong-owner / stale-revision rejection. Complete multiplayer browser combat remains user acceptance work.
- Verification results and published commit are reported in the release conversation.

## House Churio release verification, 4 December 2026

- Production application 0.9.7 identified itself as build `f18fd2a`. The production health endpoint returned 22 phases. The matching handover source passed 841 local tests, and the built frontend asset names matched those served by the Worker.
- Candidate 0.9.8 retains dropped-out aircraft that are awaiting recovery when their remaining flight lands and retains repairing aircraft in the hangar when flyable aircraft recombine. Deployment watches release metadata and build configuration and uses the locked installation.
- Local browser checks covered the 4,392 CP Churio preset, saved solo deployment, live Churio vector SCS at 390 and 1,280 pixels, enhanced statistics, the Vorchar label, individual pod and shuttle tracks, and textured Maximus, Larisi and White Star previews. Razarik lifecycle coverage uses the actual flight purchase, hangar and ballistic modules.
- Release gaps include restricted advanced-mode shots at attached pods, post-victory Marine missions, scenario objective authoring, and full multiplayer Churio battle acceptance. Scion SCS, standard Centauri armed-shuttle weapon and prices, and remaining unpriced custom refits lack authoritative source confirmation. Preserve provisional values.

### 0.9.8 release scope and battle acceptance

The release covers fleet setup and standard battle play, including available fighter and shuttle operations, ballistic ammunition, grappling, boarding, in-battle capture and recapture, and crew and officer effects. Focused regressions cover uncommon outcomes that affect ownership, resource conservation or battle progression.

Scenario objective authoring, rescue and satellite objectives, and Marine actions after space victory are deferred until a playable scenario requires them. Optional fighter recovery and repairs remain governed by their battle settings. Existing restrictions on piercing and sustained fire against small craft apply. Centauri equipment profiles with unverified sources and the House Churio fleet price remain provisional.

The full House Churio preset now has deterministic command-level acceptance coverage in both multiplayer and solo-test modes, from validated deployment through a recorded winner on turn three. Both runs exercise manual dice ownership, hidden orders, JSON state round trips, the refitted flagship's fire, a Sentri attack and the 6+6+1 launch sequence. The opponent withdraws across the board edge. Separate focused regressions exercise the purchased Razarik and boarding equipment paths and combat outcomes.

## Boarding equipment verification — 4 December 2026
- Stage 1 merged via PR #44: explicit assault designation and all twelve Centauri class limits; inherent Marine reserves remain independent. Stages 2–4 candidate adds a faction-indexed pod catalogue and source-verified Centauri profile from the Decurion SCS (40 CP, thrust 9, 16 boxes, armour 2, defence 9/8, initiative +9, offence 0). Legacy test pods retain their saved stats. The fleet builder and SCS no longer label verified purchases provisional; refit and elite armed-shuttle pricing remain provisional. Updated equipment, damage and browser smoke assertions; full end-to-end browser boarding acceptance and additional racial profiles remain future work. CI and deployment results must be verified independently.

## Stage 5 — Churio boarding browser acceptance candidate
PR #45 merged verified equipment stages 2–4. New local two-client Playwright acceptance script purchases two pods and one additional Marine on Varla Prido within the full Churio preset, uses actual boarding and manual dice controls, and asserts sabotage, SCS damage, retreat, loss of a contingent, recovery, reloading, relaunch and battle completion. Routine non-boarding actions use the authenticated Worker API with legal defaults; SQLite is read-only and the test-only preview preload controls selected dice entropy. No production data or dice behaviour changed. CI execution and dedicated 3D pod model integration must be separately verified; capture remains a separate subsystem test.

## Boarding acceptance and model integration — 4 December 2026
PR #47 merged after all three CI workflows passed at `109d4d57d880295c04e07f827472a0cd829844a8`, including the complete two-client browser battle (workflow 47334286883). PR #46 merged the dedicated breaching pod model and shared-hex offsets; `tests/map-camera.test.mjs` checks separation without changing authoritative coordinates. Combined main `eba381d01131badd7ccf3b0ed2bfff0fe33a8fd3`. Follow-up browser test checks two actual decoded pod models at full size and saves a 3D screenshot. The 3D follow-up and production deployment require independent confirmation. Capture remains tested at subsystem level; the House Churio refit prices are still provisional.
