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

## Manual transcription follow-up

The downloadable `centauri-conventional-batch1-transcribed.zip` package (SHA-256 `f344f672a9f582d82b6aa04886faa53aa1dab8f16c2bac4758a5ffbc9288c09d`) now contains all 27 configuration candidates: 13 base records and 14 dated historical refits. For the ten remaining source sheets, manual mappings account for all 435 raw groups and 5,122 raw original cells, including alternative refit-panel tracks. Each configuration has only its active system and shuttle cells, exact printed chart ranges, individually numbered mounts, dated armour and EW changes, and static/editable original page artwork. An exploratory extractor recovers implicitly closed 60-degree vector arcs; it has not changed the production converter. Original source pages and alternate panels are preserved, not redrawn into a new historical silhouette. Each active-track review overlay and source provenance is in the package.

Local canonical validation on the recovered PR #231 reference tree: 23/24 new records pass structural validation; all 26/27 batch candidates except Nalor 1857 pass the importer dry run when pending parent candidates are supplied locally as dependencies. No registration, source-review receipts, source-artwork browser acceptance or production activation. The printed Nalor base sensor rating is blank. Tacit, Optine and Valtor have formula/table conflicts; Kasta and Soladon require conditional deployment review. Passing a structural test does not resolve those source issues. No guessed Nalor value or silent movement correction. Model associations remain deferred.

`centauri-conventional-batch1-transcription.json` records the local package digest and each exact record's SHA-256, counts, source blockers and dry-run result. Full generated records, manually mapped scripts, both original artwork versions and source evidence are retained in the local package, not committed as runtime source or registered hulls. Next: independent source review, resolve ambiguities and dated deployment, parent-first importer transaction, historical typography and complete battle acceptance.
