# R5 — Integrated Starship Valuation

## Certification decision

Qualified acceptance of the resource-state research framework and representative budget studies. Full integrated starship valuation is not certified. The governing roadmap calls for system interactions, operational limits, degradation, specialisation and nonlinear performance. The existing evidence covers these in bounded reference cases, with significant gaps in hull-specific integration.

## Objective assessment

| Objective | Evidence | Decision |
|---|---|---|
| Shared resource constraints | valuation.py, resource_study.py, platform_validation.py | Pass for stated budget model |
| Interactions and synergy | test_valuation.py | Pass for synthetic positive and negative interactions |
| Diminishing returns | test_valuation.py, test_degradation.py | Pass for saturation examples |
| Degradation and redundancy | degradation.py, sensitivity.json | Pass for explicit synthetic joint losses |
| Representative hull comparison | REPRESENTATIVE-STUDIES.md, resource-results.json | Qualified, five hulls and ordinary movement fields |
| Persistent platform state | WHOLE-PLATFORM-VALIDATION.md, platform-results.json | Qualified, synthetic protection and losses |
| Specialisation and tactical context | Scenario assumptions vary resource pressure | Open for source-backed whole-platform outcomes |
| Complete hull valuation | No validated integrated outcome or calibrated value measure | Open |
| Embarked assets | Separate inventory in platform-results.json | Pass for accounting separation, valuation open |

## Verification

The committed R5 directory at 7caea05 was extracted and tested. All 20 tests passed. The resource, platform and sensitivity result files reproduced byte for byte from the committed scripts, using the frozen resolved dataset for the hull studies. This verifies reproducibility under the recorded assumptions. It does not establish empirical predictive accuracy.

## Restrictions

The five hulls are a purposive sample. Free thrust, resource competition, damage exposure, protection and failure probabilities are synthetic. Actual directional limits, complete state transitions, common dependencies, recovery and special-system interactions remain unverified. The Vorchan record lacks a source checksum. R1 authority and R4 field restrictions remain in force.

No historical Combat Points enter the model. No independent Combat Points or production changes are authorised by this decision. Fighter and flight valuation requires separate evidence.

## Handoff

The reference framework is available for further validation. R6 can use the scoped cases as controlled checks. Source-backed whole-platform outcomes and uncertainty must be established before a full R5 valuation certificate or independent calibration is justified. R6 and R7 have not commenced.
