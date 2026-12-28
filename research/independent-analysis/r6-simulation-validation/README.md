# R6 — Combat Simulation and Empirical Validation

## Commencement

R6 starts from the qualified R5 assessment at 324df9d. This first study checks the simulation method against an exact probability for abstract persistent resource availability. It does not validate combat outcomes or calibrate Combat Points.

## Frozen experiment

Each trial starts with n available modules. Each turn a common loss can remove all modules. Otherwise each remaining module has an independent local loss probability. Losses persist. The outcome is whether any module survives the specified horizon.

The exact probability is (1-c)^t times [1-(1-(1-p)^t)^n]. Here c is common loss, p is conditional local loss and t is the number of turns. The simulator independently samples these events.

The plan uses 20,000 trials per case, seeds 6001–6004, fixed stopping and a per-case 95% Hoeffding interval. Two parameter combinations are held out from the initial reference cases. The intervals are individual bounds and do not provide simultaneous 95% coverage of all cases.

## Results

All four exact probabilities fall within their respective intervals. See results.json for counts and bounds. This checks implementation on selected synthetic cases. A successful interval check alone does not establish predictive validity.

## Reproduction

Run python3 -B -m unittest discover -s . -v and python3 -B experiment.py from this directory.

## Remaining R6 work

Source-backed scenario definitions, independent outcome checks, representative single-platform and fleet-level validation, sensitivity, uncertainty and held-out evidence remain open. Existing R1–R5 restrictions carry forward. No production changes or CP calibration are included.
