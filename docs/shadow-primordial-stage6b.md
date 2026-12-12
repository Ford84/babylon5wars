# Stage 6B — derived Primordial Shadow SCSs (review candidates)

Wars of the Ancients printed pp57–58 (PDF pp58–59) authorises 20% extra combat points, light-to-standard and standard-to-heavy Molecular Slicer replacement, +1 initiative, pilot protection and pain per 20 damage or destroyed tendril capacity. All four original PDFs were present in the supplied Shadow archive; their SHA-256 digests matched the base records. The native 4925 CP Battle Cruiser is unchanged.

| Candidate | CP | Initiative | Ancient extra power | Additional weapon demand | Derived extra power | Physical boxes |
|---|---:|---:|---:|---:|---:|---:|
| Patrol Cruiser | 1140 | 9 | 0 | 2 | -2 | 180 |
| Cruiser | 3300 | 3 | 0 | 4 | -4 | 233 |
| Carrier | 3600 | 3 | 3 | 4 | -1 | 256 |
| Dreadnought | 5100 | 3 | 0 | 8 | -8 | 343 |

Interpretation, not a printed new reactor specification: maintain reactor output and reduce the signed surplus by the increased weapon demand. Retain all damage tracks, mount arcs, original model associations and tendril geometry. Carrier and Dreadnought share their original 33% deployment families. Do not reapply upgrades to the native Battle Cruiser.

Each pending directory contains the independent JSON candidate, its review ledger, live SVG and outlined schematic SVG. The reconstruction script uses original source artwork and approved fonts, preserves unchanged positioned text and non-text vector geometry, and reflows only the changed datacard/weapon text. The existing physical slicer icon outlines are retained and must be compared to the new card during visual review; some compact heavy card lines have smaller text. These are reconstructed unofficial derived configurations, not separate printed originals.

Run node scripts/reconstruct-shadow-primordial-drafts.mjs --check and node --test tests/shadow-primordial.test.mjs. The source admission predicates match only the four derived identities and their exact base-derived mechanical records; arbitrary Shadow variants remain rejected. The test includes schema, geometry, power, tampering and ordinary importer preflight. No source-review receipt or activation evidence has been asserted; the original PDF remains outside Git.

Before registration: inspect the actual Chrome/WebKit live and static sheets, compare upgraded weapon symbols and text, confirm power interpretation and combat behaviour (including power allocation and Heavy Slicer admission), then copy the original PDF to source.pdf and a clean copy of ship-draft.json without importContractVersion to ship.json in each bundle. Provide a truthful source-review.json only after that review and run the normal source-reviewed importer. Run integrated acceptance and the consolidated merge gate. Do not publish, merge or enable until these steps pass.
