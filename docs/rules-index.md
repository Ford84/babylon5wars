# Rules research index
Use the original 2nd Edition Rules Compendium.pdf and official SCS PDFs in the project library. This is a navigation aid, not a substitute for reopening the source. Page references must be checked against the actual edition; do not invent them.
| Topic | Search terms in source | Implementation starting point |
|---|---|---|
| Turn sequence | Fire Determination, Fire Declaration, Fighter Drop-Out | shared/battle-phase-data.mjs |
| Movement | thrust, turn cost, turn delay, combat pivot | shared/battle-command-movement.mjs |
| EW | close combat EW, ELINT, lock-on, jinking, jammer | shared/elint.mjs, shared/close-combat-ew.mjs |
| Weapon attacks | fire control, interception, raking, piercing | shared/weapon-targeting.mjs, shared/weapon-resolution.mjs |
| Fighter attacks | Flight Level Combat, linked guns, defensive fire | shared/fighter-combat.mjs, shared/fighter-targeting.mjs |
| Fighter damage | Fighter Drop-Out, armour, plasma, matter | shared/centauri-combat-data.mjs |
| Special weapons | Ionic, Plasma Stream, Plasma Accelerator | shared/weapon-catalog.mjs |
| Ship damage | hit location, structure, critical hits | shared/vorchan-damage.mjs, shared/guided-combat.mjs |
## Interpretation register
- User clarified lock-on means at least one point of offensive EW assigned to the target. Check fighter-specific exceptions against the source.
- Fighter plasma-stream armour erosion is implemented as facing-specific; confirm the combination against source before treating as definitive.
- Fighter drop-out timing requires review: distinguish newly damaged fighters in a fire step from previously damaged survivors.
For every new rule change record publication, edition, printed/PDF page, short paraphrase, interpretation, relevant test and any user decision. Do not treat this index as a verified page-level rules audit.

For weapon development, read [Weapon rules reference](weapon-rules-reference.md) first: source-referenced categories, firing modes, special behaviours, implementation coverage and proposed regression cases. Reopen individual source entries before implementing exceptions.
