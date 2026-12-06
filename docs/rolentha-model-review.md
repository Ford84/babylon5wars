# Rolentha Combat Tug model substitution

The user selected the third original Morshin model (Tall Fins) for the Rolentha Combat Tug. The retained compressed asset is unchanged, Git blob c75f45913063a4077f6e08f23f6475064961fe07. Morshin Carrier retains its AoG hull; Rolatha Freighter retains its own model. Side Fins stays in the repository. Source-backed rules, SCS and model scale/rotations unchanged.

## Focused model evidence

- Tested commit: 8dc5b534956f20f45a732110925442cba74dc055, run 47664348084, job 146128799216 (success).
- Asset audit and affected Minbari catalogue tests passed. Real preview and map loaded the selected asset, SCS identity retained, anchor and all six facing rotations passed. Downloaded and visually inspected artifact 15994205709: textured preview, facing 0 and facing 3 screenshots.
- Record SHA256: 41c6357346b9205c1b05101bb1e0d27f5be1a52a30cd3af2c5099b738f07eb78
- Model SHA256: 09494b9bfdd932d6709daf934d98abab3e33c40b41bdb7a5b8d1c3e2159b71d8
- Earlier run 47664088274 stopped at an unrelated hidden-but-attached SCS dialog; the successful model-only review did not certify dismissal. Existing dedicated SCS regressions unchanged.
- Original source/SCS and historical battle/rules evidence retained, not relabelled as new test results. The updated record/asset fingerprints are based on the observed focused review, not inferred.
- This candidate includes the latest main at c28c5c71790cc7b3a0be1e2dbc301ee4370ed269 (separate Rolatha and Secundus artwork fixes); no overlap with model changes. The required authenticated Ship revision acceptance workflow must now be dispatched on `assets/rolentha-tall-fins-acceptance` with ship_id `minbari-rolentha-v2-2e-sf2`. Record the successful exact run/job and dependency fingerprint in the evidence record before PR merge. Consolidated gate remains mandatory; no production deployment yet.
