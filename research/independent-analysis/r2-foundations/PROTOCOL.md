# R2 research protocol

## Input contract

The executable contract in scenario.py accepts r2-input-v1 records with an exact ID, population, source revision, rules revision, named claim, decision, evidence references and open issues. Eligibility is claim-specific. A hold cannot be used. An eligible record requires evidence and no unresolved issue for that claim. These checks validate the declaration, not the truth of its evidence. A reviewer must verify the cited source and scope before changing a decision. No catalogue records have been released by this change.

The r2-scenario-v1 contract records population, objective, policy, environment, rules revision, outcome measure, resolution order, positive horizon and input IDs. Catalogue inputs must match the population, claim and rules revision. Synthetic cases cannot import catalogue inputs. The current text fields identify versioned protocols, they do not execute a game or establish that the referenced protocols exist. Future real scenarios need reviewed, machine-readable policy and environment definitions.

The baseline audit checks membership against the frozen decision and scope ledgers. It finds 283 hulls, 25 flight profiles and six excluded candidates. All 314 decision records are inventory-only. Excluded candidates are never eligible merely because they have a decision record. Inventory accounting does not establish numerical completeness. No price-bearing ledger is read.

## Sequencing and authority

The following are abstract modelling boundaries. The simulator is an implementation reference, and a separate authority check is required before using any boundary for source-backed calculations.

| Boundary | State and decisions to preserve | Evidence and restriction |
|---|---|---|
| Initial state | Starting conditions, available information and declared policy | R1 baseline scope and scenario specification. A scenario convention must be labelled. |
| Turn preparation | Resource state and initiative before later decisions | shared/battle-phase-data.mjs lists the simulator order. Check the applicable published edition before modelling exceptions. |
| Movement | Prior state, choices, resulting position and constraints | The same registry identifies the implementation boundary. Record policy dependence and unresolved interpretations. |
| Commitments | Hidden decisions and simultaneous commitments where applicable | Rules index, conventional presentation section, cites Rules Compendium 2E PDF p10. The index records simulator presentation differences. Reopen the original before releasing an exact rule mapping. |
| Resolution | Conditional outcomes and pending effects, retaining simultaneity when required | The rules index distinguishes published sequence from simulator presentation. Do not infer a rule from execution order alone. |
| End state | Persistent effects, terminal status and next-turn state | The registry lists end-phase handlers. Verify timing and applicability against the relevant original before quantitative use. |

Sources are docs/rules-index.md, shared/battle-phase-data.mjs, and the R1 certification. The general boundaries were checked against the original Compendium as documented in ACCEPTANCE.md. This is not certification of specialist rules. Source-dependent exceptions remain held. A transition must carry enough state to prevent a later event from altering an earlier committed decision.

## Controlled reference cases

All cases are abstract and have a two-step horizon. No real catalogue statistics are used.

| Case | Fixed policy and environment | Expected result | Purpose |
|---|---|---|---|
| independent | Two independent fair binary increments | P(0,1,2) = (1/4,1/2,1/4), mean 1, variance 1/2 | Check convolution and uncertainty |
| absorbing | A fair chance of entering an absorbing state at each step | P(0,1) = (1/4,3/4), mean 3/4, variance 3/16 | Check conditional transitions and terminal persistence |
| ordered | Add one then double, initial state zero | Final state 2 with probability one | Check order dependence |

The reference implementation and tests use exact fractions. Reversing the ordered case yields zero and must be tested separately. These cases validate mathematical machinery only.

## Validation and sensitivity plan

Before any catalogue experiment, freeze the source and rules revisions, eligibility decisions, initial state, objective, horizon, policy, environment, outcome measures and ordering. Compare matched conditions and vary one assumption at a time before testing interactions. Include deterministic limits, missing inputs, order reversal and absorbing outcomes. Keep fighter, flight and starship populations separate. Embarked assets require a documented accounting boundary.

For later sampled experiments, pre-register seeds, sample size or stopping rule, uncertainty interval and held-out cases. Verify small cases against exact results and report sensitivity and failed checks. No historical CP enters model fitting. There is no numerical acceptance threshold for game predictions yet, so simulation results cannot be certified from this protocol alone.

## Status

Schema and synthetic reference checks are implemented. Inventory membership is audited. The general sequence and initiative case were checked against the original as recorded in ACCEPTANCE.md. Detailed exception mapping and claim-level release of real catalogue inputs remain open. See the qualified acceptance decision.
