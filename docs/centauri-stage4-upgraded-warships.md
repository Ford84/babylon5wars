# Centauri Stage 4 — upgraded warship source preparation

Stage 4 prepared independently from main 0d3189df05bfef613efc600373d8700dd7e6a909; no dependence on open Stage 1–3 drafts. Three originals from centauri_official.zip, Showdowns-5 Version 1: 2E/S5 p1. Complete candidate source partitions and artwork drafts in local centauri-stage4-source-preparation.zip, SHA-256 6a770e7e6518c966d8c93591d572de5614b118ab2e29ef5370934efc84de6305. Source PDFs remain outside Git.

| Hull | Year | CP | Hull cells | Shuttle cells | Mounts | SHA-256 |
|---|---:|---:|---:|---:|---:|---|
| Centaurum | 2209 | 1000 | 644 | 40 | 17 | 9c9c548e623910972d0f67e03016c118a3f6ed69f3dd6d459fe51f3d351f3b16 |
| Optine | 2206 | 775 | 475 | 20 | 11 | 2515fdc70a5eb025c8267ea0d18be15e71e44e1e6ad58a064718c25d700dc419 |
| Talvan | 2202 | 640 | 465 | 20 | 8 | af21659b6840007c25731af11310ffb1c85b63fc47322a3745a532672fa762f7 |

1,664 unique source damage cells across three sheets (1,584 hull + 80 shuttle); 36,29,25 physical systems respectively. All mapped to disjoint candidate system/shuttle groups with 36 numbered weapon sectors and raw source path sequence/endpoints. All use existing battle laser, matter cannon, twin array and/or heavy plasma cannon; sensor 8, jump delay 20, no extra power. Original common variant parents retained; Centaurum 33% cap grouped with regular parent. Centaurum 12 fighters/4 shuttles; Optine and Talvan 0 fighters/2 shuttles. Three sources unembedded City-Medium, Badloc ICG, Engravers Gothic BT, OmniBlack and OCR-A; actual font restoration pending.

## Rule inventory — Kitchen Sink §§10.14–10.14.5, pp200–201 (PDF page numbers match printed)

All three: vulnerable to criticals (+1 on critical roll); existing ship-traits.mjs, critical-modifiers.mjs and ship-enhancement-rules.mjs already handle this. Centaurum also has ablated armour; existing ablated-armour.mjs performs the once-per-system scenario-start D6, reduction on 1, all physical systems including structure. Do not create duplicate implementations.

Missing rules, staged only:
- Centaurum: communications problems and sensor fluctuations. Start of each turn: temporary C&C and primary sensor critical checks with +1 and marked-box modifier, cumulative with vulnerability. Temporary effects expire at turn end even if normal critical result is permanent. Must not permanently mark/destroy a track or add repairable permanent critical entries. Primary command and sensors only; no reactor power fluctuation or sluggish trait printed.
- Optine: weapon misfirings. D10 each offensive firing; roll 1 forces miss, but consumes ordinary firing/charge and retains the follow-up attempt for sustained fire. No defensive-fire misfire. Review independent Twin Array shot semantics; preserve simultaneous combat, manual dice ownership and replay/idempotence. Pre-existing damage: once at scenario start, D6 per physical system including structure except C&C, sensors, engine, reactor and hangar; standard-mode armour deduction, minimum one damage on a six. No ordinary critical roll merely from initial damage unless Unreliable Systems applies; clarify cumulative handling (Optine has misfirings plus vulnerability), use existing standard damage/overkill routing, and persist setup rolls once. Do not treat ablation as damage or apply these effects to other variants.
- Talvan: engine fluctuations, same temporary start-of-turn critical rule on primary engine only. Preserve permanent critical effects and temporary layer independently.
- No listed upgraded hull has power fluctuations or sluggish. No speculative blanket penalty.

## Resolved printed discrepancies (Phase 9E)
Optine: preserve printed entry 2 as source evidence; executable and reconstructed table use 3, matching printed 1 x Speed and canonical WCR parent. Talvan: preserve printed overlap 10; use WCR parent 1–10 structure and 11–12 sensors for executable chart and reconstructed artwork. These are documented editorial corrections, not an official erratum. Talvan hangar: original source actually prints the numeral 1 beneath the two cells (x 379.998, y 559 PDF points), confirmed at 8x. Keep it unchanged. See centauri-phase9e.md and local review manifest.

## Implementation sequence
1. Add source-reviewed trait IDs through shared traits, schema and capability gate only when each executable behaviour is implemented. Use existing permanent critical modifier and ablated armour.
2. Implement reusable temporary critical overlay and once-per-turn start checkpoint; apply before power/EW/initiative, support manual dice, persistence, replay and passive opponent. Keep temporary effects separate and merge only for current effective condition.
3. Implement offensive misfire in shared weapon declaration/resolution path, including shot history/recharge, two-shot and sustained weapons, owner dice and simultaneous resolution.
4. Implement scenario-start pre-existing damage via existing standard damage path, exemptions, min-one-on-six, damage persistence and applicable critical modifiers; no repeated setup rolls.
5. Focused tests: ordinary ships unaffected; each source has only its printed traits; modifiers stack; temporary effects expire without altering permanent state; misfire consumes fire but does no damage, sustained follow-up survives; pre-existing damage exact exclusions/armour/roll-six floor, replay, critical policy and saved state. Then reconstruct actual-font SVGs, confirm chart/launch contradictions, obtain independent source review, canonical importer, consolidated gate and registration. Models optional.

This commit only stages source metadata, proof of reuse of existing traits and preparation tests. No runtime change, no activated hull or claimed final artwork acceptance.
