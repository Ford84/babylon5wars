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
