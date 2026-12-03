# Demos weapon preparation — staged review
Source: official Demos Heavy Warship SCS v3: 2E/SF; Rules Compendium PDF pages 35, 71–72, 102, 107–108. Source artwork not included.

## Implemented on this branch
- Heavy Array source card (two 2D10+6 standard shots per turn, 4 power, -1/hex, FC +4/+3/+2, intercept -2).
- Shared independent gun count and barrel critical at modified 20+; the remaining barrel remains usable; the second barrel critical destroys the turret. Both array types use the same implementation. Readiness, declarations, automatic fire availability, UI and heavy_array hit-chart group use shared logic.
- Pure ballistic launcher state, full initial charge, one charge per powered turn, power loss empties storage, atomic launch grouping, range/jammer/arc/LOS gates, immutable origin, travel limit, full-strength interception, single saturation roll (+1 hit per four below threshold), independent damage dice. Dice requests use the existing server-owned actor/label context.

## Not activated
No ship or ballistic type has been promoted. The pure ballistic resolver has no battle-controller caller yet. The official sequence describes launch before movement (PDF pp. 9,35); the named torpedo description says during Movement Step (p.107). Use pre-movement launch commitment after initiative, before EW, following the complete combat sequence; this is an explicit interpretation. Recharge is applied at power resolution once per new turn; turn one begins fully armed by default. Optional depleted starts require a scenario-specific initial charge.
 
Remaining: persist launcher state and salvos; add conditional launch phase and target reveal before movement; expose launch marker and owner-only orders in UI; compute impact aspect, fire control, committed EW, shields and legal interception from launch hex; spend defensive reserves in the ballistic tier; adjudicate standard damage for each hit and refresh ship readiness before ordinary ship fire; handle fighter spread (unique fighters) and saturation (pulse allocation), voluntary self-destruct, destroyed-target and withdrawn-source edge cases; run end-to-end tests. No fake general-purpose ballistic catalogue registration: existing ordinary targeting and ship damage must not process these as conventional attacks. Demos requires arc verification and its own asset bundle.

Regression tests cover the official three-torpedo saturation example, array card and criticals, charge/recharge, power loss, duplicate launch, range, ownership, independent damage and saved owner dice. Full CI status is tracked on the PR; no production release or deployment from this branch.
