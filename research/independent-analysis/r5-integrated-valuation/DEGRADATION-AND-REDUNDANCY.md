# R5 — Degradation, dependencies and redundancy

## Decision

The controlled multi-turn resource-state study is complete. It establishes conditional effects of shared loss, local loss and a common power budget. These synthetic cases do not establish hull-specific failure probabilities or Combat Points.

## Model

Two abstract modules each cost two resource units and provide four capacity units. Each turn records available capacity before losses. A common event can remove both modules. Conditional on no common event, each surviving module may fail independently. Losses persist. The study enumerates joint states exactly over four turns. No recovery or changes in policy are assumed.

The shared budget limits simultaneous capacity. With a budget of two, either module can provide four units. With four, both can provide eight. The capacity measure is an illustrative research outcome.

## Matched comparison

At a fixed per-module one-turn loss probability of 20%, the second-turn probability of at least one surviving module differs.

| Common loss | Conditional local loss | Any surviving | Expected capacity with budget two |
|---:|---:|---:|---:|
| 0% | 20% | 96% | 3.84 |
| 10% | 11.11% | 88.89% | 3.56 |
| 20% | 0% | 80% | 3.20 |

The middle row uses an exact local probability of 1/9. Common losses reduce the benefit of redundancy even when individual marginal loss probabilities agree. The comparison is conditional on the stated dependence model.

## Sensitivity

The results file contains 18 combinations of common loss, local loss and power budget, plus the matched-marginal comparison. Each row includes expected capacity and the probability that any module remains available. Probabilities are exact fractions. The grid changes common and local loss independently, so use the matched comparison when holding marginal reliability constant.

## Verification and limitations

Run python3 -B -m unittest discover -s . -v in the R5 directory and python3 -B degradation.py to reproduce sensitivity.json. Tests check probability conservation, absorbing losses, limiting cases, budget effects and a closed-form independent case.

The model assumes independent local losses conditional on no common event and identical probabilities each turn. Actual hull dependencies, correlated damage histories, power restoration and source-specific exceptions need separate evidence. The R4 provenance restrictions remain. No historical CP enters the model. Whole-platform valuation and final R5 acceptance remain open.
