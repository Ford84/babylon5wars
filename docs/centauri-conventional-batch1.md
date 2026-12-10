# Centauri conventional batch 1 (source preparation only)

The 13 original source PDFs were selected from the verified `centauri_official.zip` archive. All were processed by the existing preparation pipeline from the source artifact of PR #231, head 5896a5d. The preparation report has no errors; all 13 static and editable sheets converted. Ten source sheets include 24 historical configuration candidates (including base configurations), none approved for registration.

`centauri-conventional-batch1.json` records the exact source and output fingerprints. Reproduce the preparation with `python scripts/prepare-centauri-conventional-batch.py /path/to/centauri_official.zip /path/to/new-output`, using the pinned converter (PyMuPDF 1.26.7). The local source package contains the extracted evidence and the three manually mapped candidate records. Original PDFs and the generated package are not committed to Git.

| Hull | Points | Ship cells | Shuttle cells | Mounts | Status |
|---|---:|---:|---:|---:|---|
| Falassa | 450 | 305 | 18 | 10 | Canonical prepareShip and import dry run passed. No source-review receipt or live typography acceptance. |
| Taras | 355 | 253 | 27 | 6 | prepareShip passed; parent Tacit missing. |
| Soladon | 475 | 426 | 18 | 14 | prepareShip passed; parent Celerian missing. Uncommon/Rare availability needs date review. |

Compound older V6 vector cell paths were independently extracted and grouped with a 0.02-point deduplication tolerance; manually assigned cells, mount counts and printed chart mappings are in the local candidate package. Raw group counts for the remaining historical sheets include alternative/refit artwork and must not be used as hull box counts.

Remaining: resolve the ten historical source families and their refit configurations; complete independent source/asset review for all candidates; register parent families before variants; resolve conditional deployment, visual sizing and model associations; run normal importer and full CI. Unreliable upgraded ships, unconventional hulls, cargo ships, fighters and specialist jump/boarding/siege vessels have been deferred to the appropriate later work. No gameplay data or activation is changed by this branch.
