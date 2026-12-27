# R3 source review

Reviewed the user's Second Edition Rules Compendium, SHA-256
3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3.
Page numbers refer to PDF pages. These are scoped observations, not exhaustive
validation of every special system.

| Topic | Source | Verified general observation | Open work |
|---|---|---|---|
| Readiness and cycle | p33 | Power and rate of fire affect readiness. Re-arming after shutdown and special cooldowns can affect timing. | Model individual exceptions and verify startup assumptions. |
| Defensive allocation and arcs | p34 | Defensive declarations limit subsequent use. Arc graphics determine eligible firing geometry, with special treatment for same-hex situations. | Inspect each relevant original arc graphic and verify geometry. |
| Accuracy and control | pp36–38 | Direction, target defence and applicable fire-control modifiers contribute to the hit calculation. | Independently verify all modifiers, edge cases and target categories. |
| Standard and raking | p42 | Standard uses one volley. Raking splits damage into separately located sub-volleys. | Validate all interactions and weapon-specific exceptions. |
| Piercing | p43 | The source specifies prerequisites and different resolution according to target structure. | Verify interactions and applicable exceptions before modelling. |
| Sustained | pp44–45 | Sustained fire has continuing effects and special armour handling. | Verify timing, loss conditions, resource costs and exceptions. |
| Flash and pulse | pp46–47 | These have distinct damage or hit procedures. | Validate full algorithms and interactions before use. |

The reviewed Primus and Vorchan card transcriptions and printed-damage
comparisons are documented in SOURCE-VALIDATION.md and PRIMUS-COMPARISON.md.
The original authority and field-review holds remain. This review does not
validate catalogue-wide performance, interception, all special effects or
representative cross-faction comparisons. Full R3 acceptance remains open.
