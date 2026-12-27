# R3 — Review and acceptance assessment

**Current decision — [R3 accepted for the controlled research scope](ACCEPTANCE.md).** The following interim record is retained for history. See the decision for the five field releases, evidence limits and reproduction commands.

## Earlier record

**27 December 2026 · Statistical validation complete, full R3 acceptance open**

R3A–R3E are working subdivisions used to organise the review. The governing
roadmap defines R3 as one stage. This assessment does not release catalogue
statistics or establish a Combat Point scale.

| Work | Result | Evidence |
|---|---|---|
| R3A — Statistical foundation | Complete for reference methods | metrics.py, sampling.py and the fixed-sample reference study |
| R3B — Source authority and eligibility | Inventory audit complete; quantitative release held | evidence-audit.json and the R1 certificate. All 314 decisions are inventory-only, including six excluded candidates. Product corroboration alone does not establish field accuracy. |
| R3C — Contextual comparison | Synthetic reference complete | context-study.json and context-results.json. Changing the context weights reverses the ranking of the two abstract means. |
| R3D — Uncertainty and validation | Reference checks complete | coverage_check.py enumerates binomial probabilities for fixed sample sizes. Tests check the stated confidence bound on a finite grid, including endpoints. |
| R3E — Acceptance | Full acceptance withheld | No source-specific catalogue performance studies have been released. The reference checks cannot establish their accuracy. |

## Evidence limits

The frozen scope contains 283 hulls, 25 flight profiles and six excluded
candidates. The supplementary authority review distinguishes 11 product-
corroborated records, four HRT sheets, four unresolved RP2 releases, three
campaign refits and one custom design. These counts describe the 23-case
supplement, not the whole catalogue. Historical prices are not used for
calibration. The audit reads only release and authority labels for its output.

Before releasing any actual study, its reviewer must establish the applicable
source revision, authority, rule interpretation, missing fields and population
for the specific claim. Keep unresolved claims on hold. R1's restrictions and
R2's scope remain in force.

## Interpretation

The fixed-sample study demonstrates that equal means can conceal different
variances and threshold probabilities. The context study demonstrates that
an assumed context mix can change the ranking. Neither establishes a universal
valuation coefficient. The coverage grid checks the implementation on selected
Bernoulli cases. It does not prove validity for dependent observations or
adaptive stopping.

The mathematical methods may be reused for bounded reference work. Catalogue
performance, interactions and applicability remain unvalidated. R4 has not
started, and no production changes or CP calibration are authorised.

## Reproduction

~~~sh
python3 -B research/independent-analysis/r3-performance/evidence_audit.py
python3 -B research/independent-analysis/r3-performance/reference_study.py
python3 -B research/independent-analysis/r3-performance/context_study.py
python3 -B research/independent-analysis/r3-performance/coverage_check.py
python3 -B -m unittest discover -s research/independent-analysis/r3-performance -v
~~~
