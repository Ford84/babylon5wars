# Batch 15 — executed source conversion

7 December 2026; preparation input commit b9c786fa9b52620ec87116ed63c536e513e1b955. Both original SOTM PDFs matched their source digests. Preparation ran locally using PyMuPDF 1.26.7 and the canonical import-scs.py reproduced from this branch. Both source bundles and static/editable SVG companions were generated successfully. The generated handoff is supplied separately as Narn-Batch-15-Generated.zip; source PDFs and generated bundles are not committed by this documentation change.

Independent rendered source overlay review and count, uniqueness, bounds, source digest, SVG viewBox and live SVG digest checks passed: Dag’Kur 222 hull, 16 shuttle, 160 ammunition cells; L’Karus 496 hull, 16 shuttle cells. Weapon arc checks passed for 8 and 10 mounts respectively. Static geometry retained. Generic local SVG rendering shows encoded Engravers glyphs as letters and imperfect title spacing; repository declares the intended fonts, but actual in-game rendering remains unverified. No source-review activation receipt issued yet.

L’Karus weapon cards match existing heavy and medium plasma cannon and light particle beam definitions. Dag’Kur has initial basic-missile ballistic profile support, but the Class-S catalogue record explicitly remains blocked by magazine critical battle hookup, selectable hull and UI acceptance. Eight distinct magazines preserved in source evidence; do not activate unsupported mechanics. Both generated records retain disabled flags.

Repository clone was unavailable (DNS resolution); canonical JS importer, integration tests and consolidated merge gate were not executed for these generated bundles. No registration, merge, deployment or model change occurred in this stage.

## Subsequent integration — 7 December 2026

GitHub Actions run 47835207062 completed successfully, including both canonical importer paths and focused registration assertions. Commit 6800a5fcf1037f12e79089fe4ff773a314aa6277 stores the actual JSON and SVG assets; L’Karus is enabled through the activation registry, while Dag’Kur remains in ship-imports-pending with all eight 20-round magazines preserved in ammunition-source.json. No runtime Dropbox dependency. Source PDFs remain outside Git.

Reconciliation run 47835986831 passed activation verification and the focused Batch 15 tests; merge commit 4585ec4276d56aca8481c5c7b7824cd93a925c9c integrates main cb489988aba1459ed8e3adaaa5316df1cd4ac2b9, retaining Minbari control/drive mechanics and Narn quarters exclusions. The consolidated PR gate and Cloudflare deployment are not yet verified. Actual in-game editable font rendering remains unverified.
