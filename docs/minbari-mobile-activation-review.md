# Mobile Minbari fleet — revision acceptance review

Reviewed 6 December 2026 against main `6e7f5ca23427d30275279830ac32a4d7724aacde`. Each independently dispatched workflow succeeded with 1516 passing tests, no failures, actual live SCS, model viewer and tactical acceptance; every run recorded dependency fingerprint `024e42a96c29fd7cea3824b3326e8a66b38da3a574af0d01de390920482cdbbd`. Source PDF hashes checked against supplied archive and all six screenshot bundles inspected. Candidate fingerprints from main run 47690233972, job 146210868973. No source records or assets altered by this promotion.

| Hull | CP | Ship boxes | Flyer boxes | Mounts | Acceptance run | Job | Model reuse |
|---|---:|---:|---:|---:|---:|---:|---|
| Esharan Anti-Fighter Frigate | 800 | 474 | 32 | 13 | 47690495324 | 146211617376 | Tinashi (inferred variant reuse) |
| Retlata Transport | 600 | 518 | 64 | 11 | 47690520391 | 146211696344 | Rolentha (inferred Rogata-family reuse) |
| Rogata Tug | 650 | 436 | 32 | 11 | 47690541953 | 146211768549 | Rolentha Combat Tug (owner-requested reuse) |
| Shargoti Battlecruiser | 2500 | 1090 | 96 | 33 | 47690561194 | 146211834008 | Sharlin (owner-requested reuse) |
| Torotha Assault Frigate | 550 | 238 | 32 | 7 | 47690580613 | 146211898292 | Tradana (inferred reuse; native footprint is large for a medium ship) |
| Troligan Armoured Cruiser | 950 | 542 | 32 | 14 | 47690600047 | 146211958765 | Trolata (owner-requested reuse) |

Review limits: lower sheet outside initial desktop screenshot; all coordinates tested by browser. Three inferred model assignments (Esharan, Retlata, Torotha) remain provisional visual substitutes, distinct from three owner-requested assignments. Native tactical scale retained (Torotha/Tradana notably large relative to Sharlin); no scale recalibration. No claim of exhaustive independent verification of every printed arc or unimplemented specialist rule. Existing limitations in PR #115 remain. OSAT and starbase deliberately omitted. The metadata-only PR must pass authenticated promotion verification, fleet selection, deployment constraints, asset/registry validation and release build before merge. Deployment remains separate.
