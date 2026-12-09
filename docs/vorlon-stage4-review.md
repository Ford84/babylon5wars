# Vorlon Stage 4 source review and implementation status

Original Wars of the Ancients Heavy Destroyer and Strike Cruiser V1: 2E/WA and Assault Fighter V2: 2E/SF2 PDFs from the supplied Vorlons archive. Source digests and geometry evidence are in each bundle. Local Chromium checks used the existing bundled fonts, 15 font roles across all 555 text elements, no substitutions. Static fallback regenerated with actual font outlines.

Heavy Destroyer: exact 26-box capacitor/13 recharge, two Lightning Cannons, three Discharge Cannon power levels, four-shot budget. Printed single intercept rating -2 retained across levels, because the card gives no alternate ratings. Guided test used five cannon shots over 93 commands, real return fire, finished turn two. Source review importer dry-run and local apply succeeded. Registered Destroyer model may be reused via the Battle Destroyer variant relationship, not as a distinct original model.

Strike Cruiser: 40-box capacitor/10 recharge, four two-shot Lightning Guns, Discharge Pulsar two levels. Weapon cards and planner tested, not integrated guided battle. Petals rule named on original SCS but full primary text absent in supplied rules; a secondary transcription suggests open/close in Adjust Ship Systems, +1 defence, -2 primary armour, +50% recharge rounded down. Do not activate from secondary wording alone. No hangar printed. Keep staged until exact petal rule and damage/pulse/UI/AI lifecycle verified.

Assault Fighter: twelve independent 30-box tracks, 295 points each, two Light Discharge Guns, two hangar boxes, no catapult. Core super-heavy rules require individual attack/EW, special movement and dropout handling. Existing six-fighter flight system must not be used unmodified. Source-only, not in selectable catalogue. Combined attack and individual shot accounting need implementation and testing.

Tests: 40/40 scoped weapon, carrier and compatibility tests; local guided Heavy Destroyer test passed. Broader Vorlon run 156/158, two missing asset failures (source-only checkout omitted the Vorlon GLB assets). Run actual CI on full repo. No source statistics changed for existing hulls.
