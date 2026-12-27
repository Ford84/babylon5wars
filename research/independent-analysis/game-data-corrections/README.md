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

## Stage 3C — Independent source adjudication, 27 December 2026

[Field decisions](stage3c-source-adjudication.jsonl) cover all 227 Stage 3B findings. Five were previously verified. The remaining 222 were examined against the accessible originals and the live registry. Source files are identified by Drive ID, page and SHA-256. Private PDFs are not committed.

| Outcome for the remaining 222 | Findings |
|---|---:|
| Printed labels and runtime target families agree | 177 |
| Edition or refit notes explain the difference | 6 |
| Custom revision retained against its parent sheet | 9 |
| Lupa drive armour differs from the printed badge | 4 |
| Shaded sectors differ from runtime angles | 9 |
| Legacy aft chart is inaccessible in normal base selection | 2 |
| Printed target label confirmed, physical routing unresolved | 2 |
| Armour value unmarked or unavailable | 3 |
| Parent Freedom chart has an unassigned roll | 1 |
| Custom or parent source unavailable for independent verification | 9 |
| **Total** | **222** |

The 177 label decisions compare the flagged rolls with the printed labels, live chart tokens and actual candidate systems. Generic labels may refer to a local subtype. These decisions establish the examined target-family equivalence, without certifying every rule for that system.

The four Lupa proposals are in [stage3c-correction-proposals.jsonl](stage3c-correction-proposals.jsonl). Each specifies the exact runtime and import paths, selector and 3 → 4 change. They correspond to the existing draft [PR 468](https://github.com/Ford84/babylon5wars/pull/468). No production changes were made in this research pass.

For G'Karith, Thentus, Heavy Thentus, Sheganna and the Kendari 1966 pair, the vector sectors and runtime arcs differ. The recorded measurements retain the source geometry and current mount settings. The ten-degree comparison is a screening tolerance. The intended hex-boundary convention still needs authority before changing gameplay. The shared Kendari glyph is associated with both mounts using the documented callout.

For Ja'Stat and Ja'Dul, the printed section and primary tables differ. The legacy `aft` chart is not among the legal base sections and the runtime rejects a forced aft selection. The two findings therefore do not justify an active gameplay patch. The source and runtime evidence for the Dux combined label is retained for routing review. The Freedom parent prints no result for 18, so no value was invented.

The interim Confederation sheet and Federation parent PDF were not available in the accessible original set. The nine dependent findings remain unverified. The Confederation design is distinct from its Federation parent. Unmarked armour remains an assumption. The custom Churio and Freedom revisions remain protected from parent-sheet reversions.

### Reproduction

The scripts in `research/independent-analysis/scripts/stage3c/` export the live hull and target routing, verify the original PDF hashes, extract positional text and shaded vectors, and produce the decisions and proposals. Supply the private originals as `DRIVE_ID.pdf` in a private directory. Install PyMuPDF, NumPy and SciPy, and use Node.js with the repository dependencies available.

```sh
STAGE3_SOURCES=/private/originals STAGE3_WORK=/private/stage3-work \
  sh research/independent-analysis/scripts/stage3c/run.sh
```

The runner writes the two Stage 3C output files in the correction directory. Source layout extraction and lexical equivalence rules remain fallible. The script records unresolved cases rather than assigning missing source values. The four Lupa badge crops and the available shaded-sector crops were also inspected visually. Historical CP, production data and R2 remain unchanged.
