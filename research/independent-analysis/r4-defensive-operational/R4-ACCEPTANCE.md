# R4 — Defensive and Operational Systems Research

## Certification decision

Qualified acceptance of the ordinary resource-accounting research and the bounded representative comparisons. The evidence does not support unrestricted catalogue certification or complete integrated hull valuation. R1 source restrictions remain in force. R5 has not begun.

## Roadmap assessment

| Area | Decision | Evidence |
|---|---|---|
| Armour and structure | Qualified | README.md, DEFENSIVE-SYSTEMS.md |
| EW and sensors | Qualified | EW-AND-SENSORS.md |
| Defensive systems | Qualified | DEFENSIVE-SYSTEMS.md and R3 scoped interception research |
| Movement | Qualified | MOVEMENT.md |
| Reactors and power | Qualified | REACTORS-AND-POWER.md |
| Criticals and redundancy | Qualified | CRITICALS-AND-REDUNDANCY.md |
| Special technologies | Qualified | SPECIAL-TECHNOLOGIES.md |
| Integrated validation | Qualified | INTEGRATED-VALIDATION.md |
| Representative hulls | Qualified | REPRESENTATIVE-HULLS.md and hull-results.json |

The governing roadmap names research topics. This decision certifies the bounded reference research described in the linked reports. It does not certify all system exceptions or all hulls. The studies use synthetic states and a purposive five-hull sample. The sample is not a statistical estimate of catalogue performance.

## Verification

The combined suite ran 35 tests successfully. All 18 Python source and test files used in the run were checked against the committed Git blobs at d7d8dca. Reference tests cover arithmetic, selected rule boundaries, budget conservation, persistent state and scoped exceptions. The representative reconciliation compares the named fields in hull-results.json with transcribed sheet values.

Run from the research directory with python3 -B -m unittest discover -s . -v. The hull reconciliation additionally needs the frozen dataset path and optionally the source PDF directory, as described in REPRESENTATIVE-HULLS.md.

## Retained restrictions

- The Vorchan resolved record lacks a source digest. Its separately reviewed sheet has a verified digest.
- Primus and Vorchan have chart comparisons in place of stored ratio comparisons.
- Individual hull critical tables, complete movement state transitions, correlated failures, restart sequencing and special technology histories remain open.
- Sensor and protection fields on every individual hull have not been independently certified. Existing R1 authority and field-review holds remain.
- Fighter and shuttle populations require separate evidence. No historical CP calibration, independent CP assignment or production data changes are authorised by this decision.

## Handoff

R5 may use the qualified ordinary reference cases as inputs to further source-specific research. Resolve each hull's applicable exceptions and shared dependencies before releasing integrated valuation results. Full catalogue certification remains open.
