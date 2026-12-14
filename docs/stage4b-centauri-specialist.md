# Stage 4B — Centauri specialist warfare integration

Baseline main 35b9146, merged #378 (Stage 4A), #337 (mine warfare foundation), #311 (Soladon safeguards) and subsequent DEW ship-target combat. No duplicate implementations.

## Sources reopened
Kitchen Sink printed pp173–176 / §§9.9.3–9.9.8: category surcharge, independent proximity/captor/DEW triggers, ordinary mine detection and attack, first eligible end-of-movement target for DEW, non-degrading captor interception. Kitchen Sink pp116–117 §8.7.1: structure-only matter damage, excess lost, stationary base/enormous/total derelict restriction and non-degrading interception. Original Centauri archive reopened: Seltat SHA 02cdcce3, Leevan df6fedc0, Tavor 12333070, Soladon d568a9bc (same full fingerprints as prior source manifests). The Tavor original weapon card specifies launching ship at speed zero but supplies no shaded mass-driver arc. Soladon prints Uncommon/Rare, not the governing condition. No invented arc or rarity.

## Mixed research battle
Explicit server-only mixedCombatResearch flag requires the three existing explosive/activation/DEW ship combat flags; both mine categories must be represented. Original category cost surcharge applies to mixed fields, and DEW-only ship target limitation applies to DEW mines, not proximity or captors. Existing private roster, ordinary scenario rejection, human clear-space restrictions, shared defensive gun reservation and damage tiers retained. Existing explosive and DEW modes continue to reject mixed admission without opt-in. Proximity interrupts movement, captors enter the existing ballistic tier, DEW activates only at movement completion and rolls in conventional tier. Added real command-path tests with JSON round trips and budget/admission checks.

## Boundaries
This tranche does not promote research scenarios to public play or register the Seltat/Leevan/Tavor/Soladon candidates. DEW fighter targeting/interception, small-craft and alternative-mode attacks on mines, specialist shuttle registered carrier acceptance, full passive-defence review and browser acceptance remain outstanding. Existing mass-driver adapter remains staged pending printed arc/source or explicit authorised convention and ordinary-fire integration. Soladon remains source-blocked. No production deployment; final consolidated gate required.
