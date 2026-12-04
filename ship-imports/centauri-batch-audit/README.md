# Centauri engine-stage records — 4 December 2026

Ten starship records and disabled Sitara fighter record, with the 22 existing SVG assets. All 85 ship arcs now use the audited canonical hex-lane convention; original measured vector paths and prior alternatives retained. This is the chosen gameplay interpretation, not a claim that the PDF wedges literally measure those angles. No model files or fictitious model URLs. No ship is selectable or automaticCombatReady.

Engine review: https://github.com/Ford84/babylon5wars/pull/54 (commit 814753ac3501bc308d984d40c7eaa98bca077e0b). Historical source audit preserved in audit-report.json. The original source hash, damage partition and arc-vector checks are rerun in verification.json. Original pre-engine warnings are preserved for traceability; no per-hull runtime tests, full importer or production acceptance claimed. The source discrepancy for Darkner and Kutai shuttle tracks is retained. Sitara still needs integration with the runtime catalogue; model assignment deferred as requested.

Use `python verify.py '/path/to/centauri_official(2).zip'` to reproduce source validation. Before activation, complete actual importer/data-only registration and full per-hull regressions; model linkage is a separate stage.
