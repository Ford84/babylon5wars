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

The game model is derived from the completed GLB, centred with a canonical -Z nose and a 14-unit maximum extent. The previously delivered GLB and Dropbox copy are unchanged. The game model has embedded colour imagery; no external texture URLs are needed.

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

Publication optimisation: the game GLB embeds the same 4096×4096 colour atlas as quality-95 JPEG (no chroma subsampling), reducing the gzip asset below the connected GitHub upload limit. All geometry buffer bytes remain identical. The original PNG-based downloadable model is unaffected.
