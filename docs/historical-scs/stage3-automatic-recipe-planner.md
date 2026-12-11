# Stage 3 — automatic historical recipe planning

The planner now creates source-bound candidate recipes from the original PDF and registered family records, with explicit dependencies, retained and retired geometry, source-backed erase regions, numeric-field placement, printed rating matches, and unresolved artwork review items. It is accessible through the importer and integrated into source preparation for known historical families. No runtime data or approval fingerprints are modified. Automatic candidates cannot be rendered directly.

## Local source pilot

The original uploaded Tacit and Celerian PDFs were reopened using PyMuPDF 1.26.7. A local copy of the planner, the repository's panel/table and square extraction routines, and source-derived test records built from independently fetched registered system envelopes, counts, mount types, and ratings were exercised against the two original PDFs. This was not a complete local repository checkout or a direct run of the full registered JSON records.

| Configuration | Matched cells | Inactive cells covered by erase proposals | Unassigned source cells | Printed refit chain | Rating rows matched |
|---|---:|---:|---:|---|---:|
| Tacit 1820 | 293 | 12 | 0 | — | 4/4 |
| Tacit 1990 | 281 | 24 | 0 | 1990 | 4/4 |
| Celerian 1850 | 437 | 46 | 0 | — | 6/6 |
| Celerian 1975 | 433 | 50 | 0 | 1975 | 6/6 |
| Celerian 2007 | 428 | 55 | 0 | 1975 → 2007 | 6/6 |
| Total | 1,872 | 187 | 0 | | 26/26 |

The pilot emitted 29 erase proposals and six positioned numeric labels. These are geometry candidates, not full artwork approval; weapon icon/arc extent, rating glyph placement, card packing, service ranges and visual acceptance remain source review items. New synthetic regression cases cover reused mount IDs, ordered cumulative dependencies, unknown cells, incomplete matching, source digest mismatch, deterministic output and the raw-candidate guard.

## Existing Tacit verification blocker

Run 48680916566 (previous branch head bf55448) failed the same two activation fingerprint tests as run 48678325196. To preserve the completed Tacit artwork candidates without falsely approving them, their exact four SVG blobs and two typography review candidates have been copied to docs/historical-scs/drafts/tacit/. The previously approved runtime artwork and previous typography review records were restored byte-for-byte from 379549f. The source approval registry is untouched. The existing runtime duplicate-art issue is deliberately still open pending visual verification. No gate was weakened. Use the draft copies for subsequent isolated actual-font/static/live verification, then normal review and promotion. No merge or deployment.

Stage 3 is an automatic *candidate* planner, not fully autonomous artwork generation. Stage 4 must resolve the remaining recipe review items and generate/verify the actual assets; the integrated tests and final historical browser checks must pass before merge.
