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
