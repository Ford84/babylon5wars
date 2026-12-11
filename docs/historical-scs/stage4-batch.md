# Stage 4 — Centauri batch artwork drafts

The remaining eight original PDFs matched their registered SHA-256 values. All 19 configurations (8 originals + 11 refits) were processed. Registered cell ownership at 0.1-point centroid quantisation was independently transferred and compared against extracted original vector geometry. All 9,543 active positions and 728 inactive positions were accounted for. Source rating extraction matched 64/68 rows with the original planner; the four outstanding rows were manually reconciled against the Centaurum outer main thrust and Sakar's five numbered aft thrusters (68/68 with those explicit mappings). The Optine, Aurillia and Talvan cumulative dependencies were recovered from their printed panels. Aurillia had two pairs of coincident outlines differing by 0.001 point; do not count them twice.

The external stage 4 draft ZIP contains 38 SVGs, 19 PNG previews, 19 draft edit recipes, family planner reports and the source review manifest. The original PDF files and font binaries are not included. The local artwork drafts include source-derived weapon removal regions, retained alternate weapon banks, hull restoration candidates, dated armour/sensor labels and re-packed active weapon cards. Every draft's active cell positions are outside the erase regions and all inactive positions are covered. All 19 static SVGs were rendered successfully. Local WCR static source glyphs are provisional renderer outlines (unembedded faces); new City glyphs use the actual City font and new Engravers digits use the embedded Aurillia subset where available. Some icon remnants, clipping seams, key spacing and panel layout need further visual review. No static or live artwork is approved. The runtime assets and fingerprints are unchanged.

`stage4-batch-manifest.json` binds the external draft-edit JSON bytes to this PR. Use the original archive and the stage 4 draft ZIP to independently validate against exact registered records in a checkout:

```sh
python -m pip install -r scripts/scs-requirements.txt
python scripts/render-historical-scs-batch.py /path/centauri_official.zip /path/centauri-stage4-drafts.zip --output /tmp/centauri-stage4-verified
```

Add `--render` to attempt the actual-font static/live draft generation from the original PDFs using the bundled font outlines. This new command has not been run against the full repository and archive together in the current environment. It is fail-closed and cannot write inside the repo. It is not an approval operation. Resolve any failures or visible discrepancies before promoting and updating approval fingerprints. The external archive is not committed; its recipe hashes are. The stage 3 integrated regression run 48763436370 passed; stage 4 code changes need their own checks.

Keep PR #280 draft and unmerged until the original-source review and browser verification of all historical candidates, including Tacit and Celerian, are complete.
