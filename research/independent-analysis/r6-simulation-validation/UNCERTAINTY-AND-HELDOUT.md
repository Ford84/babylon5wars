# R6 — Uncertainty, sensitivity and held-out validation

## Decision

The uncertainty procedure and abstract held-out resource model pass the registered checks. This validates the sampler against a known mathematical model. It is not empirical validation of combat outcomes.

## Frozen tests

Twelve abstract availability cases were fixed in validation.py with seeds 6101–6112 and 20,000 trials per case. All twelve simulated estimates fell within their individual Hoeffding intervals. The nominal per-case confidence level is 95%. The intervals are not a simultaneous confidence band across all twelve cases.

For five interior success probabilities and sample sizes 100, 500 and 2,000, exact binomial enumeration measured the actual coverage of the interval rule. Coverage ranged from the minimum in uncertainty-results.json to near one and exceeded the 95% lower bound for every checked combination. Conservative width is expected for a Hoeffding bound.

Sensitivity tests check the direction of change under higher common loss, higher local loss and greater module count. Results are conditional on the exact persistent-loss model.

## Reproduction

Run python3 -B -m unittest discover -s . -v and python3 -B validation.py. The output is uncertainty-results.json. The simulation uses Python's fixed-seed standard pseudorandom generator. Exact probabilities use rational arithmetic. Binomial coverage enumerates the finite distribution.

## Scope and limitations

The held-out cases are held out from the earlier four-case R6 demonstration, not from game observations. The sample covers a bounded grid, not every parameter value. Exact coverage is verified only at the stated grid. The model assumes persistent failures and the specified common/local dependence structure.

No independent source of observed single-ship or fleet combat outcomes is present. Consequently these checks cannot complete empirical validation, establish the accuracy of a game combat simulator, or validate combat effectiveness. No Combat Points are calibrated.
