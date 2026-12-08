# Centauri Stage 8 source review and integration status

## Original sources

Both sheets are from the supplied centauri_official.zip, Ships of the Fleet, Version 2: 2E/SF, page 1 (612 × 792 PDF points). These are source review findings, not import receipts or active hull definitions.

| Field | Lias Supply Ship | Dargan Strike Cruiser |
|---|---:|---:|
| Class | Capital | Capital |
| Service year | 2053 | 2258 |
| Points | 375 | 750 |
| Ramming factor | 230 | 230 |
| Jump delay | 48 | 16 |
| Forward/aft defence | 14 | 15 |
| Side defence | 15 | 16 |
| Engine efficiency | 4/1 | 3/1 |
| Acceleration/deceleration | 4 | 3 |
| Pivot | 4+4 | 3+3 |
| Roll | 4+4 | 2+2 |
| Turn cost | speed | 2/3 speed |
| Turn delay | speed | 1/2 speed |
| Extra power | 0 | 0 |
| Initiative | 0 | 0 |
| Printed damage grid cells, including shuttle tracks | 592 | 499 |

Lias SHA-256: 8b35333c0a30145fd6e3feaeee54d555109400e3e31391d588a2b43af0c33ff0
Dargan SHA-256: e46e46496dbef3fbd5d96226257a3715954b4b64e049c02cb94fc47384a78cd1

Lias: four Twin Arrays, five unarmed cargo shuttles (ten boxes each, thrust 4, armour 0, defence 12/14), four cargo holds (28, 28, 40, 40 boxes; rating 4 each). Dedicated Centauri cargo shuttle profile exists in shared/cargo-rules.mjs; it still needs a verified Lias hull import and scenario acceptance.

Dargan: three Matter Cannons, two Battle Lasers, five Twin Arrays; 12 Rutarian Fighters, two shuttles (ten boxes each, thrust 4, armour 0, defence 8/10). ELINT, Chameleon Sensors, restricted deployment (10%). The independent candidate system-track assignment accounts for all 499 extracted cells. Lias assignment accounts for all 592. No unassigned cells or count discrepancies.


### Dargan v2 printed-stat and mount audit

The original one-page PDF extracted from the supplied `centauri_official.zip` was re-opened and rendered for a separate visual comparison on 8 December 2026. Its SHA-256 is `e46e46496dbef3fbd5d96226257a3715954b4b64e049c02cb94fc47384a78cd1`, matching both the source declaration and the prepared hull's source hash. The printed movement/defence values, all five hit charts, weapon cards, numbered mounts, per-mount armour and system-box counts were compared with the candidate JSON and schematic.

| Printed mounts | Weapon | SCS location | Armour | Boxes per mount | Candidate arc relative to bow |
|---|---|---|---:|---:|---|
| 1–3 | Matter Cannon | Forward, port, starboard | 3 | 7 | 1: 300–60°; 2: 240–0°; 3: 0–120° |
| 4–5 | Battle Laser | Port, starboard | 3 | 6 | 4: 240–0°; 5: 0–120° |
| 6–9 | Twin Array | Forward | 3 | 6 | 6–7: 180–60°; 8–9: 300–180° |
| 10 | Twin Array | Primary | 4 | 6 | 90–270° |

The source card values also match: Battle Laser (6 power, Raking/Piercing, 4d10+12, −1 per 4 hexes, FC +4/+3/−3, 1 per 3 turns); Matter Cannon (4 power, Standard, 2d10+2, −1 per 2 hexes, FC +3/+3/−2, 1 per 2 turns); Twin Array (2 power, Standard, 1d10+4, −2 per hex, FC +4/+5/+6, intercept −2, 2 per turn). The hit charts map to the printed forward, side, aft and primary ranges. The candidate has 479 ship boxes and 20 shuttle boxes, matching the 499 printed cells.

The prepared Dargan still has `sourceReviewed: false`, `readyForCombat: false`, `selectable: false` and `automaticCombatReady: false`. This comparison records the source-data audit; it does not create the evidence-bound registration receipt or clear the CSS mechanics gate. The PR's canonical development-import and SCS acceptance workflow must pass again for this revision before the source/asset preparation is considered complete.

## Interactive research boundary

The server-only cssInteractiveResearch marker enables restricted authenticated commands on a provisioned one-ship-per-side, normal-space, automatic-dice research battle. It does not enable ordinary CSS fleet creation. Supports ordinary ship fire and the existing dual damage adjudication path. Own trial state is projected separately from opponent presentation. The HTTP command route checks actor, revision and allowed action, uses the secure research persistence path, and returns no private events. Defensive attack IDs are opaque. An unmarked research save remains read-only.

Observable weapon counts/modes are compared with apparent installed weapons, and acceleration is checked against a deliberately generous apparent maximum based on undamaged capacity. This is not yet an exact apparent movement budget. Voluntary initiative reduction is a general initiative option, not a CSS indicator.

The full-turn engine and authenticated command-boundary tests use a synthetic Centurion/Vorchan fixture, not an imported Dargan. Production operations, fighters, interactive dice, specialist fire and advanced defensive effects are not enabled in this research mode. Full ordinary battle-view integration, fake weapon-signature selection, specialist adjudication and real Dargan/Lias acceptance remain activation blockers. No CSS ship activation or production deployment.

Verification: focused Simulator regression passed at 34adb583acf79a9d45d96297c9b6b8e5f2f49991 (run 47944182950); Worker route parity passed (47944182863). The earlier two-client browser acceptance (47943359650) passed the read-only inspection and private fleet workflow, not the new interactive command UI. Full-game diagnostics retain the previously identified baseline failures and must be reviewed independently.
