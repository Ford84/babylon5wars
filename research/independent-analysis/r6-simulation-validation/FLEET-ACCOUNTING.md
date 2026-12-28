# R6 — Representative platform and fleet resource checks

## Result

The bounded resource-accounting comparison passes. Five frozen hull configurations are evaluated individually and as a collection of distinct instances. This is a deterministic verification study of resource budgets, with synthetic scenario assumptions. It does not establish combat outcomes or empirical fleet effectiveness.

## Method

The R5 resource study supplies adjudicated movement and power fields. A separate integer/rational calculation checks each balance. Each instance retains its own budget. Surplus on one ship cannot conceal a shortfall on another. Repeated hull types require separate instance IDs.

The reference and pressure cases use the R5 settings. Two additional parameter combinations test lower and higher pressure. Free thrust, losses and competing expenditure remain synthetic. The checks omit directional constraints, special movement and deactivation choices.

## Evidence and limits

The five configurations retain R4 source restrictions, including the missing Vorchan record checksum. No historical Combat Points enter the calculations. Held-out combinations test arithmetic coverage and do not establish empirical predictive validity.

## Reproduction

Run python3 -B -m unittest discover -s . -v and python3 -B fleet_accounting.py /path/to/hulls-resolved.json. Compare with fleet-results.json. The script locates resource_study.py in the sibling r5-integrated-valuation directory.

Source-backed full-platform outcomes, empirical observations, fleet interaction evidence and independent combat validation remain open. No production changes or CP calibration are included.
