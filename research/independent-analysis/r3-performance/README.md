# R3 — Weapon Performance Research

**Current decision — [R3 accepted for the controlled research scope](ACCEPTANCE.md).** The following interim record is retained for history. See the decision for the five field releases, evidence limits and reproduction commands.

## Earlier record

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

## Fixed-sample reference study

sampling.py adds reproducible draws from rational distributions, a bounded
Hoeffding interval for a fixed sample size, and paired differences. The interval
assumes independent observations within each group and declared finite bounds.
It is not an optional-stopping method. Pairing must be retained when observations
share conditions.

reference-study.json fixes two synthetic distributions, seeds, sample size,
threshold and family significance level. reference_study.py compares exact
summaries with sampled means. It uses a Bonferroni adjustment for the two
mean intervals. reference-results.json records the run. Both groups have
mean 1, but their variances differ and neither stochastically dominates the
other. The interval check is a diagnostic for these fixed seeds, not proof of
coverage across all repetitions.

~~~sh
python3 -B research/independent-analysis/r3-performance/reference_study.py
python3 -B -m unittest discover -s research/independent-analysis/r3-performance -v
~~~

The reference suite has 11 tests. All use abstract outcomes. Source-specific
claims and catalogue input eligibility remain open.

## Review and sensitivity

evidence_audit.py checks the frozen release boundaries and summarises the
supplemental authority labels. context.py decomposes variance into within-
context and between-context terms. context_study.py demonstrates sensitivity
to context weights using abstract outcomes. coverage_check.py checks fixed-
sample intervals against exact binomial coverage on a finite grid.

See [assessment](ASSESSMENT.md) for the working-stage decisions and the
remaining source-specific hold. Full R3 acceptance is withheld. The
reference suite now contains 20 tests.
