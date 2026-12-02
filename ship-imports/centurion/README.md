# Centurion Attack Cruiser — enabled for manual testing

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
- Structural importer validation passes with zero warnings. Source bundle has both activation flags false as required by the importer. Its imported runtime entry is enabled for manual testing.

## Model packaging and remaining verification

Completed model: `Centurion_Attack_Cruiser.glb`, source SHA-256 `e582c42ee51d73e26520fe7f2ce3365fa63287072b78cca9149ab17432f14e3d`. The bundle includes `centauri-centurion-painted.glb.gz` (6,317,278 bytes), with both PNG textures embedded: base colour and metallic/roughness. Geometry, UVs and embedded image bytes are retained.

The original model is centred, Y-up, with its narrow bow at +Z. `scripts/prepare-centurion-model.py` rotates the root 180° around Y to face canonical -Z and uniformly scales its 56.6773-unit extent to 20 map units. The ship GLB path in Map3D currently ignores mapSize and only applies mapRotation/mapScale; normalising the root makes the prepared map size effective without changing shared rendering code. The preview normalises to previewSize 28. Zero configuration rotations are intentional after packaging. The original Library model is unchanged.

The bundle was imported with both activation flags false, then the runtime entry was enabled at the user’s explicit request for manual testing. The ship is selectable in fleet setup and model preview. Source transcription has been checked against the original SCS; battlefield play remains pending manual acceptance. Intended map size 20 needs comparison beside the existing fleet. Browser WebGL is disabled in the available verification environment, so actual 3D rendering could not be confirmed; do not treat structural GLB checks as rendering proof.

Actual editable SVG activation, font fidelity and live damage alignment remain unverified. The browser preview failed on WebGL initialisation before these checks could complete; the browser transport then disconnected. Static SVG fallback is not evidence that editable artwork loaded.

## Reproduce and complete

From the repository root, supply the original PDF to:

```sh
python scripts/audit-centurion-scs.py /absolute/path/to/centurion.pdf
python scripts/import-scs.py /absolute/path/to/centurion.pdf ship-imports/centurion/centurion-live.svg
node --test tests/centurion-preparation.test.mjs
```

Package the original completed GLB with `python scripts/prepare-centurion-model.py /absolute/path/to/Centurion_Attack_Cruiser.glb`. The audit regenerates the vector tracks and static artwork. Review ship.json against the original source after regeneration. The completed model and SCS have been imported into public assets, and the runtime record is in `shared/imported-ships.mjs`. Do not reapply the importer: it correctly rejects this now-existing ship ID. To reproduce the initial import in a clean checkout without this hull, use the bundle with its disabled source flags, then review and enable the runtime entry separately.

Release 0.8.1 enables fleet selection and automatic combat for user manual testing. The runtime verification retains `manualTestingPending: true`; enabling does not claim completed browser or gameplay acceptance.

To test: refresh the game, create a new battle, select **Centurion Attack Cruiser** in fleet setup, then inspect its model, open its SCS and play through the phases. Existing battles are unchanged.

## Local verification

Release 0.8.1: all 439 local tests pass and the production build succeeds. Includes Centurion purchase/points, battle initialisation with 26 damage tracks, a complete turn and public API catalogue availability. Asset audit: 15 assets checked, zero errors, one existing `/models/vorchan.glb` warning. Both imported SCS SVGs and the embedded-texture model validate. Browser rendering remains for manual testing because WebGL is disabled in the available QA browser. GitHub CI and Cloudflare deployment are verified separately after publication.
