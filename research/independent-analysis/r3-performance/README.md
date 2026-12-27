# R3 — Weapon Performance Research

**Status — Begun, 27 December 2026.** R2 has qualified acceptance at
852d9e8. R3 starts with statistical methods and evidence controls. No catalogue
performance estimates or independent Combat Points have been released.

## Research objective

Develop reproducible, uncertainty-aware measures for the performance research
stage. Preserve outcome distributions, distinguish assumptions from verified
inputs, and keep comparisons conditional on a stated context. A mean alone
cannot establish equivalence when the distributions differ.

## Initial implementation

metrics.py adds exact discrete summaries, quantiles, first-order stochastic
dominance and covariance for supplied joint distributions. Larger outcomes are
assumed preferable only in the dominance comparison. Crossing distributions
remain incomparable under that criterion. Quantiles use the left inverse of the
cumulative distribution, with zero mapped to the minimum support value.

The tests use synthetic numbers. They do not establish performance for any
catalogue entry. Run from the repository root with

~~~sh
python3 -B -m unittest discover -s research/independent-analysis/r3-performance -v
~~~

## Evidence and study controls

- Use the R2 claim-specific eligibility contract and retain source and rules
  revisions with each proposed input. An inventory-only record stays on hold.
- Record the observation unit, outcome definition, assumptions, context and
  uncertainty before comparing results. Missing data remain unknown.
- Distinguish exact distributions from estimates. Joint outcomes require
  evidence for any independence assumption.
- Keep starship, individual fighter and flight studies separate. Do not transfer
  coefficients between them or count embarked assets twice.
- Keep historical CP outside model fitting. No production changes or CP
  calibration are authorised at this stage.

## Outstanding work

Validate each proposed study's source authority and applicability, document
limitations and compare controlled outcome distributions. Extend uncertainty
checks to sampled studies when those are justified. Review results against
the R3 objective before acceptance. Specialist and unresolved claims remain
on hold until separately adjudicated.
