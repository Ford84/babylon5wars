# R4 — Reactors and power

## Evidence and scope

Second Edition Rules Compendium PDF pp11–12, SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3. This study validates abstract power accounting and default destruction outcomes. Individual ship exceptions and integrated critical tables remain open.

## Findings

- A ship's printed extra power or shortage is a signed baseline. Subtract reactor losses and add only power recovered from voluntarily deactivated, surviving systems.
- Destroyed systems lose their associated power allocation. They cannot be deactivated to recover it. Systems without a power symbol cannot normally be deactivated for power.
- A deficit must be covered. If insufficient recoverable power remains, the reactor shuts down and powered systems deactivate.
- Deactivation and reactivation occur during pre-turn actions. The same system cannot be switched off and on in the same turn. Reactivation restarts applicable readiness accounting.
- Extra power may support other game budgets. The same points cannot be spent twice.
- Destruction of one reactor normally destroys a ship even when it has multiple reactors. Bases lose the affected section, with loss of the primary section destroying the base. Explicit unit rules can override these defaults.
- Fighter and shuttle power accounting has separate restrictions. The reference applies to ordinary ships and bases.

## Tests

Run python3 -B -m unittest discover -s . -v in this directory. Checks include the published shortage example, conservation, shutdown boundaries and base exceptions. Power-symbol eligibility and timing are caller-supplied. The reference does not infer individual hull values or simulate critical outcomes.

## Valuation

Surplus can absorb losses or fund extra budgets. Its marginal value depends on available alternatives and system state. No independent Combat Points or production changes are made. Multi-reactor exceptions and integrated degradation require separate source adjudication.
