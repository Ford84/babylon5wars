# Small craft texture update

Prepared from the approved conversation previews on 3 December 2026.

- Larisi Shuttle: replace the current gzip GLB at its existing path. Violet painted hull, champagne-gold band, dark forward housing and six white light slits. Colour, metallic/roughness and emission maps are embedded. Existing vertex positions, bounds and axes are retained; Blender removed 23 duplicate faces, preserving every unique original triangle. The existing map and Centauri model viewer both resolve this asset.
- Minbari Flyer: add the textured model to the Minbari model viewer using the shared small-craft asset registry. Pale lavender armour, organic violet markings and blue fins. The colour texture is embedded. This is a presentation asset; combat-flyer purchasing and White Star launch mechanics are still separate staged work.

Source Larisi asset: main at 0c91160ecfda141d4c3bb5b11d6653da3b027db7. Source flyer geometry: supplied Minbari-Flyer-RC2-NH.stl.

Both assets retain the existing glTF 2.0 + gzip loading format. No external image requests or new model loader are needed.

Validation results are reported in the associated pull request. Rendered Blender previews have been inspected; in-game browser rendering and visual acceptance remain pending. This branch is prepared for the next application update.
