# R5 — Whole-platform validation

## Decision

The representative resource-state validation passes within its documented scope. Full integrated starship valuation remains open. No independent Combat Points are certified.

## Method

The study combines R4-adjudicated movement and power fields for five version 3 configurations with R5 budget and degradation references. It evaluates three three-turn scenarios. The ordinary movement demand uses speed 9 and a common assumed free-thrust budget of six. The pressure case adds a one-point speed change, increasing losses and competing expenditure. The reduced-pressure case varies those assumptions. Section capacity, protection and exposure are synthetic.

A negative balance indicates an unfunded stipulated budget. It does not establish a hull's actual capability. Directional thrust, overthrust, special permissions, deactivation options and full movement trajectories remain outside the calculation.

## Results

| Hull | Pressure balance, turns 1–3 | Reduced pressure balance, turns 1–3 |
|---|---|---|
| Omega Alpha | -18, -22, -26 | -18, -20, -22 |
| Primus | -6, -10, -14 | -6, -8, -10 |
| Vorchan | 2, -2, -6 | 2, 0, -2 |
| Sharlin | -44, -48, -52 | -44, -46, -48 |
| G’Quan | -9, -13, -17 | -9, -11, -13 |

Under the synthetic protection assumptions, remaining section capacity in the pressure case is 20, 18, 14. The calculation carries losses forward and floors remaining capacity at zero. These values are not the hulls' actual structure ratings.

The separate shared-dependency reference illustrates persistent common loss. Its probabilities are synthetic and are not assigned to any hull.

## Embarked craft

The results retain fighter, shuttle and flyer inventory separately. Missing inventory fields remain unknown. No craft capacity or value is added to the host. A separate population study is required for any future valuation of embarked assets. Inventory fields inherit R4 source restrictions.

## Reproduction

From the R5 research directory, run python3 -B -m unittest discover -s . -v and python3 -B platform_validation.py /path/to/hulls-resolved.json. Compare the output with platform-results.json. The script imports resource_study.py, degradation.py and valuation.py from the same directory.

## Evidence limits

The sample is purposive. R4 field and provenance holds remain, including the Vorchan record checksum. Actual protection, shared dependency graphs, loss probabilities, recovery, resource policies and complete system interactions require further source adjudication. No historical CP is used. No production changes are made.

Final R5 acceptance must assess the entire research objective and retain these limitations. The empirical combat validation planned for R6 and independent CP calibration planned for R7 remain outstanding.
