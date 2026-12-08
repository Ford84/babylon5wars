# EA Stage 14 — complete archive reconciliation and compatible ship imports

Baseline: GitHub main merge commit `1eee1f3ca0c4bcc852f8ec7dbc686207b3d1d240` (PR 169). This incremental patch is based on the matching Stage 13 offline tree; the main-only weapon catalogue test correction from PR 169 is not touched. The consolidated gate previously passed for Stage 13, not for this new patch.

## Six new source-reviewed registrations

| Original source | CP | In service | Systems | Mounts | Ship cells | Ordinary shuttle cells |
|---|---:|---:|---:|---:|---:|---:|
| Orestes Gamma (2E/SF2) | 550 | 2219 | 28 | 14 | 493 | 20 |
| Omega Beta (2E/SF) | 950 | 2255 | 45 | 26 | 643 | 20 |
| Sagittarius Beta (2E/SF) | 700 | 2230 | 29 | 12 | 435 | 20 |
| Delphi Alpha (2E/S3) | 825 | 2268 | 34 | 17 | 524 | 40 |
| Nova Alpha (2E/SF2) | 950 | 2215 | 41 | 22 | 609 | 20 |
| Omega Command Gamma (2E/SF) | 1100 | 2259 | 44 | 24 | 659 | 20 |
| Total | | | 221 | 115 | 3363 | 140 |

No new weapon definitions or runtime mechanics were required. Source-specific choices: Orestes Gamma Common family variant, Nova historical configuration shares the existing Nova 33% family, Omega Beta Common and Gamma Rare, Sagittarius and Delphi have their own 33% family anchors. All retain printed service years and no inferred retirement dates. Sagittarius has 160 launcher cells plus 80 reload cells, launch rate one; printed #5–8 side hits resolve to local physical racks 5/7 (port) or 6/8 (starboard). Delphi retains the 12-strength sensor, six power and 4/3 manoeuvre ratios. Nova signed -5 shortage uses existing ordinary ship power budget; five power must be recovered before extra demand can be funded (e.g. deactivating one 5-power laser clears the initial deficit). Omega Gamma's 4-cell backup C&C and 16-cell primary C&C are independently tracked; printed initiative +1 applies to the ship, not a fleet bonus. Model association deferred. All six original sheets reopened and geometry overlays reviewed; two silhouette exclusions (Orestes one cell, Sagittarius nine rectangles) are recorded in their source receipts. No source PDFs or fonts in registration patch.

## Full archive accounting

`ea-stage14-archive-reconciliation.json` has a SHA-256 for every PDF in `earth_official.zip`, page count, classification, registration IDs where matched, and the unresolved source-specific review item for each other official file. 78 PDFs = 61 official-section files + 17 Richard Bax supplementary files. There are 47 official source PDFs represented by 42 enabled ship/platform records (41 distinct PDFs, as the two heavy satellites share one PDF) and six enabled fighter records. 14 official-section files remain unresolved: three formal development records, three station artwork reviews and eight further mechanics/source reviews. The 17 supplement files are separately inventoried; no publication status or playable eligibility is assumed. This reconciliation is a document-level inventory, not a page-level transcription of supplemental designs. Hades in the Rules Compendium is outside this ZIP and is not counted as a seventh official fighter.

## Remaining official dependencies

* Aegis, Orion Epsilon and Tethys Theta retain their development gates; no activation claimed.
* Both Babylon 5 sheets and Hephaestus remain artwork/source-review only; complete section mapping, fixed orientation, station cargo/hangars and any unverified weapon or base-class rules remain needed.
* Apollo/Warlock: Class-LH is not in the active weapon catalogue. Warlock also requires reviewing its other special weapons. Explorer: enormous-unit strut hit rule. Shadow Omega: advanced armour and Shadow-derived armament. Earthforce One: one-per-fleet and dedicated craft. Hyperion Assault and Tantalus: dedicated armed EA pod/boarding and hangar integration. Laertes Assault: marine barracks damage and reserve handling.
* Badger rear missile direction, Hades browser integration and standard armed-shuttle source remain open. These are not erased by the archive accounting.

## Validation

119 targeted offline tests (100 carried forward, 19 new); old Stage 13 count assertion updated to preserve its historical registrations while allowing additions. The new tests assert all six new records, exact source fingerprint verification, hit-location resolution, magazine transfers, ELINT, signed power deficit and command tracks. Archive tests match the 48 registered hull/fighter identities to 47 source hashes, not merely filenames. All 12 SVGs independently reproduced byte-for-byte. The offline importer kit omits historical repository assets: global activation audit reports missing assets on old records; the new six activation checks pass. Full browser acceptance and consolidated GitHub gate for this incremental patch remain outstanding. No production deployment is claimed.
