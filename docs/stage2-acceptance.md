# Stage 2 — SCS and ship acceptance

Base main: 178968215a7c71a9e6d682d2b3f3d5f19b592101. Candidate branch stage2-scs-ship-acceptance.

## Source conversion

Use Python with scripts/scs-requirements.txt, then:
```sh
python scripts/import-scs.py source.pdf public/images/ship-live.svg --report verification.json
python scripts/audit-scs-conversion.py centauri_official.zip archive-audit.json --allow-unmapped
python scripts/test-import-scs.py
```
The converter keeps the original page coordinate system, drawing primitives and positioned editable glyphs. Reports include SHA256 of original PDF and generated SVG, engine version, font mapping, geometry count, and pending visual review. Unknown fonts fail closed. Reviewed additional family mappings can be supplied explicitly as JSON with --font-map; never substitute an unreviewed font just to pass. The supplied original Centauri ZIP was audited twice per sheet using PyMuPDF 1.26.7: 89 byte-reproducible candidates, six unrecognised-family sheets (Armus and Phalan-M: Times; Phalan-I: Tahoma; Cestus, Dux and Liuli: CityD). No source PDFs or fonts are added to the repository. Cestus also uses SVG masks; the artwork loader admits mask elements while retaining existing local-only URL restrictions. Exact visual fidelity and licence clearance are independent of conversion reproducibility.

## Acceptance jobs

- Universal guided battle tests enumerate all currently playable records, use validated fleet setup, command-level state transitions, JSON round trips, private-state and hidden declaration checks, a legal shot where available and a recorded winner through withdrawal. They do not prove every weapon, all optional rules, or human visual acceptance.
- All-hull browser tests render actual ShipSystems components and assert editable artwork (not fallback), exact loaded CSS font faces, damage coordinates for all registered system tracks, and unclipped layout across three viewports.
- Tactical browser fixture exercises real Map3D loaded GLBs: two Scion pods and carrier sharing a hex, actual normalised footprint, separation, authoritative map anchors and movement to a neighbouring hex without replacing the canvas. The optional render audit is disabled in ordinary play.
- White Star fixture verifies the registered remaster asset, loaded 4K colour and 2K normal/metallic/roughness texture maps, real showcase canvas and three captured angles. Screenshots still require visual inspection; texture sizes do not by themselves prove paint fidelity.
- Four-carrier browser gameplay runs through the actual local Worker and two authenticated browser clients. The fleet is purchased and deployed via UI; four launch and recovery commands use the real hangar UI and explicit physical bay selectors. Routine other phases use the authenticated API with legal defaults; SQLite read-only; no production state injection. Existing carrier-registration tests cover full complements, small-craft attacks, conversions, loss and servicing.

## Verification gate

Run Stage 2 acceptance workflow and regular Simulator regression. Inspect failures and screenshots on the candidate SHA, rerun after any corrections. Do not merge or deploy until all required jobs pass and source/visual acceptance is recorded. Historical carrier and model results are useful evidence for the commits originally tested, not certification of this new branch. No new ship activation, rules change, redistribution rights decision or production data change intended.

## Continuation of the Stage 1 import contract
Stage 1 PR #66 (8fbfb3d227382c035de69d77572a11dc670d15dd) is included in the integration commit 1f405808b0d575d18b8c6498427a39a60dc9df51; all 71 Stage 1 changed files and 15 Stage 2 changed files were preserved without overlap. Use the existing [v2 schema reference](ship-schema-reference.md), [archive migration audit](ship-archive-migration.md), [import guide](ship-import-guide.md) and [follow-up register](ship-import-follow-up.md). Stage 1's capability report, migration audit and fingerprint-based activation verification remain authoritative; the combined Simulator regression workflow runs them alongside the Stage 2 battle suite. For a new hull, retain disabled flags until reviewed revision-specific source, rules, battle and browser evidence and matching asset/record fingerprints are recorded. Do not infer acceptance of a newly staged hull from tests enumerating current playable hulls.

Independent candidate e0b9485224d48c75b5a90605a47bc8172f78b4c2 passed all four Stage 2 CI jobs ([run](https://github.com/Ford84/babylon5wars/actions/runs/47505702827)); integrated evidence must identify the actual combined revision. Six archive font exceptions and manual comparison against original artwork remain unresolved. No activation or production deployment implied.
