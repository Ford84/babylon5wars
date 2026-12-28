# R6 — Source-backed outcome checks

## Decision

Published numerical examples and representative resource balances agree with the reference calculations. This completes the bounded source-check operation. Full whole-platform combat outcomes remain unvalidated.

## Evidence

Second Edition Rules Compendium PDF pp22–25 and 40–41, SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3. The source checks compare the printed examples for acceleration, turning, delay, thrust purchases, protection and overkill with reference outputs.

The five representative configurations use the R4 adjudicated movement and power fields. Their conditional balances are checked with independent integer arithmetic. The scenario assumes six free thrust, a one-point speed change, two points of reactor loss and two points of competing expenditure. These assumptions are synthetic.

## Reproduction

Run python3 -B -m unittest discover -s . -v and python3 -B source_checks.py /path/to/hulls-resolved.json from this directory. Compare with source-check-results.json. The script imports reference modules from the sibling R4 and R5 directories.

## Limits

The printed examples validate selected arithmetic and sequencing boundaries. They do not establish source-backed complete hull trajectories or empirical predictive accuracy. Individual hull exceptions, directional budgets and correlated losses remain open. The Vorchan source checksum remains absent from its frozen record.

Independent observations of platform and fleet outcomes are still required for empirical validation. Retain all R1–R5 evidence restrictions. No Combat Points are calibrated.
