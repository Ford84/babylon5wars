# Narn Batch 12 — source intake and LCV coordination

Reviewed original supplied archive PDFs (rendered page 1 and extracted text), 7 December 2026. This is source intake, not executable import approval. Do not duplicate shared LCV engine changes being developed in the parallel workstream. Keep D'Sharda pending until the merged shared implementation passes Narn-specific tests.

## Source inventory

| Archive member (under Narn (official)/) | Revision | SHA-256 |
| --- | --- | --- |
| Raiders-2/Narn Privateer L'karus Raider Cruiser.pdf | 1: 2E/RP2 | 4d70666872ca715320013d9aa59e2e213ffc1e20f1e53333456cd84ec9e6a1d3 |
| Raiders-2/Narn Privateer L'Shon class gunboats.pdf | 1: 2E/RP2 | ea7bc6117f4e5644472475152ab9a21e96fa54867890cfefc06005d59e66ef88 |
| Raiders-2/Narn Privateer T'Laca Light Carrier.pdf | 1: 2E/RP2 | 6f295baab3cd84e6fb7d248f4fa1e6a615c021c429de2400c3de204457faec73 |
| Variants-4/narn d'tarn light gunboats.pdf | 4: 2E/V4 | 7bd53ddaa2948b2ae02de0b2ce41749444f0d402201b27bee22c46a5568e9cc1 |

Raiders II sheets are Official under the project's source policy. D'Tarn is in scope; establish whether this V4 sheet is the published supplement or extended web edition before assigning final provenance classification.

## Ten distinct configurations on four sheets

| Configuration | First service | CP | Numbered weapons |
| --- | --- | --- | --- |
| Privateer L'karus, early | 2231–2243 | 430 | 4 Medium Plasma Cannons, 4 Light Particle Beams |
| Privateer L'karus, pulse | 2244 onward | 450 | 4 Medium Plasma Cannons, 4 Light Pulse Cannons |
| Privateer T'Laca, early | 2226–2243 | 280 | 2 Medium Plasma Cannons, 2 Light Particle Beams |
| Privateer T'Laca, pulse | 2244 onward | 300 | 2 Medium Plasma Cannons, 2 Light Pulse Cannons |
| Privateer L'Shon, early | 2223 | 120 | Medium Plasma Cannon, 2 Light Particle Beams |
| Privateer L'Shon, pulse | 2244 | 150 | Medium Pulse Cannon, 2 Light Pulse Cannons |
| D'Tarn Plasma | 2213 | 175 | Medium Plasma Cannon, 2 Light Plasma Cannons |
| D'Tarn Escort | 2236 | 200 | Twin Array, 2 Burst Beams |
| D'Tarn Pulse | 2241 | 225 | Medium Pulse Cannon, 2 Light Pulse Cannons |
| D'Tarn Attack (Rare) | 2246 | 225 | Medium Laser Cannon, 2 Twin Arrays |

Historical L'karus and T'Laca use printed two-cell light particle refit insets instead of four-cell pulse tracks. Do not count refit insets as additional installed systems. L'Shon has two copies of each configuration, not four distinct configurations. D'Tarn has four distinct variants, not four copies. Do not assume L'Shon early configuration retired in 2244 solely from first-service dates.

## Key printed data and integration requirements

- L'karus: capital, ramming 270, jump 32, initiative 0, extra power 0, engine 3/1 (12 printed free thrust), sensors 5 for 3 power, defence 14/16, turn/delay 1×, accel 3, pivot 3+3, roll 2+2, six fighters/two ordinary shuttles, 33% limited availability. Cargo A has ten boxes and transfer rate 2. Jump engine is an aft system in the printed hit chart. Keep separate from the SOTM L'karus.
- T'Laca: medium, ramming 50, no jump, initiative −4, engine 3/1 (4 free thrust), sensors 4 for 2 power, defence 12/15, turn/delay 1×, accel 3, pivot 3+3, roll 2+2. Separate forward primary hangar (one eight-box cargo shuttle) and aft pod hangar (12 medium fighters, launch rating 6). Verify independent hangar handling and pod-specific rules before activation; do not flatten the tracks. Only one shuttle, not a fighter flight from the primary hangar. Shared primary structure; forward C&C and hangar hits must resolve to physical forward systems.
- L'Shon: LCV, ramming 30, initiative +8, engine 2/1, defence 10/12, turn/delay 1/3, acceleration 2, pivot 1+1 and roll 1+1 as printed, atmospheric capable. Control strength 3, power 2; Drive rating 4. Single universal hit table: 1–11 structure, 12–13 medium plasma/pulse, 14–16 light particle/pulse, 17–18 drive, 19 reactor, 20 control. Preserve source costs and printed manoeuvre notation, and verify LCV agile behaviour against general rules; sheet does not print Agile Ship.
- D'Tarn: LCV, ramming 40, initiative +14, engine 2/1, defence 9/11, turn/delay 1/3, acceleration 2, pivot 2, roll 1, agile and atmospheric capable. Control strength 5, power 3; Drive rating 8. All variants use 1–10 structure, 11–12 forward weapon, 13–15 side weapon, 16–17 drive, 18–19 reactor, 20 control. Attack variant Rare. Separate per-variant armour/weapon boxes/arcs. Do not infer blanket rarity for all variants.

## Workstream boundary

Shared LCV rules (combined control/drive, EW, criticals, single chart, reactor, movement and other LCV restrictions) belong to the parallel engine workstream. No shared rule files modified in this source-intake commit. Once its implementation is available, import from actual source PDFs, preserving each physical damage track and vector arc, and run actual D'Sharda/L'Shon/D'Tarn combat and movement regressions before activation. L'karus and T'Laca can be imported separately from LCV work; T'Laca pod hangar and historical refit artwork need review. This intake does not constitute completed ship bundles, SVG conversion, activation, or deployment.
