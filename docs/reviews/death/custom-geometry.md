# Death custom geometry review

Death remains a disabled conversion draft. The Lurker’s Guide to Freedom Station, printed pages 65–66, identifies it as a modified Battlewagon. Source PDF SHA-256 `f7c950ed75a5e318131b2b98bf9ba569259e9b73a7ee0e549b09e0f0aa047f4d`.

The source lists eight fore, three port, three starboard and six aft weapon spaces. The draft maps one physical mount to each listed space. The resulting groups contain one medium blast cannon, two medium pulse cannons, five light blast cannons, ten particle beams and two Mk I interceptors.

The source lists three light shuttles and 18 Delta-V2 fighters. Its local Craft (12) heading conflicts with the enumeration and fleet entry. The draft uses the enumerated complement and 21 proposed spaces. Elite crew uses the existing shared mechanic. The 2258 date is the scenario assumption. The 540-point parent hull proxy and 270-point Elite surcharge remain provisional, with fighters priced separately.

The RPG does not provide B5 Wars damage rectangles, numeric arc boundaries, armour by system, hit-chart probabilities or critical charts. These are proposed conversion values. The 540 hull cells comprise 455 nonweapon and 85 weapon cells. The separate shuttle tracks contain 30 cells. The schematic and live SVG are provisional, generated from the draft coordinates.

The shared initializer permits custom-conversion tracks only while the ship remains disabled and each system has a provenance digest. Import validation checks system, routing, diagram and mount digests. Unverified critical charts remain deferred. The activation gate rejects promotion of custom-conversion drafts.

Run the focused tests with `node --test tests/death-7f.test.mjs tests/death-7g.test.mjs tests/death-7h.test.mjs tests/death-custom-runtime.test.mjs tests/custom-geometry-review.test.mjs`. Run `node scripts/review-death-7h.mjs` for the deterministic chart audit. The consolidated merge gate remains required.
