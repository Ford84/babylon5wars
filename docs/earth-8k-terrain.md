# Optional 8K Earth terrain model

Ultra (8K Earth / 2K Others) is an opt-in local graphics preference. It uses Earth for the existing Continental terrain type; all saved terrain IDs, rules, footprints and default High (2K) behaviour are unchanged. Both GLBs are committed as verified raw assets; no runtime Dropbox dependency.

| Path (under public/models/terrain/high/) | Bytes | SHA-256 |
| --- | ---: | --- |
| earth_surface_8k.glb | 5043372 | 79bac3405d29afff92c7c714030f23bdceb24063a7fec38142e5aecd1151963c |
| earth_atmosphere_8k.glb | 25093500 | 745b190cf568954f94fbbab6225c9280e49943cdcc6e32b5a84d1307cad0f24e |

Both are raw GLB files; each is under 25 MiB. The renderer uses the surface-derived common pivot and scale, independently binds the original surface and cloud animation tracks with the same one-hour cycle (3,600 seconds, as for all planet types and quality settings), and uses the existing cache leases. If either part fails, it releases the pair and tries the existing complete 2K then standard models. The Moon has been removed.

Source: [Earth & Moon (8K) — Our Only Home](https://sketchfab.com/3d-models/earth-moon-8k-our-only-home-7d4d3a2df14c4b60a2b2e3546653f94a), [ADITYA 3D](https://sketchfab.com/aditya299792), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), as stated in source GLB metadata. Modification: separation into two files, Moon removed, original textures and animations retained.

Validation: existing terrain-models and terrain-model-layer tests check exact asset hashes and size, shared alignment, relative rotation and fallback. The existing central CI planners already select these test files and animated-planet browser suite. The existing animated-planets browser specialist now selects Ultra, asserts both real asset requests and successful combined rendering/animation counters, and saves earth-8k.png. Visual review must still confirm transparency and appearance; no passing WebGL run is yet recorded. Asset import run 48999591795 verified both original checksums, GLB headers, mesh and animation channel counts and the 25 MiB limit on commit ed4a88a8efca768c5a3e1d8d93cb24a73b6492c1.
