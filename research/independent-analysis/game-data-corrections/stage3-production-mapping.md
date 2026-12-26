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
