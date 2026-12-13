# NPC participants — Stage 3 design and integration
Status: foundation only; stacked on Stage 2 (PR #346). Do not enable in production until all relationship and objective consumers have been reviewed.

## Scenario contract
- NPC controller policy (Passive or Basic Combat) is independent of its diplomacy.
- Relationships are public, reciprocal pairwise settings: hostile, neutral or allied. Missing pairs default to hostile for compatibility. Alliances are not transitive. Own fleet remains distinct from allied fleets: no transfer of private orders, SCS authority, command locks or ship ownership.
- Only an agreed, validated scenario may change this behaviour. The host can propose the public scenario at setup; agreement/locking of the scenario remains to be integrated.
- An NPC objective is assigned to a server-controlled participant and actual saved ship IDs, not a client-provided damage report. Protection/escort may reference its own or an explicitly allied ship; escape must reference its own ship.
- Proposed initial mission semantics: Protect a designated ship through the end of a specified turn; escort a designated ship to a selected destination hex while the assigned escort is within one hex; escape by reaching a designated destination hex. Withdrawal before achievement, destruction and capture by a non-allied fleet are failures. Outcomes latch. These are scenario conventions, not claimed published combat rules. Destination arrival does not automatically withdraw a ship.
- A neutral fleet is initially non-targetable by direct voluntary hostile actions, not immune to compulsory collisions, terrain or incidental damage. Dynamic changes of allegiance after provocation are deferred pending a rule decision.
- Objective results are separate from victory. Final scenario victory policy is not selected yet; retain the legacy last surviving owner rule until explicit alternative outcomes are reviewed.

## Implemented
shared/battle-ai-scenario.mjs provides the serialisable contract, validation, reciprocal relationship and hostility helpers, and pure objective-status evaluation from authoritative unit snapshots. tests/battle-ai.test.mjs covers the contract. The existing AI dependency rule selects this module and test.
No live setup form, persisted scenario, AI policy or combat rule has been modified by this foundation commit.

## Required before activation
1. Add an agreed scenario editor to the fleet setup with a diplomacy matrix for all existing participants and mission targets based on saved units; validate again at start, reject private/special trials until separately reviewed, and expose only public configuration and status.
2. Audit every hostile/friendly decision. In addition to battle-ai.mjs and battle-passive.mjs, cover conventional fire, EW allocation, ballistic launches, interception, fighter and shuttle orders, boarding, tractor/grappling, telepathy and specialist weapon targets. Ensure server validation rejects voluntary attacks on non-hostile fleets and allied support is never equivalent to own-ship authority. Keep indirect or compulsory effects as required by their actual rules.
3. Adapt NPC movement/target selection for protection, escort and escape using the existing validated commands and restricted observations. Do not leak other factions' private orders. Define behaviour when a neutral or allied NPC is the only surviving actor or when no hostile pairs remain.
4. Evaluate objectives at authoritative movement and end-turn checkpoints; persist latched results, journal transitions and expose status to all members. Define explicit alternative victory/draw policy before replacing the original victory rule.
5. Add integration tests for all three relationship types, illegal attacks by humans and AI, legal support, fighter and specialist effects, scenario persistence, objective success/failure, eliminated humans and two-sided legacy compatibility. Run consolidated CI and live browser testing.
