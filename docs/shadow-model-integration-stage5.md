# Shadow Stage 5 — model integration and visual acceptance candidate

Base: 53ddf8d0f3ba9d7252d0aad38186be5cf829254d, merged Stage 4. Model association and display only. No rules, movement, points, weapon, damage, activation manifest, original SCS image or model bytes changed.

## Source and model decision

Reopened the original Ships of the Fleet Version 2: 2E/SF page 1 PDFs from shadows.zip. Rendered all three pages together and compared their top-left ship images. PyMuPDF get_image_info(hashes=True,xrefs=True) identifies the same 1440×1080 embedded ship image (decoded-pixel MD5 e5d41c74cd210e08fbcda113b193d280, xref 10) in all three sheets. Carrier and Cruiser place it at the same extent, Dreadnought prints it larger. Source PDF SHA-256s remain the exact Stage 3 receipts. This demonstrates a shared published visual representation, not that the vessels have identical physical geometry or a specified length.

Use the already registered Cruiser model /models/ships/shadow-cruiser.glb.gz, SHA-256 2d4378780b3357f73a9848ebbea4a66a5d477f30e18c888279e8427f20b608d3, as the explicit shared visual proxy for the Carrier and Dreadnought. Retain the prepared asset orientation (zero Euler rotation and zero additional yaw); do not repurpose the stacked Double Cruiser or Battle Cruiser models. No new geometry or texture claimed.

| Hull | Effective visual percentage (Sharlin = 100%) | Tactical extent | Viewer extent |
|---|---:|---:|---:|
| Cruiser | 100 | 17.5 | 35 |
| Carrier | 100 | 17.5 | 35 |
| Dreadnought | 187.5 | 32.8125 | 65.625 |

Carrier uses existing standard cruiser/carrier category (80% × 1.25); Dreadnought uses existing battleship/dreadnought category (150% × 1.25). New explicit Stage 5 display choices made under the requested model-integration task; not physical dimensions or ramming-derived sizes. Unknown Shadow hulls continue to require independent review. Existing sizes unchanged.

Runtime and registered archival ship records updated together; source-reviewed evidence is unchanged because model-only fields are excluded from sourceReviewFingerprint. Explicit reuse mappings allow shared mesh without declaring historical refits. The former sheetless Cruiser preview is superseded by its registered hull; all three selectable capital ships have distinct viewer IDs and their own static/live SCSs. Preserve all previous fighter and destroyer associations and six-slot fighter display.

Focused checks assert exact model receipt and GLB structure, no external dependencies, unchanged source-reviewed activation, archive/runtime parity, all six logical headings, explicit model size in tactical and viewer paths, no duplicate Cruiser preview, distinct SCSs, existing fighter slots and no unintended size inheritance. No gameplay change or re-import. Actual WebGL visual inspection is separate; do not claim it until observed. No new model assets imported. CI consolidated gate required before merge. No deployment claimed.

## Stage 13 user correction
Dreadnought and Primordial Dreadnought now resolve the registered Double Cruiser asset in tactical and preview presentation; the Carrier retains the Cruiser asset. The original SCS, source archive, activation receipt and previously approved Dreadnought sizing are unchanged. The original Cruiser-based presentation was superseded by the owner's explicit instruction.

## Owner sizing revision — 13 December 2026
The earlier Dreadnought 187.5% size is superseded by 100% (17.5 map / 35 viewer), matching the standard Cruiser and retaining the existing fused Double Cruiser mesh. Patrol Cruiser is 80% (14 / 28); Battle Cruiser is 200% (35 / 70); Carrier is 125% (21.875 / 43.75), retaining the Cruiser mesh and reflecting 50 versus 40 structure points and a 24-fighter complement. Primordial variants retain their respective hull sizes. Cruiser, Scout/Destroyer, Fighter and Outpost remain unchanged. No asset bytes, SCS data or combat mechanics are changed.

## Shared Cruiser model consolidation — PR #342
The Patrol (formerly baked at 70%) and Battle Cruiser (formerly baked at 150%) now use the unchanged standard Cruiser file, with catalogue sizing still 80% and 200%. Carrier remains 125%. Dreadnought and Primordial Dreadnought assemble two shared scene instances before normalisation: translations (0, ±8.268714904785156, 0), opposing quaternion (0, 0, 1, 4.371138828673793e-8). The asset cache is still keyed by URL/format/decoder, not ship class; clones share leased geometry and materials. The three old import receipts are retained in model-imports.json consolidations, and the merge gate checks original binary receipt, scaled positions, identical normals/UVs/indices/textures/materials and exact scene transforms against the PR base. Source records, SCS, ship IDs and game mechanics are unchanged. The four remaining physical Shadow assets total 15,929,895 bytes; 17,863,141 bytes removed (52.9%). Visual inspection and consolidated CI must pass before merge; not a deployment claim.
