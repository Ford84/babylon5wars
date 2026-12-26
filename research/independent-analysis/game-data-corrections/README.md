# Game Data Correction Programme — Stage 1: R1 discrepancy extraction

**Source:** Research Baseline v1.0 qualified certification (26 December 2026). **Scope:** extraction and triage only; no game data, historical CP, or valuation changed.

This is a faithful field-level inventory from [R1 differences](../certification/differences.jsonl), not a list of proven production errors. Use exact configuration IDs and field keys. The comparison's evidence and interpretation remain in [METHOD.md](../certification/METHOD.md), [armour.jsonl](../certification/armour.jsonl), [combat.jsonl](../certification/combat.jsonl) and [targets.jsonl](../certification/targets.jsonl). The original source PDFs are not redistributed. Earlier baseline gaps and rule exceptions are **not superseded** by this supplement.

## Inventory

- **101** distinct hull configurations with at least one new flag.
- **227** field-level flags: **7** armour, **13** directed firing arcs, **207** hit-chart sections.
- Armour: **four** Lupa drive readings are printed **4** versus effective **3**; **two** T'Lacran cargo A values are unmarked (effective zero); **one** Confederation Constellation tractor value is unmarked in the interim document (effective 3).
- Arcs: **13** mount discrepancies across six configurations; geometry and hex conventions must be adjudicated before changing gameplay.
- Hit charts: **192** sections have alternate target labels and **15** have different intervals. Neither category is automatically a production defect.

## Confirmed source/effective mismatch candidates (not yet authorised patches)

| Configuration ID | Field | Printed | Effective | Disposition |
|---|---|---:|---:|---|
| `centauri-lupa-escort-v2-2e-v4` | `armour/drive` | 4 | 3 | Verify exact production mapping and edition applicability |
| `centauri-lupa-matter-v2-2e-v4` | `armour/drive` | 4 | 3 | Verify exact production mapping and edition applicability |
| `centauri-lupa-particle-v2-2e-v4` | `armour/drive` | 4 | 3 | Verify exact production mapping and edition applicability |
| `centauri-lupa-plasma-v2-2e-v4` | `armour/drive` | 4 | 3 | Verify exact production mapping and edition applicability |

These four readings are directly supported by the source detail, but whether the effective **3** was an intentional variant requires an authority check before a production change. The other **223** flags are review/hold cases, not automatically correctable errors.

## Next-stage gates

1. Match every candidate to the actual production record and exact system/weapon/section key; distinguish shared templates from variants.
2. Independently check source authority, edition, errata and intentional campaign overrides; retain unknowns as unknowns.
3. Produce a per-record before/after patch proposal, with evidence, tests and rollback plan; do not change historical CP.
4. Apply only approved, proven changes in a separate production PR and run checks on GitHub, not locally.

**Stage 1 result:** R1 differences extracted and classified at field level. This is **not** a full audit of earlier R1 scalar, inventory, ammunition or rules exceptions, which must be imported separately before claiming exhaustive game-data correction coverage.
