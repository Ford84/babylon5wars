# R6 regenerated ledger arithmetic review

Workspace maintenance removed earlier temporary files. The simulator was re-cloned at main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b and both seed 87 runs regenerated using the R6 ledger instrumentation. Head-on reached its three-turn cap with 50 actions. Mixed fleet finished in two turns with 372 actions.

The attack events extracted from those ledgers are preserved in attack-events.json. Run python3 verify-attacks.py attack-events.json to reproduce the following arithmetic checks.

| Scenario | Hit comparisons | Locked-on range calculations | Raw damage dice totals | Mismatches |
|---|---:|---:|---:|---:|
| Head-on | 28 | 28 | 21 | 0 |
| Mixed fleet | 66 | 66 | 49 | 0 |

Against Compendium PDF pp37–38, these checks compare the logged d20 result with the logged threshold and recalculate logged locked-on range penalties. They sum logged damage dice and bonuses, Compendium p39. They rely on logged weapon parameters and do not verify source applicability, correct target number composition, EW, arcs, readiness, interception or damage application. Two recorded critical checks also had roll plus modifier equal total, Compendium p61. Plasma accelerator +12 remains the documented R3 card versus generic text discrepancy.

Full state snapshots were regenerated locally but not persisted in this commit. Their digests include variable timing and differ from the previous run. The committed attack events provide reproducible inputs for the arithmetic review, not a complete event-sourcing record.

## Reassessment

Full R6 acceptance remains open. A complete independent adjudication of initial configuration, allocations, arcs, interception, location and armour resolution, critical timing and scenario breadth has not been performed. No complete source-backed outcome or CP calibration is certified.
