# Phase 9A — final standalone artwork acceptance

Accepted 12 December 2026: Civilian Freighter, Virlisi Logistics Ship and Orto Troop Transport, for the exact reviewed SVG bytes in the [corrected artifact](https://github.com/Ford84/babylon5wars/actions/runs/49009042083/artifacts/16631178906). [Successful importer and browser preflight](https://github.com/Ford84/babylon5wars/actions/runs/49009042083), transfer branch commit e9d06a1add3fe6da583691a456c0cbd96f4c8dd6. No original PDFs or fonts committed; no registration or deployment.

Compared original PDF rendered at 2x with actual final live and outlined static SVGs rendered in standalone Chromium at 1224 × 1584. Full sheet and native-resolution top datacard comparisons inspected; all hull/craft damage rectangle edges verified in both final browser images (minimum dark-border coverage 100% using ±2 px edge strips, threshold grayscale <150). All visible text nodes use custom fonts, confirmed with Chrome DevTools Protocol; exact PostScript identities verified. No substitutions in the static artwork, which outlines the actual bundled fonts. Title, counter, movement table, armour, system ratings, section labels, weapon numbers/arcs, hit charts and craft panels visually reviewed. Original unembedded font renderer substitutions differ from restored actual fonts. Accepted for the specific SVG byte hashes only; no registry or production change.

| Hull | Hull/craft physical cells | Static/live artwork | Standalone Chromium fonts | Importer dry run |
|---|---:|---|---|---|
| Centauri Civilian Freighter | 289 | Accepted | Passed | Passed |
| Centauri Virlisi Logistics Ship | 746 | Accepted | Passed | Passed |
| Centauri Orto Troop Transport | 829 | Accepted | Passed | Passed |
| Total | 1864 | 3/3 | 3/3 | 3/3 |

## Source-specific corrections and acceptance limits

- **Centauri Civilian Freighter:** Exact Raiders-2 PDF has incorrect Engravers Gothic ToUnicode mapping: Q–T mapped back to printed digits 1–4, a–f to cargo labels A–F, 38 positioned characters total. Verified against original rendering; no movement of glyph origins. Both final renders show correct armour, thrust, transfer and power ratings. Exact review: [typography](historical-scs/typography/centauri-civilian-freighter-v1-2e-rp2.json).
- **Centauri Virlisi Logistics Ship:** Original Showdowns-8 glyph labels, rotated port/starboard section titles, six numbered beam mounts, cargo and ordinary shuttle panels retained. No character remapping necessary. Exact review: [typography](historical-scs/typography/centauri-virlisi-v3-2e-s8.json).
- **Centauri Orto Troop Transport:** Original WCR glyph labels, six numbered mounts including smaller side-projector tracks, rotated section titles, forward cargo shuttle and Lakrit panel retained. No character remapping necessary. Exact review: [typography](historical-scs/typography/centauri-orto-v3-2e-wcr.json).

The earlier preflight rendered incorrect Freighter armour characters because its PDF ToUnicode map maps raw 0x31–34 to Q–T and 0x41–46 to a–f. The correction is limited to the exact source SHA-256 and Engravers Gothic spans; the code asserts all 38 original affected characters. The final corrected artifact was downloaded and inspected, rather than relying on successful CI alone. There is no visual approval of the earlier artifact. The independently checked live and static artwork is accepted; canonical registration, in-game component rendering and consolidated integrated regression remain subsequent gates. Seven other Stage 1 configurations are outside this review. Do not use this document as a fabricated full canonical source-review receipt or automatically activate a hull.

## Canonical registration

Registered on the Phase 9A branch by the canonical batch importer, commit 6540fee4544b8873110c886a26e41de1f6d9bd46. Exact source/artwork/record hashes checked before registration. [Registration run 49011042986](https://github.com/Ford84/babylon5wars/actions/runs/49011042986) passed activation audit and 33/33 targeted tests; the initial run registered in an ephemeral checkout but did not commit because the new test incorrectly supplied expanded runtime weapon records to the source validator. Corrected test uses the authoritative source record; no weakened validation. New cargo shuttle types use tactical tokens instead of unrelated assault-shuttle models. All three hull models remain deferred. Integration isolated on current main baseline, preserving other pending Stage 1 work in PR #296. Final integrated browser checks and consolidated merge gate remain required. One-time registration workflow removed from proposed production changes; its history remains available at the recorded run.
