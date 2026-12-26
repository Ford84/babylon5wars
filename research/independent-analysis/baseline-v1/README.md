# Research Baseline v1.0 — Verified Research Foundation

Independent analysis branch only • 26 December 2026 • [Formal gate](R1.md)

## How to use the records

The population is the seven recorded Drive trees and the static catalogues frozen at f11cebf0996e280e34c3491904f572c688c4a616, supplemented by the named custom sources. This does not describe all AoG publications or later production registrations. Read one JSON object per line. Keep printed, imported and effective values separate.

* Start with **decisions.jsonl** by configuration ID. It integrates the Drive join, supplemental sources and review flags. **configurations.jsonl** preserves the raw join including all prepared, pending and import paths, revision, claimed authority and title candidates. A matching digest identifies a file, never a unique configuration. The Vorchan digest comes from the nested SCS record. Four Centauri fighter candidates have matching name, version, service year, individual points, ramming and jinking, without an independent catalogue digest.
* **sources.jsonl** records every Drive ID, parent, publication path, checksum, prior disposition and reverse links. **unassigned.jsonl** accounts for all 350 remaining files including images initially marked ancillary. The join is by Drive ID. A page can carry several configurations and a supplement can have several pages. No missing catalogue ID is invented.
* **printed.jsonl** records PDF text observations by file and one-based page. Multiple class labels can include weapon cards. Empty extraction does not establish absence. **comparison.jsonl** uses one unambiguous numeric header per tested field, preferring imported data and identifying resolved fallbacks. Compare the selected layer in ../datasets/hulls-source.json or hulls-resolved.json. These observations include historical prices. Keep them out of independent analysis.
* **hulls.jsonl**, **fighters.jsonl** and **excluded.jsonl** are separate diagnostic views. Gaps identify absent, null or empty keys under the tested schema. Indices after @ are zero-based within the resolved array, with systems under scs. A gap may reflect another representation or non-applicability. No values were imputed. **historical.jsonl** retains repository and imported costs, printed markers and full-flight totals where supplied. **custom.json** identifies the design and parent documents. All price-bearing files and earlier valuation studies are outside the diagnostic views.

## Coverage and authority

| Tree including descendants | Files | Digest-linked files | Title candidates | Other |
|---|---:|---:|---:|---:|
| Centauri |95|90|4|1|
| Earth |78|52|0|26|
| Minbari |141|39|0|102|
| Narn |42|42|0|0|
| Raiders and Civilians |176|2|0|174|
| Shadows |37|10|0|27|
| Vorlon |34|14|0|20|
| Total |603|249|4|350|

All 573 PDF records and 30 other records were checked against downloaded bytes, including both Searcher copies. The latter share one digest. Sharan in Babcom and Hyperion has different bytes but identical page-one RGB rendering at 72 dpi with PyMuPDF 1.26.6. Retain both. Liandra in the same folders renders differently and prints 450 versus 750. Neither version supersedes the other on this evidence. They remain outside the catalogue.

Of 350 unlinked files, 145 are explicitly under Unofficial, 69 have publication-style folders and 136 have other provenance. Folder names alone confer no publisher authority. The triage records 274 platform sheets, 24 flight sheets, three flight candidates, 14 installations, four small-craft records, 25 image sheets, five supporting texts and one mixed supplement. These are file-level labels. First-page visual triage covers the 46 PDFs without extracted fields and all 25 image sheets. The classification does not certify contents. Examples include the fixed jump gate, System Monitor and Blockade Runner outside this branch's static catalogue. Do not backfill them from another branch.

Three prepared Centauri profiles (Leevan, Seltat and Soladon), two pending Earth profiles (upgraded Orion and Tethys light escort carrier) and the Tavor research draft have digest links but remain excluded. Dargan and Lias have catalogue entries despite the older prepared README. Primordial drafts sharing registered IDs are additional evidence, not new hulls. Historical family assignments and publication reviews remain in ../datasets/hulls-*.json. The earlier Confederation test profile is a precursor to the custom configuration, not a third Constellation.

## Mechanical boundaries

Group by population and ruleset together. Mobile capital, heavy, medium and light craft retain separate sizes. Keep the two light-craft schema spellings in size. Never pool the nine bases, eight satellites, two enormous Garut survey variants, Planet-Killer or regeneration outpost by size alone. Stationary adapters do not establish mobility. Check multi-reactor and embarked-asset flags separately. Review Shadow integrated drive and pilot, Vorlon power and damage, Minbari jammer options and conversion shields before any shared interpretation.

