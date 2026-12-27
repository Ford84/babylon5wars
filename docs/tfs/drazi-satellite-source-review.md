# Drazi satellite source review

Source files supplied in the user's Dropbox Drazi folder. Reviewed the printed specifications and weapon tables. The four variants are registered as independent unmanned OSATs using the existing satellite control and pivot mechanics.

| Sheet | Revision | Service | CP | Defence (F/A, S/P) | Extra power | Initiative | Ramming |
|---|---|---|---|---|---|---|---|
| Dudroma A | 2: 2E/S8 | 1938 | 165 | 11, 11 | 0 | +12 | 30 |
| Dudroma B | 2: 2E/S8 | 1998 | 175 | 11, 11 | 0 | +12 | 30 |
| Dudroma-C | 1: 2E/S8 | 2019 | 170 | 11, 11 | +2 | +12 | 30 |
| Shodroma | 2: 2E/SF | 2226 | 300 | 10, 10 | 0 | +13 | 30 |

The sheets show four satellites each. Each is an independent OSAT. The CP on the Shodroma sheet is explicitly per satellite.

Dudroma A mounts two Particle Cannons, B two Heavy Plasma Cannons. Both have two Standard Particle Beams. Dudroma-C and Shodroma each have one main weapon and two Standard Particle Beams. The Heavy Plasma Cannon loses one damage per two hexes.

## Weapon tables

| Sheet | Weapon | Damage | Range penalty | Fire control | Intercept | Rate |
|---|---|---|---|---|---|---|
| Dudroma A/B | Particle Cannon | 2d10+15 | -1 per 2 hexes | +5/+4/+2 | -1 | 1 per 2 turns |
| Dudroma A/B | Heavy Plasma Cannon | 4d10+8 | -2 per 3 hexes | +3/+1/-5 | n/a | 1 per 3 turns |
| Dudroma A/B | Standard Particle Beam | 1d10+6 | -1 per hex | +4/+4/+4 | -2 | 1 per turn |
| Dudroma-C | Particle Hammer | 2d10+15 | -1 per 3 hexes | +3/+1/-2 | n/a | 1 per 4 turns |
| Dudroma-C | Standard Particle Beam | 1d10+6 | -1 per hex | +4/+4/+4 | -2 | 1 per turn |
| Shodroma | Heavy Particle Cannon | 6d10+60 | -1 per 3 hexes | +6/+4/+0 | n/a | 1 per 6 turns |
| Shodroma | Standard Particle Beam | 1d10+6 | -1 per hex | +4/+4/+4 | -2 | 1 per turn |

## Source checksums

- drazi dudroma defense satellites.pdf: c1f5ce6428d8b6cc553fc9d138aad66ae1c9e16084f93c2a38fe27dadd8447f1
- drazi dudroma-c defense satellites.pdf: 175fb14f1efd1a4e221bb60a362f9616fdb3fcae10129b975aaff558aa5a5677
- drazi shodroma osat.pdf: d203718a2d77265c16d0bb81bd99defacf5b8af2cd2a686971660b0eb4b2d832

The supplied folder also contains Heron and Sweepmerlin minesweepers and a Scute Serpent mine fighter. Standalone Drazi mines are excluded from TFS9 at the user’s request. No mine statistics or playable mine profiles were inferred.

## Source mapping and integration

The upper-left satellite is used for Dudroma A, Dudroma-C and Shodroma. Dudroma B uses the lower-left satellite on the shared A/B sheet. Original page coordinates are retained in the live and schematic SVGs. The mapped tracks contain 68 boxes per Dudroma and 82 for Shodroma. Weapon and system armour, numbered mounts, printed hit charts and forward and lateral arc glyphs were compared with the source sheets. The Particle Hammer uses the standard particle resolution path. The source SVG converter uses the pinned PyMuPDF version. The Dudroma-C sheet additionally uses Arial Black and Arial Italic for source text.

The Drazi capability exception is restricted to these four source hashes and OSAT hull IDs. Fleet selection exposes the Drazi faction, while the existing TFS deployment validator checks supplier eligibility and stationary deployment.
