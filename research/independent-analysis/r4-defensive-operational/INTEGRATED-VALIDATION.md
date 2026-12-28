# R4 — Integrated validation

## Decision

The controlled resource-accounting integration passes. R4 is ready for a qualified research assessment of the validated ordinary cases. Full catalogue and integrated hull valuation remain unverified. R5 and production changes are outside this study.

## Evidence and method

The reference combines the R4 EW, power, movement, protection and critical modules. Inputs are synthetic ship states, with rules drawn from the Second Edition Compendium revision identified in the individual reports. The study uses adjudicated events rather than resolving complete battles.

Each step starts with the signed surplus and persistent reactor loss. Surviving deactivated systems release their costs. Sensor purchases and other expenditure share the remainder. Sensor and reactor losses supplied for the step affect the following state. Section boxes carry forward. No spending is allowed during the modelled shutdown state.

## Checks

- Shared budgets reject overspending and recovery from destroyed systems.
- Sensor output and section damage persist between turns.
- Power shortage leads to the modelled shutdown state.
- A grid of budgets and expenditures checks conservation.
- Movement costs, shield absorption, bulkhead capacity and critical probability mass agree at the module boundaries.
- Redundancy probabilities require an explicit independence assumption.

Run python3 -B -m unittest discover -s . -v from this directory.

## Remaining limits

This is a controlled synthetic study. It omits complete movement state transitions, individual hull exceptions, correlated failures, restart sequencing and scenario-specific recovery. Shutdown is absorbing in the reference until a new state is explicitly supplied. The study does not validate all ships or assign Combat Points. Fighter and shuttle populations require separate evidence.

The next research stage, R5, requires hull-specific integration and source adjudication before any valuation is released.
