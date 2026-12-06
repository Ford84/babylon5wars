# White Star preparation

The Standard Model is prepared from `Minbari/Ships of the Fleet/minbari white star.pdf` in the supplied `minbari.zip`, Version 3: 2E/SF, page 1. The command ship and scout-model sheets are different records and are not substituted. SHA-256 is recorded in `ship-imports/white-star/ship.json`.

The Minbari model viewer includes the new reference-textured model. The battle catalogue deliberately excludes this record until the required mechanics exist. Choosing Minbari in fleet selection shows the unavailable state and prevents adding an empty selection; it does not remove existing fleet entries.

## Prepared data and assets

- 750 points, medium hull, service year 2260, initiative +13, sensors 10, 12 engine thrust, efficiency 2/1 and power shortage 7.
- One improved neutron laser (mount 1, 11 damage boxes, 60-degree forward arc) and four molecular pulsars (mounts 2–5, 8 boxes each, 120-degree forward arcs). Mounts 4–5 are on the primary diagram.
- EM shield generators 6–7, strength 2, 6 damage boxes each, 180-degree port/starboard coverage; base defence 13/14 and shielded defence 11/12 remain separate.
- 23 ship systems and 275 original vector damage rectangles. The two 16-box combat-flyer tracks are separately recorded and excluded from ship damage. The lone square atop the laser's two-column track is an actual eleventh damage box.
- Two combat flyers at 70 points each; no fighters or unarmed shuttles are substituted. The 750-point hull cost and flyer purchase costs remain separate.
- Adaptive armour pool 3, maximum 1 per weapon type; agile/gravitic/atmospheric capabilities; 33% deployment limit with the printed IA-service exception.
- Original PDF, static vector schematic, editable companion (187 text elements), damage-track audit render, `ship.json`, source weapon cards and centred, textured gzip GLB. No new font binaries are included.

The original game model was derived from the completed GLB, centred with a canonical -Z nose and a 14-unit maximum extent. That is historical geometry; see the replacement model note below.

## Remaining implementation

`npm run import:ship -- ./ship-imports/white-star` currently rejects the first unknown weapon. This is an expected safety check, not an import-ready bundle. The source cards are not silently promoted to executable weapons.

1. Add the improved neutron laser, including the full Sustained[3] lifecycle, readiness, target restrictions and UI.
2. Implement Pulse resolution, including the molecular pulsar's grouping range 3, maximum 7 pulses and rapid-fire 1d3 pulses with no volley-count bonus. Rapid fire has a maximum of 3 pulses.
3. Implement shield coverage and destruction, to-hit reduction and damage subtraction at the correct volley/pulse boundary; implement Minbari jammer/no-lock-on effects.
4. Implement adaptive-armour release and EW-phase assignment, pool limits and permanent category allocation.
5. Wire agile/gravitic movement and snap turns, compulsory -7 power shortage, tractor/jammer systems and the White Star's unique hit tokens. The single-cost pivot/roll fields represent immediate agile actions, not ordinary start/stop costs.
6. Add combat flyers as their own purchasable craft, retaining their two numbered light-fusion-cannon firing diagrams. Do not treat them as a six-fighter flight or Larisi shuttle.
7. Verify model rendering and facing, editable SVG activation and font fidelity, damage overlays and full combat in a browser before enabling the battle entry.

## Reopened rules

Original *2nd Edition Rules Compendium*, one-based PDF pages: 22 (engine thrust/efficiency), 83 (molecular pulsar; rapid-fire maximum 3); *aogwarskitchensink.pdf*: 35–36 (§4.12 agile ships), 52–53 (§5.9 shields and §5.10 adaptive armour), 87 (§8.3.4.1 improved neutron laser), 98–99 (§8.5.1 molecular pulsar). SCS values take precedence over generic weapon examples.

The source review and structural validation do not establish gameplay support. No White Star runtime battle state or unsupported weapon is installed.

Historical publication optimisation: the previous game GLB embedded a 4096×4096 colour atlas as quality-95 JPEG (no chroma subsampling). The original PNG-based downloadable model was unaffected.


## 2K model replacement — 6 December 2026

The viewer uses the supplied [Whitestar](https://sketchfab.com/3d-models/whitestar-c85790ff157e458594afab3b106f9091) by [uperesito](https://sketchfab.com/uperesito), listed as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution is retained in the source GLB. The supplied model's geometry and seven embedded JPEGs (largest dimension 2048 pixels), including all 15 materials, are unchanged by gzip packaging. Independent original-source redistribution permission and in-game facing/scale review remain outstanding. No gameplay or activation data changes.

- Source: 42,788 triangles, 1,764,022 bytes compressed; SHA-256 `35ed03c96aef0f81fee388cd09337516eaaef6165da7474a67b2a37daa55cfb6`.
- Tactical candidate: 18,798 triangles, 1,374,378 bytes; SHA-256 `b82ec155015e8cb26e0bee3507ba9a5b774077d5a75ec0f30c86d281633e1861`.
- Automated [candidate review](https://github.com/Ford84/babylon5wars/actions/runs/47679974610) on integrated PR revision `eb8273e70c4cd7770a9c44d8e63d76db3133bbb2` verified unchanged textures, material bindings, model bounds and three WebGL source/candidate comparisons (minimum silhouette IoU 0.9971; maximum mean RGB difference 0.0180). This is automated mesh fidelity evidence, not human approval of canonical ship orientation.
- The exact reviewed artifact and updated registry were committed together in `e9f8df867eb48f5991d30a1fe4d8ddb955f7e211`. The [installation run](https://github.com/Ford84/babylon5wars/actions/runs/47680557434) passed the unchanged tactical fingerprint tests. Full integrated regression and deployment must be checked separately.

The previous mesh-only and GPU-compressed derivatives were tied to the obsolete 89,998-triangle tactical model. They are removed from the asset tree and GPU registry; the renderer falls back to the verified 18,798-triangle tactical asset. New GPU derivatives may be generated and reviewed separately. No fingerprint assertions or shared renderer behaviour were changed.

The browser texture acceptance now verifies the complete seven-image decoded diffuse texture inventory: three 512×1024 maps, one 512×2048 map, one 512×256 map, one 256×512 map and one 512×512 map. The retired remaster's 4096-pixel atlas and separate normal/metalness/roughness maps are not part of the replacement. The existing tactical map, interactive WebGL viewer, rotation and screenshot checks remain required. A future replacement must explicitly update its expected inventory from the supplied asset, not relax the browser assertion.

### Orientation and scale review

Local orthographic geometry inspection of the exact source GLB (SHA-256 above) identifies the gun-equipped nose on negative X and twin tail projections on positive X; source world bounds are approximately 558.24 × 92.03 × 260.88 units (X/Y/Z), not centred. The old half-turn correction is incorrect for this source. A -π/2 asset-local yaw aligns its negative-X nose to canonical negative-Z; the same correction applies to all three White Star aliases and the viewer. The tactical hull factory centres and uniformly scales this specific asset to its pre-existing 14-unit footprint, for both original and tactical variants. Other Minbari hulls retain their existing factory behavior. Added six-facing maths and browser footprint/yaw/anchor assertions. Revalidation pending; source licence as stated above, independent original-source permission remains unverified.
