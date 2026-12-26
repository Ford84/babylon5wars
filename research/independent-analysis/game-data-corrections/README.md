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


## Stage 2 — Source authority and error classification (26 December 2026)

**Classification completed:** [stage2-authority-classification.jsonl](stage2-authority-classification.jsonl) contains exactly 227 field-level decisions, one per Stage 1 row, preserving original ID, field and source reading. It does **not** claim an independent visual reinspection of private source PDFs or identify any production patch as already approved. Stage 2 does not supersede unresolved R1 authority exceptions.

| Evidence category | Findings | Decision |
|---|---:|---|
| Lupa source/effective armour mismatch | 4 | Candidate: verify exact production mapping, edition and variant intent |
| Missing/unmarked source armour | 3 | Hold; missing is not zero |
| Directed arc geometry | 13 | Hold for hex convention, errata and mount mapping |
| Ordinary hit-chart target labels | 169 | Review generic family, subtype and routing equivalence |
| RP2 early-refit target labels | 11 | Hold release authority and early mount mapping |
| Historical Repair Team target labels | 11 | Hold refit-specific mapping; not AoG authority |
| Custom-version hit-chart target label | 1 | Retain custom source authority; check intended target |
| Campaign/custom hit-chart interval differences | 11 | Retain distinct version, not automatic correction |
| Published chart anomalies | 2 | Talvan overlap and Freedom parent gap; seek errata |
| Jastat/Jadul routing differences | 2 | Hold for primary-hit routing rules |
| **Total** | **227** | **No production patches authorised** |

The 192 label discrepancies comprise 169 ordinary + 11 RP2 + 11 HRT + 1 custom. The 15 interval discrepancies comprise 11 version-specific + 2 source anomalies + 2 routing differences. The four Lupa ratings are **observed differences**, not proven mistakes in a runtime edition. No stage-2 row is asserted to be a confirmed gameplay bug without production mapping and authoritative rule adjudication.

### Authority precedence

1. Identify the exact SCS publication, revision and intended playable variant. Distinguish publisher release from Historical Repair Team and unconfirmed RP2 material.
2. A campaign or custom revision is governed by its authorised design, not automatically by its parent printed sheet.
3. Compare printed, imported and effective values independently; an unlabeled badge or absent value does not mean zero.
4. Interpret weapon arc glyphs and hit-chart labels under the appropriate game rules and errata before modifying a mechanic.
5. Keep historical CP, valuation work, production code and campaign condition records untouched during classification.

### Outstanding requirements for Stage 3

Locate and inspect exact production records for the four Lupa candidates and then all other adjudicated cases; prove the source revision applies, record the proposed old/new value and affected tests, and create separate production PRs only for independently justified corrections. The earlier baseline scalar, ammunition, inventory and special-rule exceptions are not included in these 227 field-level flags and need a separate ingestion pass before claiming complete production-data coverage.
