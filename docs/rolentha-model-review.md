# Rolentha Combat Tug model substitution

The user selected the third original Morshin model (Tall Fins) for the Rolentha Combat Tug. The retained compressed asset is unchanged, Git blob c75f45913063a4077f6e08f23f6475064961fe07. Morshin Carrier retains its AoG hull; Rolatha Freighter retains its own model. Side Fins stays in the repository. Source-backed rules, SCS and model scale/rotations unchanged.

## Focused model evidence

- Tested commit: 8dc5b534956f20f45a732110925442cba74dc055, run 47664348084, job 146128799216 (success).
- Asset audit and affected Minbari catalogue tests passed. Real preview and map loaded the selected asset, SCS identity retained, anchor and all six facing rotations passed. Downloaded and visually inspected artifact 15994205709: textured preview, facing 0 and facing 3 screenshots.
- Record SHA256: f8582e9444350312e165d1acb19faf800bbeb4837c358836f9852e5679874faa
- Model SHA256: 09494b9bfdd932d6709daf934d98abab3e33c40b41bdb7a5b8d1c3e2159b71d8
- Earlier run 47664088274 stopped at an unrelated hidden-but-attached SCS dialog; the successful model-only review did not certify dismissal. Existing dedicated SCS regressions unchanged.
- Original source/SCS and historical battle/rules evidence retained, not relabelled as new test results. The updated record/asset fingerprints are based on the observed focused review, not inferred.
- This candidate includes the latest main at c28c5c71790cc7b3a0be1e2dbc301ee4370ed269 (separate Rolatha and Secundus artwork fixes); no overlap with model changes. Authenticated revision acceptance completed; see final evidence below. Consolidated gate remains mandatory; no production deployment yet.

First authenticated run 47666447762 passed 224 asset checks, but stopped at the record hash: the model review had hashed the expanded runtime weapon definitions, rather than the source record with weapon IDs/counts. Recalculated the canonical source fingerprint with the unchanged verifier's algorithm, independently reproducing the original approved fingerprint when substituting the old URL. Updated the focused script to print the canonical source fingerprint. No approval checks were weakened. Fresh authenticated run subsequently passed.

## Final authenticated acceptance

Run 47666677589, job 146136131907, tested commit 219fef25940d78cc388dd44827752f253838e67b, workflow_dispatch for the exact Rolentha hull. All required steps succeeded: 224 assets with zero errors/warnings, 1465 tests passed and zero failed, build, editable SCS and candidate model browser acceptance. Dependency SHA256: f239897754ccc78df04c80af6dacd67c417173e9eadb464547ef57f92355e804. Updated only evidence and documentation following the successful run; no tested dependencies changed. The consolidated merge gate must pass on the integrated PR revision before merge. No deployment performed.
