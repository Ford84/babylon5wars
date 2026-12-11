BABYLON 5 WARS – 2K OPTIMISED PLANET MODELS

Six self-contained glTF 2.0 binary models, gzip-compressed using the game's
existing .glb.gz naming convention. Decompress with gzip to obtain a .glb.
Each planet is centred independently; original surface and cloud meshes,
material parameters, geometry and animation keyframes remain intact.

Texture optimisation: WebP lossless encoding of selected maps after bounded
RGB rounding (maximum two levels out of 255); no image has been resampled.
All alpha values, emissive maps, packed roughness/metallic maps and original
JPEG bytes are preserved. The original 22 2048x2048 and five 1024x1024 maps
remain at their original resolutions. EXT_texture_webp support is required.
All six raw GLB and gzip file sizes are below 25 MiB. See manifest.json for
per-map errors, dimensions, checksums and per-model sizes.

This optimises downloads/storage, not GPU texture memory. KTX2 encoding was
not available in the preparation environment. The current game's loader
and planet animation playback have not been modified or browser-tested.
The intended integration is as optional high-quality planet assets alongside
the original standard-resolution models, rather than overwriting them.
The original animation timing is retained; playback speed should be set
in the game at integration time.

Source: Various Planets by feivelyn
https://sketchfab.com/3d-models/various-planets-73c6c24e7c40409cafc6adacd5d71ff5
Licence: CC BY 4.0 – https://creativecommons.org/licenses/by/4.0/
Changes: separated and centred each planet, optimised textures, repacked GLB.
Attribution and source metadata are retained in each model and manifest.
