# Animated 2K planet graphics

The six high-resolution GLB assets imported by PR #289 are selected by default on the 3D tactical map. **Planet Graphics Quality** is a local browser preference: High (2K Animated) or Standard. It persists independently of battles, accounts, and server-owned terrain. Standard uses the existing asset paths; the map geometry and hazard hexes are identical in both modes.

High models use /models/terrain/high/ and preserve the original texture dimensions (up to 2048 × 2048) and embedded GLTF animation clips. GLTF clips play at a common nominal six-hour cycle on independently cloned planet scenes; all tracks share one mixer time scale, preserving relative surface and cloud motion. Normalisation and board placement use separate wrappers so animation does not overwrite the centre or radius. Rendering is demand-driven, capped at approximately 30 FPS while animated bodies exist, and elapsed time is paused in hidden tabs. At most two planet load jobs run concurrently per map generation. The reference-counted model cache shares repeated asset URLs and releases resources when bodies are removed, quality changes, or the map closes.

A failed high-quality load retries the existing standard GLB. If both fail, the existing coloured geometric proxy and authoritative overlay remain. No terrain rules, save formats, gravity/atmosphere mechanics, ship assets, or 2D maps change.

The six original high assets and their attribution/manifest remain under public/models/terrain/high/. They are optimised for download/storage, not GPU texture memory; no KTX2 conversion or claim of equal performance to Standard is made. High assets range from approximately 6.8 to 22.6 MB compressed each. Standard is available to users on limited bandwidth or lower-spec hardware.

## Planet rotation

| Planet | Target cycle (seconds) | Mixer speed for a five-second source |
|---|---:|---:|
| Continental | 21,600 | 0.023148% |
| Gas Giant | 21,600 | 0.023148% |
| Frozen | 21,600 | 0.023148% |
| Lava | 21,600 | 0.023148% |
| Barren | 21,600 | 0.023148% |
| SMAC | 21,600 | 0.023148% |

The renderer computes the mixer time scale as the longest actual source clip duration divided by the approved target cycle. This avoids hard-coding a five-second duration for future replacements. An animated Standard asset or fallback uses the same policy; a static asset remains static. The nominal six-hour rotation is a visual compromise (60 degrees per hour for a single full rotation), not a physical day length or game mechanic. Changing mixer time scale does not increase rendering frequency or asset complexity. Frame throttling and the existing large-delta clamp can make playback slower under load; they do not accelerate it. No asset binary or keyframe is modified.

## Verification

The scoped consolidated regression gate covers:
- Manifest checksums, original animation channel counts, both asset paths and the persistent setting.
- Three.js clone animation, actual angular displacement for all six target periods in both quality modes, preserved relative cloud motion, fallback, stale loads, resource release and frame cancellation.
- The animated-planets browser suite loads all six actual high-resolution files via the real tactical map; checks animation frames, reports actual source clip duration and applied mixer time scale, verifies the target cycle, the Standard preference across reload, forced high asset failure, and removal/cache cleanup. Screenshots and results are retained in the existing browser artifact.

Run the focused browser suite with the repository's installed Playwright tooling: `node scripts/run-ci-browser.mjs animated-planets`. The production deployment remains a separate release operation; passing local/CI browser checks does not prove live Cloudflare asset delivery.
