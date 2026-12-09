# AI battle simulation and balancing

The simulator is offline and executes the same production policy and command validation as Basic Combat AI, using the existing isolated executeResearchStep hook. It does not access accounts, D1 or production. Each step selects the current required actor, with a reproducible seeded die and independent target memory. No custom research-policy override is passed.

## Running
- npm run test:ai — focused deterministic combat regression; logs JSON measurements.
- npm run simulate:ai -- head-on pursuit rear-facing --seeds=1,42,87
- npm run simulate:ai -- stationary --opponent=passive --seeds=1,42,87
- npm run simulate:ai -- carrier vorlon mixed-fleet --seeds=42
- npm run simulate:ai -- large-fleet --seeds=42 --turns=2
- npm run simulate:ai — all eleven scenarios, three seeds; longer offline diagnostic.
- Optional --turns=N and --actions=N limit work. A battle reaching the limit is not reported as a win.

## Interpreting the measurements
Use paired seeds and mirror sides for controlled comparisons; initiative and dice consumption can diverge when policies differ. The stationary scenario starts both ships at zero speed (it does not disable movement). Count actual weapons_fired events, not intended attacks; fighter launches are separate from ship shots. Damage marked is the net increase in marked boxes on the receiving side, not cumulative damage dealt, and can be reduced by repair. Raw damage is before armour and other adjudication. Overshoot is a proxy for moving at least two hexes away after closing inside preferred range during the same turn; deliberate manoeuvres can also count. Closest approach is sampled at command endpoints, not an exact path intersection. Timing uses Node wall-clock, not Cloudflare CPU metering. Do not infer Worker latency or quota from this benchmark. Compare p95/max timing, command count, withdrawals, turns without firing and error context.

## Balancing procedure
Record exact revision, scenario, seed, sides, turn limit and policy parameters. First fix command errors, non-progress and off-board live units. Then compare passive and basic, symmetric matchups, role matchups and large fleets. Inspect journal reasons for tactical changes; change only a small number of weights at once and rerun the same seeds plus held-out seeds. Do not treat differences from one seed as a balance conclusion. No tabletop stats or rule changes are part of balancing. Stage 8 implementation is not release certification: require the consolidated gate, dependency reconciliation, representative full games and Worker/browser checks before deployment.

Initial candidate weights remain those in Stages 5–7 until actual run evidence supports a change.
