# R4 — Movement

## Findings

The ordinary ship movement budget and timing study has been checked against the Second Edition Rules Compendium, PDF pp21–27. The source revision is the R3 Compendium copy, SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3.

- Speed persists without expenditure. Acceleration and deceleration occur before movement and other manoeuvres, at the printed cost per speed change.
- Engines provide thrust each turn. Extra thrust costs power according to the printed efficiency ratio. A destroyed engine cannot purchase thrust.
- Turning costs the speed multiplied by the turn rate, rounded up, with a minimum of one. Delay rounds up separately. The ordinary turn splits thrust between aft and opposite-side thrusters, with an odd point assignable to either.
- Thrusters have individual ratings. Exceeding a rating triggers a separate critical check with modifiers. Expenditure cannot exceed twice the rating.
- An unsatisfied turn delay adjusts when speed changes. Once satisfied it stays satisfied. Slides count towards movement and delay, require nonzero speed and have a speed-based cost. Successive slides require intervening forward movement and must remain in one direction during the turn.
- Extended turns, shortened turns, agile snap turns, pivots, rolls and gravitic exceptions require additional state. Their full state transitions remain open for integrated validation. The reference functions implement ordinary arithmetic only.

## Validation

Run python3 -B -m unittest discover -s . -v in this directory. Tests cover published numerical examples, boundary cases and an independent integer rounding identity.

## Valuation implications

Movement has context-dependent value. Free persistence, finite directional thrust and carried delay prevent a single thrust-to-value coefficient from being established by these cases. Future comparisons must retain speed, orientation, remaining delay, per-thruster expenditure and power state. Fighter and shuttle rules require separate study. No production data or Combat Points change.

## Extended accounting

The reference also checks shortened turns at declaration, agile snap-turn costs, initial extended-turn payments and agile pivot costs. An extended turn changes facing only after the remaining payment on the next turn. Ordinary rolls and pivots have separate start and stop costs. Agile rolls complete immediately. Ordinary rolls flip at the next movement step and persist until paid to stop. These timing rules require a stateful implementation for integrated simulation. Extended turns cannot be used for snap turns. Special agile and gravitic exceptions remain subject to hull-specific source verification.
