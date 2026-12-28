# R6 representative extended runs and acceptance reassessment

## Scope

At simulator main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b, head-on and mixed-fleet scenarios were run with seeds 1–10 and turn limits four and twelve. The longer runs were restarted with the same seeds. The committed results omit timing fields. Reproduce with node scripts/ai-battle-simulation.mjs head-on mixed-fleet --seeds=1,2,3,4,5,6,7,8,9,10 --turns=12.

## Results

| Scenario | Runs | Finished | Red wins | Blue wins | Finished without winner | Turn limit |
|---|---:|---:|---:|---:|---:|---:|
| Head-on | 10 | 6 | 2 | 4 | 0 | 4 |
| Mixed fleet | 10 | 10 | 1 | 5 | 4 | 0 |

All 20 runs completed without reported command errors or off-board live units. The four mixed-fleet finished-without-winner records show both sides destroyed, with no withdrawals. Turn-limited battles are censored observations, not losses or draws. Ten deterministic seeds do not justify a balance conclusion or a calibrated CP value.

## Existing source evidence

Earlier R6 work compared recorded Primus and Vorchan weapon sectors and card fields, 64 guided rolls against printed hit charts, a Vorlon plasma damage and repair example, and controlled conventional and ballistic defence examples. Those source-backed checks are scoped to the reviewed events. The Vorchan v3 sheet's printed full-charge 4d10+12 is used for that configuration. The full cross-faction state histories and all specialist interactions remain incompletely adjudicated.

## Decision

Full R6 acceptance remains open. The simulator can generate reproducible observations and the extended study provides more outcome data. The present evidence does not establish source correctness of every relevant cross-faction interaction or an empirically validated general model. The R7 calibration protocol may be designed against these results, but numerical calibration should not treat unverified simulator outcomes as established equivalence. R1–R5 qualifications remain. No production data or historical Combat Points were modified.
