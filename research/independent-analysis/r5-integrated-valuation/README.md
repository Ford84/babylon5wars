# R5 — Integrated Starship Valuation

## Commencement

R5 begins from the qualified R4 baseline at 08d49d6. The goal is to investigate whole-platform interactions, degradation, redundancy, resource limits and context. Independent Combat Point calibration remains an R7 task.

## Initial method

The reference uses abstract capacity units and integer resource budgets. A state records available systems and power. The budget calculation selects a feasible subset with maximum capacity. A joint state distribution can represent dependent losses without assuming independent failures.

The interaction measure compares the joint incremental effect of two additions with their separate effects. Negative values can arise from saturation or shared constraints. Positive values can arise from complementarity. These signs depend on the specified outcome and context.

## Research boundaries

The examples are synthetic. Capacity is a research measure with no calibrated conversion to Combat Points. The optimisation is a single-state reference and does not establish a tactical policy or simulate a battle. Historical CP is excluded from inputs. No production data changes are included.

## Next work

Define evidence-backed hull state records, scenario assumptions, shared dependencies and time horizons. Compare alternative resource states and degradation histories. Validate representative hulls against their applicable source revisions and retain unresolved fields. Keep fighter and flight populations separate and account for embarked assets explicitly.

## Reproduction

Run python3 -B -m unittest discover -s . -v from this directory.

## Current assessment

See [R5 acceptance](R5-ACCEPTANCE.md) for the qualified resource-framework certification and open full-valuation evidence.
