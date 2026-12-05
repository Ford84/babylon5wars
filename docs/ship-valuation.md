# Ship valuation engine v0.8 (research)
Read-only CP quotes; does not alter battle mechanics, fleet budgets or published costs. Not a credit/currency estimator.

Use Node 22 from the repository root. The pure model module accepts full standard-crew Centauri hardware records; the quote adapter resolves a reconciled published reference ID and the fighter catalogue. No third-party dependencies in the engine.

```js
import { quoteShip, quoteChurio, verifiedBase } from './shared/valuation-quote.mjs';
const base = verifiedBase('centauri-primus-v3-2e-sf').hull;
quoteShip({mode:'official',hullId:base.id});
quoteShip({mode:'new-hull',design:structuredClone(base)});
quoteShip({mode:'refit',hullId:base.id,design:structuredClone(base),
  percentageBasis:'original',enhancements:[{rule:'elite_crew'}],
  fighters:[{id:'centauri-sentri-v3-2e-sf',count:12}],year:2260});
quoteChurio();
```

Hardware records must represent the ship before optional improvements. Do not encode the same enhancement into both SCS hardware and the enhancement ledger. Refit percentage basis is explicit (original or rebuilt); the Churio examples preserve original base convention. Historical clauses use the separate historical model, not an absolute weapon price. Source status of Kitchen Sink rules is unofficial and requires opt-in. Dates checked if provided; direction grouping for thrusters requires confirmation. Fighter pricing is per fighter; mixed independent bays require further allocation review.

Output contains mode, unit CP, model features or deltas, itemised costs, warnings, issues, subtotalCP and totalCP. An incomplete quote has null totalCP, never a claim that unpriced capabilities are free. A provisional total is not approved for gameplay. Published quotes resolve only reconciled registry records. Unsupported technology, extrapolation, low support and zero coefficients require review; no independent external validation. Results from v0.7: 9.09% whole-hull MAPE, 11.40% major-conversion MAPE; v0.6 historical delta MAE 8.88 CP. These are internal family holdouts, not confidence intervals. No new calibration is performed. Arc, detailed manoeuvre and specialist effects are not independently priced. Official optional rules refer to 2E Compendium PDF pp152–159; unofficial security officer refers to Kitchen Sink PDF p238.

Run `node --test tests/ship-valuation.test.mjs`. The release artifact is an overlay for this repository, not a standalone game; it depends on existing hull/fighter modules. Main and production are untouched.
