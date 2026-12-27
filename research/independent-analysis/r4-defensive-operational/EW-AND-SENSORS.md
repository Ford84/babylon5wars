# R4 — EW and sensors

## Research decision

The ordinary tabletop resource-accounting study is complete. The model covers published baseline output, damage, shutdown, additional power costs, multiple arrays and allocation totals. Catalogue-wide verification and integrated valuation remain open under R4.

## Evidence

Second Edition Rules Compendium PDF pp15–16, SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3. The reviewed copy is the same revision used in R3.

- Baseline output depends on powered sensor state. Critical reductions may take output below zero.
- Additional output is purchased in increasing steps based on the original rating. An original rating of eight costs nine power for one extra point and nineteen for two.
- A negative current rating absorbs purchased points before positive output is available. Zero is the lower bound for spendable output.
- Arrays are accounted for separately and combined into one pool. Ships may boost only their strongest current array. Bases have broader purchasing permission.
- Allocation is recorded during pre-turn actions. The total allocated cannot exceed available output. Unspent points are retained as an explicit remainder in the accounting result.

## Reproducibility

Run `python3 -B -m unittest discover -s . -v` in this directory. The tests include published numerical examples and independent summation checks. The model assumes powered arrays and available power have been established by the caller. It does not model individual critical tables or establish any hull's rating.

## Valuation boundary

The power required for extra output is nonlinear. A fixed value per sensor point would need independent validation. Multiple arrays can provide redundancy, depending on the distribution and timing of damage. No Combat Point coefficient is assigned. Preserve R1 source restrictions and keep ship and fighter populations separate. Further R4 work includes critical timing, power interactions and representative hull studies.