Flight profiles retain individual and flight quantities separately. Jinking, offensive bonus, movement, flight attrition, weapon resolution and carrier availability require fighter-specific evidence. Do not map ship EW to fighter bonuses or use the carrier hangar as a second copy of an embarked flight. No cross-population coefficients or implicit conversion exist. Catalogue presence does not certify scenario availability.

275 hulls have at least one field flag. The largest groups overlap, with rangePenalty on 267, intercept on 205 and rateOfFire on 116. Inspect alternative numeric ranges, mode-specific cycles and interception eligibility before treating a missing key as missing mechanics. Twelve mobile Shadow profiles lack ordinary engine efficiency. The unarmed light transport lacks weapon arrays. The Vorlon assault fighter lacks ordinary turnDelay and flightLevelCombat keys. All six excluded profiles have flags. An empty gaps array certifies only tested key presence. No dynamic enhancements, runtime battle state or rule execution were certified.

## Source differences

The 32 flagged comparisons cover 20 profiles. The raw differences remain visible after interpretation.

* Three early Narn forms have explicit alternate prices on page one. T’Laca uses 280, T’Lacran 110 and T’Los 240. Minbari-service Tradana and Rolentha include the printed jammer options of 50 and 75 respectively. Preserve both header and option.
* Seven dated Centauri variants differ from the parent service year. Four Primordial derivatives differ in initiative and points under shared/shadow-primordial.mjs and shared/shadow-primordial-derived.mjs. These are derived records. Validate their special instructions before analytical use.
* Varla Prido and Churio Mograth are manual refits. Freedom Station 2258 reuses the 2243 sheet. Its zero and Black Star II's zero represent unknown prices. Planet-Killer and the outpost carry N/A markers. Do not interpret any as a printed free unit.
* The seven Confederation header differences compare a conversion against its Federation parent. The separate design table 19 confirms the converted values including 1,175 points, 2247+, 222 ramming and +7 initiative. Federation v4 prints 500. The intermediate reviewed PDF leaves points blank and retains earlier movement values. The source design takes precedence for the conversion statistics. Neither is an AoG price. The supporting weapon document and parent match the prior research/confederation/constellation-test-profile.json digests.

## Reproduction

Use a full checkout of the report commit, Node 24.24.0, Python 3.12.16 and GNU sha256sum. From this directory run `sh verify.sh`. This checks the manifest, regenerates the five upstream JSON exports in a temporary directory, checks them byte-for-byte, rebuilds the registers and checks the manifest again. The automatically updated executionCommit is not a mechanical input.

For independent replay install PyMuPDF 1.26.6. Place original downloads in a private directory named by Drive ID or SHA-256 without extension, with constellation.pdf named by its digest. Run `sh verify.sh /path/to/originals`. Use both Drive IDs for Searcher to check each copy. Run `python3 verify-custom.py /path/to/designs /path/to/archive` with the six filenames in custom.json. Originals are not redistributed. The digest manifest intentionally excludes itself and narrative reports.

The vector test checks whether each registered damage rectangle has a drawing bounding box on the source page within 0.12 PDF points on every edge. This is a diagnostic tolerance, not a rule. It does not establish one-to-one assignment, system identity, armour, arc correctness or refit applicability. Inspect comparison rows with boundsFound below boxes first. Preserve variant panels and alternative coordinate systems before investigating apparent discrepancies.

## Independent checks and unresolved evidence

The Vorlon Light Cruiser has a negative armour verification flag in the snapshot. A visual read of the original page one confirmed all 27 system armour ratings and track counts against the loaded profile. The transcribed test in assure.py protects that observation. This does not promote the hull or certify the rest of the sheet.

In contrast, shared/churio-ships.mjs identifies proposed exact arcs even though the generated flags say verified. See **arc-exceptions.jsonl**. Varla Prido has twin_13 and twin_14 at 240° to 120° and heavy_15 at 90° to 270°. Churio Mograth has guardian_7 and guardian_8 at 0° to 360°. These are recorded proposals only. The module marks armour unverified and pricing provisional. The new tracks and mounts cannot be established from the original unmodified sheets. Repository artwork and saved previews derived from the proposal cannot independently confirm it. No separately approved refit specification was identified in the repository, saved-file titles or Drive name search. Never use these five flags as proof of coverage. Exclude the two profiles from quantitative work until separately documented.

Replay the manifest with ordinary Python assertions enabled. After any evidence change rerun the original checks, regenerate affected rows and review the result before versioning a successor. Never accept a changed manifest merely because its checksums have been recomputed.
