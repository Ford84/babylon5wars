# Phase 9H.3 — Mass Driver combat integration

Base: main `4345d9e` (merged #374). The remaining Phase 9H.2 fighter/shuttle DEW and mixed minefield work is explicitly deferred, not completed.

## Original source review

- Kitchen Sink §8.7.1, printed pp116–117, and Rules Compendium PDF p91: bases, stationary enormous units and total derelicts are the only unit targets; ordinary stationary manoeuvrable ships evade. Interception has no degradation. A confirmed hit damages only the facing structure, ignores armour (matter weapon), discards all overkill, and needs no hit-location roll.
- Tavor Siege Vessel Version 3: 2E/WCR, original Centauri ZIP member `Wars of the Centauri Republic/centauri tavor siege vessel.pdf`, SHA-256 `123330705b271b7f8ca47794e94e58fd1e2dd21b1cddb5ad9bb234718a924040`. Two Mass Drivers, 9 power each, Standard, 8D10+60, -1/6 hexes, FC +2/--/--, cannot intercept, one shot per four turns. Launching ship must be speed zero. The SCS does not print firing arc wedges for either Mass Driver. Planetary bombardment is a dedicated scenario, not conventional fire.
- Compendium mounting rules also describe Primus, Centurion and Octurion conversions; they are not activated by this checkpoint.

## First pipeline checkpoint

The original card is available in the internal weapon catalogue but explicitly marked not registered for ship fire and not combat-ready. Only an internally supplied `custom-test:mass-driver-*` hull with verified test geometry is admitted; no Tavor mount is fabricated. The research fixture borrows Vorchan geometry solely to exercise the existing fire pipeline. Canonical target preview and fire declarations share stationary/target-size restrictions, disallow called shots, and preserve mount arc and LOS. The existing physical gun arming machinery uses the four-turn interval. Conventional interception applies full non-degrading reserved-gun ratings to Mass Driver attacks only. Ordinary weapons retain existing stacking.

Guided fire bypasses location rolls, rolls eight D10 and passes the normal resolved damage into the facing-structure adapter. Defender section choices are persisted; deterministic ship-tier replay uses the same adapter. Automatic fire does not generate unused location dice. Standard damage/condition upkeep and readiness remain in the existing coordinator. No hull activation or catalogue registration of Tavor. Target class rules for explicitly verified total derelicts with unavailable printed FC, special defences, terrain and planetary bombardment are not accepted; current research target admission fails closed for unreviewed specialist defences and non-clear-space. A total derelict flag is not inferred from zero speed; real authoritative derelict derivation still requires review. Source mounting arcs, guided/automatic full battle acceptance, UI filtering and fighter interception coverage remain outstanding. Tests prepared; CI required.
