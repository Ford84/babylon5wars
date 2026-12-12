# Stage 6B — derived Primordial Shadow SCSs (source-reviewed registration)

Wars of the Ancients printed pp57–58 (PDF pp58–59) authorises 20% extra combat points, light-to-standard and standard-to-heavy Molecular Slicer replacement, +1 initiative, pilot protection and pain per 20 damage or destroyed tendril capacity. All four original PDFs were present in the supplied Shadow archive; their SHA-256 digests matched the base records. The native 4925 CP Battle Cruiser is unchanged.

| Candidate | CP | Initiative | Ancient extra power | Additional weapon demand | Derived extra power | Physical boxes |
|---|---:|---:|---:|---:|---:|---:|
| Patrol Cruiser | 1140 | 9 | 0 | 2 | 0 | 180 |
| Cruiser | 3300 | 3 | 0 | 4 | 0 | 233 |
| Carrier | 3600 | 3 | 3 | 4 | 3 | 256 |
| Dreadnought | 5100 | 3 | 0 | 8 | 0 | 343 |

Project-owner rule (12 December 2026): added or replacement weapons receive sufficient generation to operate; preserve the source hull's signed extra power unless the publication explicitly states a different value. This supersedes the earlier unchanged-output interpretation; no new printed reactor statistic is claimed. Retain all damage tracks, mount arcs, original model associations and tendril geometry. Carrier and Dreadnought share their original 33% deployment families. Do not reapply upgrades to the native Battle Cruiser.

Each pending directory contains the independent JSON candidate, its review ledger, live SVG and outlined schematic SVG. The reconstruction script uses original source artwork and approved fonts, preserves unchanged positioned text and non-text vector geometry, and reflows only the changed datacard/weapon text. The existing physical slicer icon outlines are retained and must be compared to the new card during visual review; some compact heavy card lines have smaller text. These are reconstructed unofficial derived configurations, not separate printed originals.

## Source-reviewed registration

The draft acceptance run 49020049910 on commit 618f1e7 passed all 1,198 regression tests, both browser engines for all four sheets, dimensional combat, AI, tactical and consolidated checks. During registration the original PDFs were reopened and hashed again; original font tables were inspected (all six faces unembedded); the full static and visible live render captures were downloaded and visually compared to the four original sheets. The original weapon symbol outline is retained intentionally, identified by the revised icon legend and weapon data card. The live screenshots show the existing scroll viewport/toolbar masking the sheet edges; the static screenshots show the full sheet. No new geometry or reactor damage rating was invented.

Four independent archive records, generated modules, public live and schematic assets, source-reviewed receipts, six-font review entries and activation manifest entries are proposed atomically in the registration commit. Raw source remains disabled as required; availability is projected by the normal source-review registry. Existing models and native Battle Cruiser are unchanged. The direct GitHub connection was unavailable in the local PDF-review environment, so the normal importer output was reproduced using the repository's actual serializer, prior successful ordinary importer preflight, local PDF digests, and the identical source-review fingerprint algorithm. The original PDF bytes remain local; the CLI --apply was not invoked. The integrated registry, archive and fingerprint checks must confirm the generated output.

The registered fixture now tests actual public assets with no injected draft hull or intercepted file. Production-policy AI scenarios and actual fleet validation cover all four IDs. Pending fresh integrated CI on the registration revision; no main merge or deployment claimed. Telepathy scenarios and optional enhancements remain out of scope.

## Registered integration regression correction

Run 49021850319 on 4f4fe89: 1,199 of 1,203 tests passed; registration, dimensional and both browser engines passed. Three AI combat scenarios failed because the automatic power policy shed the largest weapon load first; the fourth failure compared the Primordial Dreadnought to its obsolete legacy size instead of its reviewed Ancient parent. The revised automatic policy prioritises Vortex Disruptors, then Phasing Drive, then other systems, sensors and upgraded slicers; it still falls back to all legal systems if necessary. This is an AI preference only, not a change to printed power requirements or manual allocation. Model regression now checks exact approved parent inheritance for all four derived configurations. Original battle firing assertions remain intact.

## Upgrade-power correction

The four source-derived records, live/outlined artwork and review fingerprints retain the parent power surplus. Undamaged automatic ships need not deactivate equipment. The existing damage-driven power fallback remains. Prior CI is historical; updated data and artwork require a new integrated gate.
