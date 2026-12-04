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

## Covran / White Star preparation — 2 December 2026
- Covran Scout official SCS, Version 2: 2E/SF, PDF p1: engine 8, efficiency 3/1; original 2nd Edition Rules Compendium PDF p22, Engines / Power and Thrust: free thrust comes from the engine icon, additional thrust uses the printed efficiency. Corrected shared condition, command, budget and power UI to use each hull's own values. Tests: `new-ship-preparation.test.mjs`, plus existing power and Mograth regressions.
- Covran SCS p1: four separately numbered Guardian Arrays. Extended the existing Guardian mode lifecycle to each mount while retaining legacy single-array saves; no new mode timing interpretation. Test: independent switching through two turns, declaration eligibility and legacy Mograth tests.
- White Star Standard Model SCS, Version 3: 2E/SF, PDF p1: 275 ship squares and 32 flyer squares; staged source only. Rules reopened: Compendium PDF p83 (pulsar rapid fire max 3); Kitchen Sink PDF pp35–36, 52–53, 87, 98–99. See WHITE_STAR_PREPARATION.md. Pulse, sustained fire, molecular type, shields, jammer, adaptive armour and combat flyers remain unimplemented for this hull; none is silently enabled.

## Interactive fighter dice — 3 December 2026
Reopened *Babylon 5 Wars Rules Compendium*, Second Edition, supplied PDF pp53–54 (Flight Level Combat Resolution and linked-gun damage), p57 (Fighter Drop-Out). Flight attacks retain one grouped attack roll; linked-gun damage retains separate volleys. Eligible damaged fighters retain their existing d10 drop-out check after damage. This change exposes those existing rolls to their owner; it does not revise thresholds, volley grouping or drop-out timing. Ship primary-location rolls are requested only when penetration / a lost section requires them, using the existing hit charts and `vorchanHitToken` decision. Legacy automatic simulations retain preallocated primary dice for compatibility. Tests: `battle-dice.test.mjs` (simultaneous fighter fire, weapon damage, drop-out ownership, conditional primary location); `automated-api.test.mjs` (saved rolls, ownership, duplicate and stale rejection). Existing timing verification debt above remains applicable.

## Fighter recovery and carrier servicing

- Second Edition Rules Compendium PDF p. 58 and Kitchen Sink §6.11, p. 61: an eligible dropped-out fighter remains available for recovery when the rest of its flight lands normally. Its existing recovery schedule and damage carry forward. Destroyed craft and craft with dead pilots are ineligible.
- Kitchen Sink §10.1.5.3, p. 182: recombination transfers the flyable aircraft to the new flight. Aircraft still being repaired stay in their current hangar and keep their existing repair progress. The source does not specify the bookkeeping for a mixed flight, so the simulator retains the repairing aircraft in the original flight record.
- Kitchen Sink §8.11.6.4 and §10.1.5.2, and the original Razarik Torpedo Fighters v2 2E/SF SCS: regression coverage follows purchased torpedoes through launch, damage, partial flight recovery, a full turn aboard, reserve drawdown and relaunch. Tests: `fighter-hangar.test.mjs`, `fighter-repair.test.mjs` and `fighter-ballistic.test.mjs`.

## Assault designation and breaching-pod purchase limits — 4 December 2026
- Reopened official *Babylon 5 Wars Rules Compendium*, Second Edition (2000), printed p. 124 / PDF p. 125, Purchasing Breaching Pods and Marines, and Kitchen Sink §9.7.5, PDF p. 169. Double limits apply to vessels specifically designated as carrying troops, subject to available replacement slots and published exceptions; inherent Marines are a separate entitlement (including ordinary bases). The simulator now uses explicit `assaultShip: true` on the source-designated Secundus, independent of `marineComplement`, with one shared class-limit function (including both HCV aliases). No other registered Centauri hull receives the multiplier. Purchase validation still enforces slot availability and fixed fighter complements; additional Marines and crew strength never grant assault status. Special ship/scenario exceptions remain subject to separate source-backed implementation. No pod profile statistics changed. Tests: `boarding-rules.test.mjs`, `breaching-pod-lifecycle.test.mjs`, `boarding-eligibility.test.mjs` (server/public catalogue parity for all 12 current Centauri hulls).

## Verified Centauri breaching pod equipment — 4 December 2026
- Official Centauri Decurion Assault Cruiser SCS, Version 2: 2E/SF (2000), Ships of the Fleet, p. 1, SHA-256 `ccb96841df9ea585abb4b17b8656792f772efd5579e8a34c46f581e71ed58a25`: printed pod cost 40, thrust 9, armour 2, defence 9/8, offence 0, initiative +9, no weapons; both vector tracks visibly contain 16 boxes (1 + 5×3). Compendium PDF p. 31 specifies shuttle turn cost and delay 1/3 speed; PDF p. 122 identifies pods as specialised shuttles. Generic Centauri name retained; standalone Scion identification unverified. New verified profile in `breaching-pod-catalog.mjs`; old ID remains recognised without altering saved statistics. No unsupported races enabled. Tests: `breaching-pod-catalog.test.mjs`, `boarding-scs.test.mjs`, `breaching-pod-lifecycle.test.mjs`; updated `breaching-pod-browser-smoke.mjs` expects 32 boxes. Full browser battle remains outstanding.
