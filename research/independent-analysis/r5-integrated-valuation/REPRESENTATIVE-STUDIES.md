# R5 — Representative resource-state studies

## Decision

The first comparative study is complete for the stated abstract movement and power budgets. It supplies conditional mechanical results, not calibrated ship values.

## Evidence

The five version 3 2E/SF configurations and their movement fields were reconciled in R4 at d7d8dca. resource_study.py reads the frozen resolved records. The Primus and Vorchan turn ratios are derived from their printed sheet headings and checked against their stored charts. The Vorchan record lacks a source checksum. Its results retain the R4 provenance restriction. No historical Combat Points are read into the calculation.

## Scenarios

All cases assume speed 9, one ordinary turn, six free thrust and no overthrust. The acceleration case changes speed by one before the turn. The loss case additionally subtracts two power for reactor loss and two for a competing abstract expenditure. The free thrust and losses are synthetic, identical across hulls. Directional thruster limits, shutdown choices, special movement permissions and the timing of a turn's actual trajectory are outside this budget calculation.

| Hull | Turn thrust | Delay | Steady extra power | Accelerate extra power | Loss-case balance |
|---|---:|---:|---:|---:|---:|
| Omega Alpha | 9 | 9 | 9 | 18 | -22 |
| Primus | 6 | 6 | 0 | 6 | -10 |
| Vorchan | 5 | 3 | 0 | 2 | -2 |
| Sharlin | 12 | 9 | 24 | 44 | -48 |
| G'Quan | 6 | 6 | 0 | 9 | -13 |

A negative balance means the stipulated budget cannot fund that case. It does not establish that the ship cannot perform the manoeuvre. Actual free thrust, available deactivations, direction, and special permissions can change the result. The Sharlin's gravitic trait is recorded in R4 and is unused in this ordinary-turn calculation.

## Interpretation

The same added speed change can require different extra power because acceleration costs, available thrust and engine efficiency interact. The difference between two cases is conditional on the assumed budget. No aggregate ranking or Combat Point coefficient follows from these results.

## Reproduction

Run python3 -B resource_study.py /path/to/hulls-resolved.json and compare with resource-results.json. Run python3 -B -m unittest discover -s . -v. The source comparison requires the frozen R1 dataset. The tests check rounding, budget boundaries, monotonicity and the synthetic feasibility convention.

## Remaining R5 work

Integrate source-adjudicated shared dependencies, multi-turn degradation and redundancy, scenario sensitivity and representative whole-platform outcomes. Resolve or retain hull-specific evidence holds. R6 empirical validation and R7 Combat Point calibration remain future stages.
