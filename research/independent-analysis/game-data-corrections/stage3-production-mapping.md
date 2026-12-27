# Stage 3 — Production mapping and correction preparation

Started 26 December 2026. Research-only; **no production changes authorised or applied**. Stage 2 remains the source of classification decisions; R2 and historical CP remain untouched.

## Lupa candidates

Four production hull definitions and four live SCS modules have been located. All identify **Agents of Gaming — Variants-4**, **Version 2: 2E/V4**, page 1, archive member `Variants-4/centauri lupa attack boats.pdf`, SHA-256 `db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782`. This is **repository metadata**, not independent reinspection of the private PDF.

| Variant | Runtime SCS drive key | Observed | Candidate | Status |
|---|---|---:|---:|---|
| escort | `shared/ships/centauri/centauri-lupa-escort-v2-2e-v4-scs.mjs` → component `id: drive`, `armour` | 3 | 4 | Hold pending authority check |
| matter | `shared/ships/centauri/centauri-lupa-matter-v2-2e-v4-scs.mjs` → component `id: drive`, `armour` | 3 | 4 | Hold pending authority check |
| particle | `shared/ships/centauri/centauri-lupa-particle-v2-2e-v4-scs.mjs` → component `id: drive`, `armour` | 3 | 4 | Hold pending authority check |
| plasma | `shared/ships/centauri/centauri-lupa-plasma-v2-2e-v4-scs.mjs` → component `id: drive`, `armour` | 3 | 4 | Hold pending authority check |

Each drive component is in the primary section and contains eight damage boxes. Full exact file paths, source metadata and proposed before/after are in [stage3-lupa-production-mapping.jsonl](stage3-lupa-production-mapping.jsonl).

## Required gates before a correction PR

1. Reinspect the identified original PDF page, confirm the printed 4 for **each** variant and check errata or later authoritative revisions; confirm the intended 2E/V4 playable variant. A matching hash in metadata alone is insufficient.
2. Trace the live hull registry and runtime use of `scs.components[id=drive].armour`; inspect `ship-imports/<id>/ship.json` and any other generated or duplicated effective values to avoid an inconsistent patch.
3. Propose a minimal change of **drive armour 3 → 4 only**, with unchanged drive boxes, weapon mount armour, arcs, hit charts, CP, historical fleet condition and identifiers. Confirm whether import source records also need synchronisation.
4. Add focused assertions for all four variants, armour mitigation and SCS rendering; verify no accidental changes to weapon mount armour or persistence. Execute checks on **GitHub Actions only**.
5. Open a separate production PR only after authority and runtime mapping are demonstrated. Record exact diff, rollback and evidence. Never bulk-apply the other 223 flags.

**Stage 3 status:** four Lupa production SCS mappings identified and candidate before/after prepared; source authority, runtime trace, test design implementation and remaining 223 findings are not yet completed. **No claim of Stage 3 final acceptance.**

## Stage 3 expanded mapping — 27 December 2026

The complete 227-finding register is now committed as [stage3-all-findings-production-register.jsonl](stage3-all-findings-production-register.jsonl). It retains each source reading, Stage 2 classification, exact finding field, matching production hull, SCS module and import JSON when an exact ID match exists, and an explicit **not authorised** production status.

- **205/227** findings have an exact matching production hull path in the research-branch repository tree.
- **22/227** findings lack an exact matching production hull path. These span eight identifiers: `centauri-primus-varla-prido`, `centauri-mograth-churio`, `centauri-ventrus-v1-2e-v6`, `centauri-ventrus-v1-2e-v6-2007`, `civilian-passenger-liner-v1-2e-rpp`, `centauri-kendari-v3-2e-wcr`, `centauri-kendari-v3-2e-wcr-1966`, `federation-constellation-v4-2e-st`. These are **unmapped**, not assumed absent from the simulator; aliases and manually defined hulls require separate investigation.
- Stage 2 categories: 169 target-label semantics, 11 early refit labels, 11 historical refit labels, 11 intentional/custom version interval differences, 4 source/effective mismatches (Lupa), 13 arc geometry interpretations, 2 printed chart anomalies, 2 routing semantics, 3 missing source armour values, and 1 custom target label.
- A matching hull file is a **path mapping only**: no per-record authority adjudication, effective hit-chart semantic equivalence or before/after gameplay correction is implied.

### Lupa correction status

Production correction proposal [PR #468](https://github.com/Ford84/babylon5wars/pull/468) changes the four Lupa drive-armour values from 3 to 4 in the SCS modules and import records, with a focused GitHub-only test. The original PDF is accessible in connected Drive; extracted PDF text confirms the publication and numerals but does not retain graphical placement. The PR therefore remains a draft pending visual authority review and CI. No Lupa change is merged by this research update.

### Acceptance decision

**Stage 3 production mapping is substantially populated but NOT certified complete.** Exact paths remain unresolved for 22 findings; independent source-authority adjudication and concrete before/after proposals are still required for the remaining discrepancies. No unsupported mass corrections should be applied. R2 remains untouched.
