# Stage 12B completion — sustained recovery and interruption

Corrects the previous regression's obsolete importer assertion: the reviewed cards may be prepared but the White Star stays nonselectable and not combat-ready. No production hull registration.

Source: Rules Compendium Sustained Mode pp. 42–44 and Kitchen Sink §5.6.4 pp. 46–48. Both require continuous LOS, double arming and the target remaining in arc or being brought back as quickly as possible. A full offline turn may serve as cooldown for a discontinued beam. The rules do not quantify quickest movement. Simulator convention: minimum travelled hexes, then minimum number of committed legal primitives, using actual movement reducer, thrust ledger, damage and power restrictions. The recovery search is bounded at 256 expanded states / 4096 edges per search and fails closed on a limit or unsupported/bundled path. Ordinary live operation advances are already split into individual hexes. Initial orientation, same-hex geometry, terrain and towing exceptions remain subject to broader movement audit; do not interpret bounded search as a proof of all possible scenarios.

Explicit reactor shutdown/jump maintenance no longer inherits active-beam double-power expenditure. Offline weapons cannot fire normally and destroyed mounts are checked against authoritative condition. Early termination while still powered requires a later full offline cooldown; loss of power for the entire turn counts as cooldown.

The new tests cover search ordering/limits and interruption state. Stage 12A remaining pulse flight/stack allocations, full battle activation and browser checks stay separate.
