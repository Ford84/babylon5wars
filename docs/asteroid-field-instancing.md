# Textured asteroid field instancing

The previous terrain renderer only placed the detailed field asset on three hexes, replacing every further hex with a procedural proxy. This change eliminates that cap without changing authoritative terrain footprints, rules, hazard strength or individual asteroid selection.

All field hexes use asteroid 10 (1,472 triangles per rock in the existing source catalogue), reusing the same geometry and material through GPU instancing. The existing scene library is cached and shared with individually placed asteroids. No new binary asset is needed. A deterministic per-hex seed controls position, elevation, rotation and scale; growing a field retains the prefix of positions in existing hexes. In detailed graphics modes, a proxy is used while the asset loads or when loading fails. Performance mode intentionally retains procedural proxies without loading the rock library. The density table is the full-quality baseline; balanced and performance modes scale it by their existing tactical density settings, retaining at least one rock per occupied hex.

| Field hexes | Rocks per hex |
|---|---:|
| 1–5 | 48 |
| 6–20 | 32 |
| 21–50 | 20 |
| 51–100 | 12 |
| 101+ | max(1, floor(1200 / hexes)) |

The budget controls geometry workload, not just draw calls. Very large maps necessarily exceed 1,200 instances if more than 1,200 hexes are occupied; a minimum of one textured rock is retained per hex. These are provisional density targets, not measured FPS guarantees. The ten individual asteroid models and original field asset remain unchanged. Instanced buffers are disposed on terrain removal; shared resources remain owned by cache leases.

Focused tests cover 1–640 hexes, shared materials and geometry, deterministic transforms, fallback and disposal. Existing animated terrain browser coverage checks actual library loading and 12/64-hex fields and captures screenshots. The central planners already route these files to the applicable regression and browser groups. No performance benchmark or browser result is claimed before CI. Reconciliation retains the current main renderer and its graphics controls and adds a regression test for balanced and performance modes.

## Follow-up: individual asteroids and spatial batches

PR #304 already implemented textured field instancing and global density. This follow-up replaces the remaining individually cloned rock scenes with GPU instance buffers grouped by source variant/primitive and spatial chunk. All ten original scene selections, source hierarchy transforms, position, radius and facing are preserved. Individual rocks are not density-sampled. Performance mode keeps its existing proxy-only policy, now with instanced proxies, and every placed rock remains represented.

Fields and individual proxies/models use a single spatial group for up to 32 entries and 192-world-unit grid chunks for larger sets. Each instance buffer has a conservative bounding sphere and box for ordinary Three.js frustum culling; no custom per-frame visibility loop or new gameplay state is introduced. The density budget remains global, not per chunk, and stable per-cell random sequences are unchanged. Both model and proxy batches release their instance buffers; cached model geometry, material and texture ownership remains with the existing asset lease. A missing individual variant keeps the full proxy set rather than displaying a partial layout. Existing celestial animation/LOD remains untouched.

New tests compare all ten variants with the prior clone transforms (including nested meshes), verify global density, deterministic matrices, independent frustum culling, fallback, cleanup and stale loads. Existing browser acceptance now covers individual asteroid GLB loading and multi-batch 64-hex fields. Chunk size is an initial engineering choice; actual hardware FPS improvement is not yet measured.
