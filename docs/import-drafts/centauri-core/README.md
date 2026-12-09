# Centauri Ships of the Fleet — three remaining core source drafts

Original SCS PDFs, separate path-based and mapped editable SVGs, transcribed ship.json records and colour-coded PDF damage review overlays. The three bundles are disabled drafts; no source-review receipt has been issued, no GitHub registration or activation has occurred. All source bytes match their original archive members. Local geometry/record consistency checks passed.

Dargan: 750 CP; Chameleon Sensor Suite is already implemented at rules/helper and private-preview level. The normal multiplayer path remains explicitly gated in shared/fleet-setup.mjs and shared/automated-battle.mjs at main 389561d9c400d18ac042de9b4aaf2c840add1baf. tests/chameleon-sensors.test.mjs asserts the activation gate. Reuse existing modules, do not duplicate CSS.

Kraken (5000 CP) and Marcanos (1200 CP): use existing base and multiple-sensor rules; validate exact arcs, section armour and weapon/bay restrictions against the source before registration. No new 3D models included.

Next: use current repository checkout and normal `npm run import:ship -- ./bundles/<id>` read-only review, resolve capability/schema findings, verify actual source-font browser rendering and complete source review. Then use normal reviewed import and consolidated merge gate. Direct GitHub checkout from the preparation environment was unavailable (DNS resolution failed). No source-review receipt fabricated.
