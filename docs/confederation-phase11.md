# Confederation Phase 11 — integration status

This is an incomplete integration. No Confederation ship, fighter or weapon is enabled for combat. The Phase 10 transcription in `research/confederation/phase10-baseline.json` is research data and is not a runtime catalogue.

## Authority and review

The Phase 9 compendium is the designer-approved interpretation. Phase 10 reconciles the source data and retains unresolved specifications. The Phase 11 offline package contains partial contracts and explicitly leaves host integration outstanding. Its tests alone cannot establish simulator compatibility.

The source documents reviewed for this change were the Second Edition Rules Compendium, Agents of Gaming Kitchen Sink, the supplied Confederation design and weapon tables, and the STW Conversion Rules Guide v2.5.2. The review covered the following selected clauses.

| Subject | Source and decision |
| --- | --- |
| Regenerative shields | STW §§2.2.1–2.2.8 and Phase 9 §6. Confederation absorption is a separate designer rule. Special interactions with First Ones, energy drain and ramming still require verification before live use. |
| Warp | STW §2.3 and Phase 9 §3. Confederation permits hyperspace departure and independent jump and warp timers. The standalone state machine takes externally supplied rolls. Departure timing, failure boundaries and reactor consequences require integration review. |
| Ablative reserves | Phase 9 §7 and the supplied design decisions. Section reserves follow applicable armour, with internal damage bypassing them. The shared ship damage path supports explicit reserve configuration. |
| Combined classes | Phase 9 §9 and the supplied weapon table. Class properties are retained and adaptive protection uses the lowest constituent allocation. Full firing-mode and special-weapon coverage remains outstanding. |

Source SHA-256 values for the reviewed copies

- Second Edition Rules Compendium: `3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3`
- Kitchen Sink: `5d233f73b3a1aff701d9d157417ab29ced8080d887e5aad25b4e8c7b2ed7faf2`
- [STW guide](https://planetside.firenebula.com/startrek/resources/strulesv252.pdf): `5029c1d87e8e7221b32a99e444057ac12605764632469273faf55e5da9f5deb4`
- Confederation weapon table: `c5c2697b7a45a48055f0ff7ca04ce59393d743234152eb564128e1b6a6f8b8f8`
- Confederation design notes: `a71dcd5ba6198ce866f92b57411051a21327dda54cfca2d7186461ccc25fdac5`

This is a selected source review. A complete clause-level audit of inherited procedures remains outstanding.

## Implemented and outstanding

- Shared damage handling consumes explicitly configured section reserves after armour. Section destruction discards the reserve. Combined classification metadata and adaptive allocation are shared with existing mechanics.
- Regenerative shield and warp modules expose deterministic calculations. Live power, movement, departure, critical and damage events do not yet invoke these modules. No hull has been given these capabilities.
- Approved Phase 10 corrections, including linked power and SWAC sensor distinctions, remain in the research baseline. Missing points, locations and equipment details remain unresolved.
- The Phase 11 package's remaining work includes registration and event adapters, impulse allocation and warp timers, conventional and regenerative shield routing, fighter state and repair, linked and sustained firing, interception modes, ionic and EM effects, ballistic stocks and spillover, EW and AEGIS, boarding and replenishment, and critical execution. These need source-backed integration and focused tests before any activation.

## Verification

Run the focused tests with `node --test tests/confederation-*.test.mjs tests/warp-drive.test.mjs` and the existing CI planning tests. The focused regression run also covered shared damage, movement, shields, firing, interception, fighters, White Star and Vorlon defences. The offline package's 38 tests passed separately.

A Vite build completed in a sparse checkout. Assets outside the checkout were unresolved at build time, so a complete asset build and the repository's required merge checks remain necessary. No deployment or activation was performed.
