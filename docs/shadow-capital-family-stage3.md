# Shadow capital family — Stage 3 source and carrier preparation

Base: Stage 2 merge 0d3189df05bfef613efc600373d8700dd7e6a909. Reopened the three exact Ships of the Fleet Version 2: 2E/SF p1 PDFs in the supplied Shadows archive and rendered each page. Reopened Compendium PDF pp84–86 (slicer and vortex), pp236–243 (Shadow rules and Fighter Bomb). Original PDF bytes remain local; SHA-256 and source coordinates recorded in each stage3-layout.json. Existing Cruiser source-layout-review.json is retained unchanged and its 233 coordinates independently matched within 0.005 pt.

| Ship | CP | Structure | All physical boxes | Tendrils | Fighter capacity | Bio-Drive output | Limited |
|---|---:|---:|---:|---:|---:|---:|---:|
| Cruiser | 2750 | 40 | 233 | 20 | 6 | 18 | — |
| Carrier | 3000 | 50 | 256 | 20 | 24 | 18 | 33% |
| Dreadnought | 4250 | 72 | 343 | 20 | 12 | 24 | 33% |

All 832 square cells and 60 tendril rectangles extracted directly from original vector quads, grouped by visible physical icon, with sorted origin SHA-256s reproduced against the transcribed data. All use Ancient, advanced armour/sensors, atmospheric, phasing, primary-only hit location and pilot reroll. Cruiser and Carrier have 160 diffuser capacity per side, discharge 15; Dreadnought has 230 per side, discharge 25. Carrier prints +3 extra power, Dreadnought prints 3/2 turn cost and 1/2 delay. Source arcs use shaded seven-hex diagram radial endpoints quantised to 30° lanes: forward 300–60 for single slicer and hangars; Cruiser vortex forward; Dreadnought left and right slicer/vortex mounts respectively 240–0 and 0–120. Carrier has no vortex. Preserve source 33% restriction without inventing a combined family rule. Dreadnought diamond 5 below reactor recorded as printed nearby value; power association still needs confirmation.

The converter produces disabled source-only schema-shaped candidates for carrier integration tests. These are not ship.json bundles, source-review receipts, registered hulls, or source acceptance approval. No existing activation allowlist or ship/weapon catalogue changed. New tests exercise source-mapped carrier capacity, individual essence cost, full complement launch, recovery delay, loss and linked structure, source arcs and original geometry, plus standard slicer pools and explicit vortex 20/24 discrepancy. They exercise existing core ledger helpers, not registered full battle or browser scenarios. Source artwork still needs exact project-font restoration and visual acceptance; do not substitute an unreviewed SVG or copy an unrelated hull's track.

## Remaining release gates
- Complete ordinary source bundles, source-locked structural admission, and original PDF independent review. Resolve Dreadnought power diamond association.
- Standard slicer and Vortex Disruptor remain staged in the shared weapon catalogue; integrate/test executable card routing (vortex targets jump points only; Compendium 20 vs printed card 24 must remain explicit). No unsupported ordinary ship fire.
- Verify source-specific carrier launches and recoveries in actual registered battle and fleet purchasing, including 24 essences and limited deployment. Medium Fighter stays disabled until reviewed carrier(s) are operational.
- Cruiser existing model size 100% can be reviewed; Carrier and Dreadnought need explicit approved model/family scale assignments or use optional non-model presentation, never infer size from ramming or borrowed geometry.
- Keep phasing combined-dimensional and purchased-thrust limitations. Automatic fighter diffuser discharge and random-system overflow remain provisional from Stage 2.

Local Git checkout failed DNS resolution; source geometry verification executed locally and repository changes authored through connector. New Node tests and consolidated scoped regression are requested on the draft PR; no local full-repository execution, merge, deployment or activation claimed.
