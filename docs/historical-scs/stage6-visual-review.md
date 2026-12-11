# Stage 6 — visual review before runtime promotion

Reviewed candidate evidence from commit 7fc0813ded789d6577201053e8bab707a0faeb98, Actions run 48795634096, regression job 150020132207, artifact 16529097758 (historical-scs-font-previews, SHA256 2c03bc30bfe5a5bcbf2d3a7d8d066d04f870dffee6d670bde1b1704a60133a26). The consolidated merge gate passed.

Downloaded artifact candidates/results.json contains 24/24 game-browser-check-passed-not-approved records. Live and static each contain 11,415/11,415 aligned cells; five custom font faces per configuration. Bundled-font outline comparison reports 7,603–10,467 pixels differing by more than 10 channel levels out of 1,938,816 per sheet; maximum mean channel difference 0.342/255. These are measurements, not pixel identity or approval.

## Initial visual review
Compared live damage-alignment PNGs of all 24 configurations alongside the first page of the ten matching original PDFs in centauri_official.zip (Variants-6 Aurillia; Wars of the Centauri Republic remaining nine). Reviewed overall sheet layout and refit panel placement; this is not yet a complete per-glyph, weapon-card or arc certification. Replacement weapon banks intentionally retain their original refit-panel coordinates, to preserve authoritative damage tracks; blank hull areas and active refit panels are not defects by themselves.

| Family | Configurations | Initial review finding |
|---|---:|---|
| Aurillia | 3 | Original, 1985 and cumulative 2010 layout reviewed; active refit banks retained. |
| Celerian | 3 | 1850, 1975 and cumulative 2007 layout reviewed; both applicable banks retained in 2007. |
| Centaurum | 2 | 2005: small curved remnants adjacent to aft jump-drive region, and apparent fragment near aft/port edge. Inspect against source paths before cleanup. |
| Kasta | 2 | Original and 2007 layout reviewed; active replacement bank retained. |
| Nalor | 2 | Original and 1975 layout reviewed; active replacement bank retained. |
| Optine | 3 | 2005: inspect small residual marks around retired aft equipment at full scale, distinguish from original hull edges. |
| Sakar | 2 | Original and 1980 layout reviewed; active replacement bank retained. |
| Tacit | 2 | 1820: empty refit panel border remains lower right; 1990 active bank retained. |
| Talvan | 3 | 2006: small detached dark fragment above central forward hull, at former weapon arc. |
| Valtor | 2 | Original and 1966 layout reviewed; active replacement bank retained. |

## Promotion remains blocked
- Resolve residual fragments at source-vector/recipe level, in both live and static outputs. Do not move active damage cells or remove valid hull outlines, arc symbols or current replacement banks. No direct painting over active systems.
- Verify cards, hit charts, arcs, armour labels and typeface placement at full resolution against exact source and registered variant; inspect static/live and bundled-font comparisons. Initial contact-sheet inspection does not certify these.
- Regenerate affected hashes and review manifests; rerun the affected candidate browser proofs before updating runtime artwork and typography receipts using the established source-review path.
- Promote only exact reviewed asset bytes, preserve original evidence, and require the consolidated gate on the integrated revision. No receipt renewal, runtime asset replacement, main merge or deployment in this review commit.

This review deliberately retains the draft state of PR #280. Passing automated tests does not establish visual approval.

## Stage 6 source-vector corrections

Exact original PDF source identities were reopened and compared with the successful run's two-pixels-per-point PNGs. Three candidate pairs have changed; Optine 2005 remains unchanged after enlarged source comparison confirmed its questioned aft silhouette junctions are original geometry.

| Configuration | Correction | Preserved active cells |
|---|---|---:|
| Tacit 1820 | Extend existing inactive panel clipping beyond original stroked rectangle (PDF drawing 1), without reaching copyright text. | 293 |
| Centaurum 2005 | Bridge gaps in the base and hull-restoration clips at retired armour circles (drawings 932/933); extend erase for final glyph fragment of weapon number 10. Restore original hull paths beneath. | 658 |
| Talvan 2006 | Extend top of retired weapon 1 arc clipping to y166 (drawing 685), above intact hull. | 470 |
| Optine 2005 | No change; questioned aft linework is present in original. | 489 |

All six changed SVGs retain byte-identical drawable contents, text, IDs, source paths and transforms; only base/hull clip path coordinates differ. Orthogonal cell partition comparisons for Tacit and Centaurum verify that clipping changes are exactly the union of old erase regions and specified additional rectangles. Talvan extends the exact y171 boundary of the existing polygon to y166 in both clips. All additional rectangles were tested against registered ship and ordinary-shuttle damage coordinates: zero active overlaps. Recipes and current SHA-256/Git blob fingerprints are updated; Stage 5 fingerprints are retained as historical evidence. No registration or receipt changed.

The existing browser proof now also checks five exact background regions in both live and static PNGs (white paper or original gray hull), without weakening font, damage-cell, overlay or outline assertions. The previous verified artifact fails all five new residual-art checks; prior deviant pixel counts are retained in the manifest. Corrected candidate rendering and full source semantics review remain required before Stage 7. No approval, runtime replacement or deployment is implied.

## Stage 6 verification request

Artwork correction commit `e3b1443bb04699f5b4497daf821fc989ced36bfa` is ready for the existing pull-request regression workflow. Run the complete 24-configuration candidate proof, including both live and static rendering, all five newly added cleanup regions, original alignment and custom-font checks, and the consolidated merge gate. Keep this PR in draft and do not promote assets or change receipts on the basis of an incomplete or pilot-only run. No successful result for this correction is claimed yet.
