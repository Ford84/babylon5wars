# R4 — Defensive systems

## Decision

Ordinary protection accounting has been checked against the Second Edition Rules Compendium, PDF pp40, 50–52. This study covers abstract shield absorption, permanent and adaptive armour, and bulkhead capacity. Integrated hull valuation remains open.

## Findings

- Only one covering shield applies to a volley. Overlapping shield values are not added. The defender selects the applicable shield.
- Shield absorption precedes armour. A shield applies once to a combined volley before subdivision, and separately to distinct volleys.
- Shield destruction during a resolution step does not remove protection for other damage in that same step. The reference helpers require the caller to supply the applicable shields for the step.
- Permanent armour and assigned adaptive capacity are separate quantities. Reductions to permanent armour do not automatically reduce adaptive capacity. Eligibility and available capacity must be established separately.
- A bulkhead is optional, has finite boxes and absorbs damage after protection. Only one may be used for a system in a volley. Excess continues to the protected system. The helper returns absorbed and remaining amounts.
- Adaptive capacity depends on previous qualifying damage and its allocation. The reference checks budget conservation only and leaves event timing and eligibility to the caller.

## Research limits

The tests use published numerical examples and synthetic budgets. They do not certify individual hulls, model complete combat, or establish independent Combat Points. Interceptor-related game ratings remain covered by the R3 scoped research. Any further integrated valuation requires source-specific evidence and state tracking.

Run python3 -B -m unittest discover -s . -v from this directory.
