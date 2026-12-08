# EA Stage 9 — remaining Hyperion variants and specialist queue

8 December 2026. Offline importer base ce3245c4240bdc567b36d10a9d9f2305bbf6eb43; Stage 8 cumulative patch applied. Canonical batch import returned registered=2, ready=2, enabled=2, development=2. No additional runtime combat mechanics or models introduced in this stage.

| Hull | CP | Systems | Hull cells | Mounts | Shuttle cells | Ammunition cells | Result |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Hyperion Heavy Cruiser Alpha | 575 | 32 | 499 | 14 | 20 | 0 | Enabled |
| Hyperion Missile Cruiser Beta | 650 | 31 | 494 | 12 | 20 | 220 | Enabled |
| Hyperion Aegis Cruiser Lambda | 800 | 35 | 515 | 15 | 20 | 40 | Development |
| Hecate Bolt Cruiser Beta | 650 | 34 | 528 | 16 | 20 | 0 | Development |

Exact source files from earth_official.zip. All 2036 physical system cells, 80 shuttle cells and 260 ammunition cells independently matched to original source vector rectangles (no duplicated or unmapped damage cells). Two unrelated illustration rectangles excluded, one each from the Missile and Aegis sources. All 8 SVGs reproduced byte-for-byte with pinned converter. Original source PDFs are local review inputs only. The Alpha sheet has no rarity or end-of-service date; neither was invented. No explicit refit linkage supplied for Alpha; historical family accounting is a follow-up review. The Missile Cruiser is Uncommon with 7 Class-S racks of 20 missiles and 80-round reload rack, +4 extra power, 0 fighters; reload-rack hit and transfer checks passed.

## Aegis pod dependency

SCS Ships of the Fleet v2 2E/SF p1, Compendium Experimental EW System, Kitchen Sink sections 5.13 and 7.4.9. Two external 5-box, armour-0, power-2 pods, each rated 3 CCEW against one fighter flight. Cannot combine with any other EW produced by the ship, including other pods; no improvements or increased sensor ratings; +2 called-shot bonus; critical 16+ ceases function. Preserve separate pod allocations, phase lifecycle, power, destruction and critical state, anti-stacking checks in fighter targeting, and called-shot modifiers. Class-A anti-fighter ammunition is already supported. Formal importer development plan has one implementation item and zero source-correction items.

## Bolter dependency

Hecate Bolt Cruiser, Variants 3 v1 2E/V3 p1 and Kitchen Sink 8.2.22–8.2.22.3. Nine Bolter mounts across 3 types. Unique Ship restriction stored using existing uniqueVessel flag. Source does not print a 10% restriction for Beta; do not silently copy Alpha's limit. Review family interaction separately if required by published unit notes. Three Standard-mode Particle cards with fixed damage: Heavy 24, power 6, -1/3 hex, FC +3/+2/-1, no intercept, 3 turns; Medium 18, power 4, -1/2 hex, FC +3/+2/+1, intercept -1, 2 turns; Light 12, power 2, -1/hex, FC +2/+2/+3, intercept -1, 1 turn. No executable catalogue entry yet. Fixed damage is present for ballistic/fighter paths but direct ship-fire support needs explicit verification, including critical damage modifiers and fighter targeting. Formal importer plan has 3 implementation items and zero source-correction items.

Armed shuttle remains unresolved; general rules reread from Rules Compendium and Kitchen Sink 9.6.1 but EA-specific racial weapon and cost not established. Escort Carrier remains disabled. No new assumed statistics.

Targeted tests 45/45 (11 new Stage 9, 13 Stage 8, 9 Stage 7, 12 Stage 6). Thirteen additional activation fingerprints and 27 enabled EA hulls verified in offline repository. GitHub main independently has 14 enabled EA hulls; direct DNS lookup for github.com failed. No remote transfer or release; full regression and project-font browser rendering not tested. Consolidated merge gate required before merge.
