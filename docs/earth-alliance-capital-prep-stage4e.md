# EA Phase 4D verification and next capital-hull source preparation

## Exact-head regression (7 December 2026)
Candidate 1a89d04c52ab0d4398d80c11224bc19136793125, push workflow run 47912777841, job 146954440557: 68 tests passed, zero failed; dependency installation/frontend build and activation/asset invariants succeeded. The run included earth-array-weapons, missile/ballistic, guided combat, stage 3, Atlas, multi-sensor, weapon/fighter catalogue and fighter missile tests. This is the targeted regression, not the Consolidated merge gate (no corresponding PR run returned). PR #134 remains draft and was reported nonmergeable. Main has separately merged Lamprey/armed T'Rakh PR #158; reconcile its changes rather than duplicating equipment. No EA production release or capital-hull activation.

## Next wave: original SCS pre-transcription
Original project earth_official.zip, Ships of the Fleet directory, page 1 of each named PDF. Reopened vector text and rendered SCS independently for datacards, physical numbered mounts, sensor/engine labels and charts. This is a preliminary source inventory, not a full source review receipt or canonical ship bundle. Do not commit original PDFs.

| Field | Nova Beta | Omega Alpha | Orestes Epsilon |
|---|---|---|---|
| File | earth nova.pdf | earth omega.pdf | earth orestes.pdf |
| Revision | 3: 2E/SF | 3: 2E/SF | 2: 2E/SF |
| SHA-256 | d215f237e0a582829694b2155359d6af87e51d6579cd16ad3f1fd052f51cbdf4 | 518ec9a6f62b6faf1e2cc7fcb49733396be39dfee913fbc0bae21894dabfe6d6 | 80cb2352ff8f3ed43878e88b1b70bd24ae4fc53551727c84e51b8155f8e41601 |
| Class | Capital | Capital | Capital |
| Service | 2242 | 2250 | 2249 |
| CP | 1350 | 925 | 650 |
| Ramming | 360 | 380 | 280 |
| Jump delay | 24 | 20 | N/A (no jump engine) |
| Forward/aft defence | 16 (13) | 16 (12) | 16 (13) |
| Port/starboard defence | 17 (14) | 18 (14) | 16 (13) |
| Engine efficiency | 3/1 | 3/1 | 4/1 |
| Free thrust | 6 | 8 | 5 |
| Sensors | 8 | 8 | 6 |
| Extra power | 0 | 0 | 0 |
| Initiative | +0 | +0 | -2 |
| Turn cost / delay | 1× / 4/3× speed | 1× / 1× speed | 1× / 1× speed |
| Accel/decel | 3 | 3 | 5 |
| Pivot / roll | 3+3 / 2+2 | 3+3 / 2+2 | 4+4 / 3+3 |
| Fighters / shuttles | 24 / 2 | 24 / 2 | 12 / 2 |
| Printed deployment note | Limited Deployment (33%) | none | none |

All three have two standard shuttles (thrust 3, armour 1, defence 8/10). Parenthesised defence retained literally for later schema mapping. Nova: enforce existing no-Thunderbolt family restriction (Atlas Stage 4AB).

### Mount inventory
- Nova: 18 Laser/Pulse Arrays (1–4 forward, 5–9 port, 10–14 starboard, 15–18 aft); four Mk-I interceptors (19–20 forward, 21–22 aft). Do not split each array into two physical weapons; source gives 5 power per mount. Turn delay chart rounds upward. 
- Omega: four Heavy Laser Cannons (1–2 forward, 3–4 aft), two Heavy Pulse Cannons (5–6 forward), twelve Standard Particle Beams (7–12 port, 13–18 starboard), six Mk-II interceptors (19–20 forward, 21 port, 22 starboard, 23–24 aft).
- Orestes: Heavy Lasers 1–2 forward, Railguns 3–4 forward, Medium Pulse Cannons 5–6 port and 7–8 starboard, Medium Lasers 9–10 aft, Standard Particle Beams 11–12 primary, Mk-I interceptors 13 forward and 14 aft. No jump engine; preserve the primary weapon entries rather than moving them to side hit charts.

All listed weapon IDs have source cards and promotion entries in the candidate catalogue; this is not a guarantee of full hull readiness. Match exact physical firing arcs, armour, damage cells, power and hit charts during canonical transcription. Do not derive mount section from firing direction alone. Use existing importer and SVG converter, source review and focused acceptance for each hull.

## Class-LH source check
Reopened Apollo Alpha SCS (2: 2E/SF2, SHA-256 e0ed29fc11ef11f9ef94d3a9d472ac397cb6670cfb7e69a2128ab57017573fb4), Compendium printed pp103–104 and Kitchen Sink §8.11.3. Apollo prints 20 missiles, +10 range, +4/+4/+4 and 1/turn, with no explicit magazine threshold. Compendium specifies natural 20 generally, 19–20 for Class-R/A, and Class-B immunity; Kitchen Sink describes Class-LL, not LH. Neither establishes a Class-LH-specific exception. Do not treat LL as LH or infer rapid-fire linkage solely from rate; leave LH gated pending authoritative clarification or explicitly approved default-rule interpretation. Apollo import remains blocked.

## Proposed next stage (4E: canonical hull integration)
1. Reconcile draft with main, including separate breaching pod changes; complete pending Hyperion Theta and Oracle Gamma canonical imports using exact previously prepared source bundles, not duplicated hull IDs.
2. Transcribe Nova Beta, Omega Alpha and Orestes Epsilon into full canonical bundles. Source-review original damage boxes/arcs/hit tables and both SVGs; run importer read-only, then apply only eligible reviewed hulls. No 3D model required.
3. Test Nova shared LPA mounts/cooldown and fighter restriction; Omega sustained heavy lasers, pulse resolution, Mk-II defensive/offensive switching and 24-fighter hangar; Orestes no jump, initiative, matter damage and primary beam hit routing. Check fleet CP, deployment, source/activation and asset invariants.
4. Subsequent wave: Omega Gamma command variant (heavy LPA), Sagittarius/Aegis and other missile ships, Poseidon and Orion variants (carrier and base-specific requirements). Do not activate Apollo until LH resolved. Prior Badger aft missile/guidance and called-shot exclusions, Poseidon command bonus/independent bays and carrier/boarding integration remain open.
5. Require exact candidate Consolidated merge gate before merging; no production deploy in this preparation stage.

Stage number 4E is proposed for continuity after 4D. No new playable data or game code has been added by this source inventory.
