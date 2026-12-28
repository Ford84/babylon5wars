# R6 captured event checks — movement, EW and damage

Simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b. Two seed-87 ledgers regenerated as recorded in REGENERATED-EVENT-REVIEW.md. Compendium references are PDF pp15–16 for EW, pp21–26 for movement and pp39–42 for damage.

| Test | Head-on | Mixed fleet | Exceptions |
|---|---:|---:|---:|
| Revealed EW pool accounting | 6 | 8 | 0 |
| Movement journal events | 8 | 13 | 0 |
| Slides checked against ceil(speed/5) | 1 | 2 | 0 |
| Damage trace non-creation of points | 25 | 71 | 0 |

EW checks compare defensive, offensive, close combat, ping and unallocated amounts to the recorded available pool. No ELINT amounts were allocated in the checked scenarios. This confirms the recorded arithmetic, not the source sensor rating or allocation legality.

Movement checks compare the sum of per-action thrusters with actionThrust. The event's thrustSpent is cumulative, and must not be compared with the per-action thruster map. Slides use the printed one-fifth speed cost rounded up. These checks do not establish legal direction, prior movement, acceleration timing, available thrust or thruster limits.

Damage checks ensure marked plus outgoing damage does not exceed damage after recorded armour. This does not independently establish the correct armour, target, hit chart, shielding, destroyed-system routing or the rules for recurring raking hits.

## Acceptance

No discrepancy was found in these bounded checks. Independent source verification of allocation choices, initial state, weapon arcs, readiness, defence declarations, damage location and critical effects remains open. R6 full acceptance is not certified. The complete state ledgers remain temporary and are not included in the commit. The captured attacks from the same runs are committed separately.
