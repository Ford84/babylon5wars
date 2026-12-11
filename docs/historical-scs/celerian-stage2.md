# Celerian cumulative refit reconstruction — draft
Source: Wars of the Centauri Republic, Version 4: 2E/WCR, page 1, SHA-256 830c0a740b1aa61769c7377c40df729e16f1ab4df53ed56f6bf9452e86b44f0c. Original PDF reopened from the Centauri archive; independent vector-square extraction and locally rendered geometry drafts for all three eras.

| Era | Points | Sensors | Imperial | Tactical | Projector | LPB | Heavy plasma | Assault | Ship/shuttle cells |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1850 | 580 | 7 | 2 | 3 | 4 | 0 | 0 | 0 | 437 |
| 1975 | 615 | 8 | 2 | 3 | 2 | 4 | 0 | 0 | 433 |
| 2007 | 650 | 8 | 0 | 0 | 0 | 6 | 2 | 3 | 428 |

2007 includes 1975. Mounts 8–11 retain identical registered LPB records. The 2007 panel replaces projectors 6–7, imperial lasers 1–2 and tactical lasers 3–5. Seven blank armour circles and the sensor icon receive era-specific printed ratings. Hit-chart die ranges and damage coordinates are unchanged. Active weapon cards and key rows translated intact; hull paths restored beneath retired symbols.

The original PDF has 483 axis-aligned source damage squares. The independently extracted retained square counts are 437, 433 and 428, with no source square bisected. Sorted centroids rounded to 0.1 points were compared between extracted PDF cells and registered records (FNV-1a e6c0694c, 2aed197c, cfbb658a); all counts and hashes match. This is geometry evidence, not complete visual acceptance. Locally rendered drafts used substitute fonts and have not been accepted in the game.

Three draft-only source-bound recipes in recipes/ are intended for --reconstruct with the original PDF and base/target records. The importer now supports the original historical record, cumulative refits from that base, direct root-level background paths, blank rating overlays, expected unassigned square counts and bundled-font glyph outlines. New tests added but not yet executed against the complete original font set. The local previews were constructed independently, not the final importer output.

Prior Tacit run 48678325196 failed 2 of 1248 tests (1246 passed) because approved schematic/editable fingerprints differ; no browser previews produced. Do not update approval fingerprints before actual visual review. Celerian registered assets and approval registry unchanged. Do not merge or deploy.
