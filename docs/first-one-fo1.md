# FO1 — universal module separation

Baseline source: cfabdc461e5c87cc7fde11d309a5f39fb81f4c90. Scope: mechanical relocation only; FO2–FO9 remain separate. Sources: Second Edition Rules Compendium PDF pp232–233 (existing reviewed interpretation in rules-index.md). No new rule interpretation.

## Contract for Shadow and other capability consumers

- Import `advancedArmourPolicy`, `advancedTrackArmour`, `attachmentBlocked`, `advancedEMImmune` from `shared/advanced-armour.mjs`.
- Import `advancedSensorPolicy`, `sensorBypassesTechnology` from `shared/advanced-sensors.mjs`.
- Import technology identity, capability lookup and weapon origin from `shared/first-one-technology.mjs`. Do not infer capability from faction. Canonical maps and legacy aliases retain their existing precedence. Explicit weapon origin remains authoritative.
- The old exports in `vorlon-power.mjs` refer to the identical functions; old callers remain valid. Do not use the compatibility path in new generic code.
- These are pure rules functions: no dependency on hull registries, racial power modules, battle state or UI. No changes to arguments, results, error types, data, review receipts or persistence.
- Capacitor power, limited autonomy, Vorlon repair/hangar modifiers and Vorlon jump costs remain racial. `attachmentSectionsDestroyed` is a separate structural mount-survival helper, not an armour policy; it is outside this extraction.
- Ship/fighter damage, passive defences, grappling and electromagnetic resolution now use the universal imports. ELINT consumes the existing sensor adapter. Importer validation of Vorlon capacitor profiles remains racial; no new capabilities or Shadow hulls activated.

## Acceptance

FO1.1 baseline and targeted callers inventoried; FO1.2 six functions moved verbatim; FO1.3 existing generic consumers redirected; FO1.4 pinned ordinary/hybrid/First One and legacy compatibility fixtures plus module boundary checks. Existing focused regression and Consolidated merge gate must pass before merging. Record actual results from CI; no local checkout available. FO2/FO3 own all subsequent verified behaviour corrections (including origin and masking-device distinctions). Shadow work should adopt these contracts after FO1 merges; do not independently reimplement them. No production deployment required for this PR.
