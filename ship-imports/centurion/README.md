# Centurion Attack Cruiser — prepared import

Prepared against repository baseline `4eff756` using the official **Centauri Centurion Attack Cruiser, Version 2: 2E/SF**, page 1, from `centauri_official(2).zip`, member `Ships of the Fleet/centauri centurion attack cruiser.pdf`. Source SHA-256 is recorded in ship.json and vector-tracks.json.

## Review of the recent changes

The hull registry and shared catalogue now consume a generated imported-ships registry. The bundle CLI resolves weapon references against approved cards, validates systems/mounts/hit charts and asset formats, and enforces disabled imports. Assets are resolved from hull metadata. This preparation follows that route without altering controller, UI or combat mechanics. Stages 18–22 additionally introduce type, firing-mode and special-behaviour registries and a separate staged weapon importer. The Centurion requires only existing approved cards, so no new weapon import or promotion is needed.

## Completed

- 725 points; capital hull; service 2202; initiative +2; sensors 12; forward/aft defence 15 and side defence 17.
- Source movement tables, engine efficiency 3/1, acceleration 3, pivot 3+3, roll 2+2 and jump delay 16.
- Three Battle Lasers (mounts 1–3), two Matter Cannons (4–5), four Twin Arrays (6–9), using approved shared weapon cards. Matter Cannon installations have seven damage boxes each.
- Five hit charts; 26 systems and all 485 original ship-system damage squares, including armour and icon values. Twenty shuttle inset squares are excluded from capital-ship damage.
- Static original-path SVG and editable companion SVG (158 text elements) generated from the source PDF at 612 × 792 coordinates. No new font binaries added; existing SCS font mappings reused.
- No inherited Vorchan/Primus defaults: engine, movement, hangar and all hull fields are explicit. Zero fighters; two shuttles; launch rate 1; shuttle thrust 4, armour 0, defence 8/10.
- Structural importer validation passes with zero warnings. Draft is outside the live catalogue and has both activation flags false.

## Pending before import/activation

The user reports the converted/textured model is being prepared in another chat in this project. No finished Centurion asset was available during preparation. The expected bundle filename is `centauri-centurion-painted.glb.gz`; do not substitute the STL or another ship's model. Copy the completed asset here, or adjust modelUrl to its final name.

Model size 20 on the map, preview size 28 and zero rotations are **provisional**, not verified orientation/scale. Inspect the actual asset and correct these before activation. A ship bundle dry run currently stops on the missing model; no import was applied.

Actual editable SVG activation, font fidelity, model textures/orientation/centring/scale, live damage alignment and gameplay still require browser verification. Static SVG fallback does not prove the editable SVG loaded. Source transcription is prepared for review; importer approval remains false. No production release or deployment is part of this preparation.

## Reproduce and complete

From the repository root, supply the original PDF to:

```sh
python scripts/audit-centurion-scs.py /absolute/path/to/centurion.pdf
python scripts/import-scs.py /absolute/path/to/centurion.pdf ship-imports/centurion/centurion-live.svg
node --test tests/centurion-preparation.test.mjs
```

The audit regenerates the vector tracks and static artwork. Review ship.json against the original source after regeneration. Once the completed model is present:

```sh
npm run import:ship -- ./ship-imports/centurion
npm run import:ship -- ./ship-imports/centurion --apply
npm run audit:assets
npm test
npm run build
```

Review the generated registry and assets, complete browser checks, then enable selection and automatic combat in a separate reviewed change, following docs/ship-import-guide.md. Do not run `--apply` twice.

## Local verification

On the preparation branch based on `4eff756`: all 437 tests passed, including three Centurion source-regression checks; production build succeeded. Live-catalogue asset audit: 13 assets checked, zero errors, one existing `/models/vorchan.glb` warning. Both staged Centurion SVGs pass asset-byte validation. The full bundle dry run correctly stops on the absent textured GLB; no registry/assets were applied. Browser, GitHub CI and Cloudflare deployment were not verified for this preparation.
