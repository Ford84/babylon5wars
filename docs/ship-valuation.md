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

## v0.9 in-game Starship Designer
Open **Starship Designer** in the authenticated battle lobby. The screen is lazy-loaded and reads the same reconciled reference registry and pricing API. The design is a separate client-side document (schemaVersion 1). Its operation log refers to authoritative template IDs rather than uploading arbitrary executable modules. Choose refit or reference-based original hull estimate, edit system durability and ratings, add/replace/remove permitted systems, set crew and optional rules, and price compatible fighters. The four views share the same live quote. An unmodified reference uses the exact published price; edited designs show a partial or provisional estimate with review blockers.

Save/restore is per account ID on this browser only. Export/import JSON supports portable drafts; import validates the document and recomputes the quote. Reset and changing reference discard unsaved edits. No server persistence, public sharing, new hit charts, geometry generation, arc placement, physical mass/space checks, production-price currency or fleet activation. Multi-bay layout changes are not implemented. The original SCS is presented only as an unchanged reference image; draft records intentionally have no authoritative artwork or hit charts and are never registered as selectable hulls. Optional rules must not duplicate hardware edits; scenario year defaults to 2260 and is editable. Percentage basis is explicit; rebuilt hardware quotes may be incomplete.

Files: `shared/ship-designer.mjs`, `src/ShipDesigner.jsx`, `src/ship-designer.css`, lobby entry in `src/main.jsx`. Tests: `node --test tests/ship-designer.test.mjs tests/ship-valuation.test.mjs`. Research-branch CI also runs asset audit, full test suite and Vite build. Browser acceptance and deployment are separate from code verification.

## v1.0 graphical SCS construction
Graphical SCS is the initial designer tab. Unmodified source damage rectangles retain exact PDF coordinates in a 612 × 792 point drawing. Drag, enter coordinates, nudge with keyboard arrows or buttons, edit armour/damage capacity/rating and reflow boxes into columns. New installations from Weapons And Systems receive a deterministic free-space placement when possible. The original sheet overlay is reference only. Page/track checks flag overlapping, out-of-page or unplaced damage squares; label fit and physical hull fit are not certified. Generated cells are 6.75 PDF points; automatic positions are not rules decisions. Layout-only edits do not change CP. Overrides are stored in the portable draft schema with backward compatibility; removing systems or undoing hardware edits reconciles stale IDs. Export a standalone print-friendly SVG or geometry JSON, both explicitly unapproved drafts, without original reference artwork. Neither output is a registered gameplay SCS. Browser acceptance uses the real local Worker routes and a private SQLite database. No server-side changes. Next: firing arcs and D20 hit charts, then engineering validation and approved activation.
