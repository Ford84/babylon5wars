# R2 — Foundation acceptance

**27 December 2026 · Qualified acceptance for foundation research**

The mathematical and mechanical foundation is accepted for bounded reference work. The acceptance does not certify a complete game simulator, release catalogue statistics, assign CP, or establish whole-platform valuation. R3 can begin as source-specific research. Any proposed numerical input still requires a claim-specific evidence decision.

## Original source review

The reviewed file was [2nd Edition Rules Compendium](https://drive.google.com/file/d/1bGNAy4RzX0v8lzi7_yhBEH95QBOsTapA/view), obtained from the owner's Drive. SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3. Page references below are PDF page numbers. This review covers the general sequence and initiative boundary.

| Claim | Original location | Interpretation for the model |
|---|---|---|
| Turn structure | PDF pp 9–10, Combat Sequence | Initial actions, movement and manoeuvre, resolution, then post-turn actions. Preserve stage order and pending state. |
| Preparation | PDF p 11, Pre-Turn Activities | Power decisions precede initiative. Keep resource state at the boundary. |
| Initiative | PDF p 13, Initiative | Determine order per ship or fighter flight. Lowest total moves first. An opposing tie favours the higher bonus, then requires a roll-off if bonuses match. |
| Private allocation | PDF p 16, Allocation of EW Points | Allocation follows initiative and is decided secretly and simultaneously. Retain information boundaries. |
| Movement | PDF p 21, Movement and Maneuver | Movement is stateful. The next state depends on the previous position and movement choices. |
| Persistent effects | PDF pp 10, 61, Post-Turn Actions and Critical Hits | Some effects are checked after the resolution stage and carried forward. Exact exceptions require separate verification. |

The general sequence is a modelling scaffold. Resolution substeps and exceptions are deliberately outside the initiative reference calculation. The simulator's presentation order is not evidence of the published order. See PROTOCOL.md for that distinction. Specialist source rules and contradictions require further adjudication before use.

## Controlled source-backed reference

initiative.py implements the initiative boundary for two opposing hypothetical units. It enumerates 400 equally likely initial die pairs. Equal totals and equal bonuses are resolved with symmetric independent roll-offs. This is an explicit probability assumption for a fair roll-off. The study file records the cases and expected results. No hull statistics are assumed.

| Bonus difference A minus B | Probability A moves last |
|---:|---:|
| 0 | 1/2 |
| +1 | 229/400 |
| +2 | 247/400 |
| −2 | 153/400 |
| +20 | 1 |

For a positive difference d from 1 through 19, the losing pairs form a triangle with (19−d)(20−d)/2 entries. Tests compare enumeration with that independent expression and check symmetry, shifts and deterministic limits. This measures an ordering probability only. It does not measure combat value or imply a numerical benefit per initiative point.

## Acceptance decisions

| Requirement | Decision | Evidence and limit |
|---|---|---|
| Combat value definition | Pass | README.md defines conditional outcomes, measures and comparison boundaries. Scalar weighting remains deferred. |
| Probability foundation | Pass | probability.py and exact reference tests cover mass conservation, dependence, order and absorbing states. |
| Mechanical sequencing | Pass for general foundation | Original pages above establish the general boundaries. Detailed specialist rules remain unverified. |
| Input and scenario representation | Pass for contracts | scenario.py checks claim, population, revision and declared evidence. Human source adjudication is still required. |
| Controlled environments | Pass for reference cases | Synthetic cases and the source-backed initiative study isolate assumptions. No full engagement or real hull case is certified. |
| Validation and uncertainty | Pass for foundation | PROTOCOL.md sets exact checks, sensitivity, future sampling and held-out validation requirements. Empirical validation remains future work. |
| R1 boundary | Pass with restrictions | audit_baseline.py accounts for 283 hulls, 25 flight profiles and six excluded candidates. All 314 decisions remain inventory-only. |

## Remaining restrictions and hand-off

R1 remains qualified. No catalogue input has been quantitatively released. R3 must independently verify each relevant source and its applicable rules before calculating performance. Resolve or retain holds for unavailable, ambiguous and nonstandard evidence. Keep fighters and starships separate. No historical CP calibration before R7 and no production changes.

Run the reference checks from the repository root.

~~~sh
python3 -B -m unittest discover -s research/independent-analysis/r2-foundations -v
python3 -B research/independent-analysis/r2-foundations/audit_baseline.py
~~~

The source-backed case uses hypothetical bonuses. It does not demonstrate whole-battle predictions, tactical optimisation, or actual hull eligibility.
