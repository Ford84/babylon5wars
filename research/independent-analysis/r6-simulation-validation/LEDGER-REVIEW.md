# R6 complete state capture and initial attack checks

At simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b, an instrumented copy of scripts/ai-battle-simulation.mjs captured initial state, every die call, every action journal and resulting state. Seed 87 and a three-turn cap were used. The head-on battle reached the cap after three turns and 50 actions. The mixed-fleet battle finished after two turns and 372 actions.

| Scenario | Journal events | Die calls | Recorded attacks checked | Hit threshold mismatches |
|---|---:|---:|---:|---:|
| Head-on | 169 | 104 | 28 | 0 |
| Mixed fleet | 887 | 248 | 66 | 0 |

For recorded numeric attacks, each hit flag equals the rule that a d20 roll at or below the recorded threshold hits. This tests the final comparison, not the derivation of the threshold, applicability of modifiers or arc legality. The prior reviewed Primus attack is documented in EVENT-REVIEW.md. Plasma accelerator printed damage remains subject to the R3 source discrepancy and must not be silently resolved.

Original ledger files were generated locally under /tmp/r6-head-on-ledger.json and /tmp/r6-mixed-fleet-ledger.json. They were not committed due to size. Their SHA-256 digests at capture were 3b43c610c6fb980b9ea7758e64c1b3a5cfd2de0969b2af372fb0b4603809653e and e92745c908d1140bcd82cd52eb728d76e059cef7e523e8d59c32e5f367530903. Timing in the result object prevents byte-identical reproduction. The instrumentation patch is included for inspection and regeneration. Use a clean checkout of the specified revision, apply the patch to create scripts/r6-ledger-temp.mjs, then call simulateBattle for each named scenario and write globalThis.__r6Ledger. The capture contains internal game state and is research output, not a production change.

## Acceptance reassessment

Full acceptance remains open. Remaining work is to persist or regenerate the ledgers, independently check initial configurations, declarations, EW, firing arcs, readiness, intercept eligibility, damage allocation, criticals and timing against the published sources, adjudicate all mismatches and broaden scenario sensitivity. Two cases and 94 hit comparisons do not establish whole-game correctness or balance. No CP calibration is authorised.
