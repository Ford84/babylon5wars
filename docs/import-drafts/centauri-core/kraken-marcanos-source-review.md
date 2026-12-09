# Kraken and Marcanos — independent source review

9 December 2026; reviewed against main `3ab01e7c78db70b36a2498b216bb3d5e83ef4cb6` and the original supplied Centauri archive. PR #204 preserved the source drafts; this review does not change their bytes or transfer manifest. Original PDFs remain in the supplied archive and must be supplied as `source.pdf` for the canonical importer.

## Kraken Starbase

5000 CP; service 2202; ram 900; defence 24 all directions; six outer sections armour 5 and primary 7; seven reactors, two 10-strength sensors at five power each, two C&C, six 30-box cargo holds at rate five, three 14-space hangars each with 12 fighters and two shuttles, rate six. Mounts 1–12 Battle Laser, 13–24 Matter Cannon, 25–48 Twin Array; printed section and primary d20 charts, numbered mount groups and section arcs checked. Weapon cards match the shared catalogue (Battle Laser 4d10+12, Matter Cannon 2d10+2, Twin Array 1d10+4).

- Original PDF SHA-256: `0db06e343b5f9b97aa19d9a2b39eada23531a96971772e6f98fcc3518c45d4df`.
- Reviewed ship JSON, static SVG and live SVG Git blobs: `c6504eea90d77aa2a4528ebe60e77a1c69455300`, `7878079e6a3d38160794e1b77088aff8750c58b6`, `d2fd36902a6f79b2fb6f868353d24a40217c530a`.
- Static SVG regenerated from the original PDF with PyMuPDF; Git blob SHA-1 exactly matched; generated SHA-256 `02d9c76735320381c1a1b69856af0ff4866bc6aca1e32e6e32dea8b0d91335db`.
- 75 physical systems, 48 weapons; 1302 system cells plus 60 shuttle cells; 51 ten-point megaboxes, weighted system capacity 1761. The two sensor power diamonds excluded at (213.75,448.75,227.25,462.25) and (393.75,448.75,407.25,462.25).
- Independent PDF vector extraction: four-segment filled 6.75-point and 13.5-point squares, tolerance 0.05 pt, excluding those two diamonds. Count 1362, FNV-1a 32-bit per-coordinate-set key (coordinates rounded to 0.01 pt), modular sum 2452362419, XOR 3971658025; independently computed from GitHub JSON gave identical values. These are geometry comparison diagnostics, not cryptographic hashes.
- All 3058 editable path `d` values appear in the static artwork. Both viewBoxes 0 0 612 792. Editable text and mapped font declarations checked; candidate-specific browser glyph rendering is not independently verified in this session.

## Marcanos Civilian Base

1200 CP; service 2113; ram 460; defence 18 all directions; four outer sections armour 4 and primary 5; five reactors, two six-strength sensors at three power each, one C&C, four 24-box cargo holds at rate four, two 14-space hangars each with 12 LIGHT fighters and two shuttles, rate six. Mounts 1–4 Plasma Accelerator, 5–24 Twin Array; printed section and primary d20 charts, numbered mount groups and section arcs checked. Plasma Accelerator card matches variable 1/2/3-turn charge profiles 1d10+4/2d10+8/4d10+12, each minus range; Twin Array matches the shared card.

- Original PDF SHA-256: `6a449d0d1f1d159ef255e035f9a13eee8dce87bb829ad81c83dfdd0cb8e3a548`.
- Reviewed ship JSON, static SVG and live SVG Git blobs: `484288723620628c9a2b0f51c72d9a3b757a7a1f`, `9f6a990c7a6680883b84283bd58582040a634ed0`, `ba3f24f65005a7254c71cc86668f1d6bc494d5c1`.
- Static SVG regenerated from the original PDF with PyMuPDF; Git blob SHA-1 exactly matched; generated SHA-256 `67c767f951f0001f139f3e31fb0117dbe86ac31dd287822a16a2dcc8eba95e3c`.
- 43 physical systems, 24 weapons; 728 system cells plus 40 shuttle cells; 21 ten-point megaboxes, weighted system capacity 917. The two sensor power diamonds excluded at (220.5,466.75,234,480.25) and (385.25,466.75,398.75,480.25).
- Independent PDF vector extraction: four-segment filled 6.75-point and 13.5-point squares, tolerance 0.05 pt, excluding those two diamonds. Count 768, FNV-1a 32-bit per-coordinate-set key (coordinates rounded to 0.01 pt), modular sum 2420634336, XOR 1924332134; independently computed from GitHub JSON gave identical values. These are geometry comparison diagnostics, not cryptographic hashes.
- All 1820 editable path `d` values appear in the static artwork. Both viewBoxes 0 0 612 792. Editable text and mapped font declarations checked; candidate-specific browser glyph rendering is not independently verified in this session.

## Rules and handoff

Compendium PDF pp115–117 explicitly identifies Kraken (six sides) and Marcanos (four sides), defines section-wide weapon arcs and armour, ten-point megaboxes, and connected but independently damageable reactors. Zero extra power, N/A manoeuvring and no initiative retained; numeric stationary adapters are not printed statistics. Standard source-reviewed import may proceed once original PDFs are available to the importer and candidate-specific typography checked. No new 3D model required. The earlier scoped PR #204 checks are historical evidence only; no new runtime checks run locally (GitHub DNS unavailable). The receipts in the two draft bundle directories record the actual comparison; no runtime activation, no approval fingerprints fabricated.

## Dargan connection boundary

Current main already contains shared CSS rules, battle initialisation, observation, grouped tier resolution, private projection, owner-only programming and restricted interactive research. No duplicate implementation needed. However `shared/ship-mechanic-registry.mjs` does not register the draft's `chameleon-sensor-suite` ID; `shared/fleet-setup.mjs` explicitly rejects CSS fleet entries, `shared/ship-activation.mjs` unconditionally blocks CSS hull activation, and `shared/automated-battle.mjs` rejects normal CSS battle views. `shared/battle-view.mjs` still projects actual trial condition, damage, declarations, pending choices and attacks; `shared/chameleon-privacy.mjs` and `shared/chameleon-interactive-research.mjs` provide the restricted projection, not a complete normal-battle contract. Connect the reviewed Dargan sensor installation and mechanic ID only together with the ordinary owner/opponent projection, safe journal/dice/declaration/choice handling, setup programming and guided/combat-tier routing, then run the focused privacy and integration tests. Do not simply remove the explicit gates; existing tests require them until the normal path is safe. No CSS code changed in this review PR.
