# Unused model asset retirement — 16 December 2026

Owner requested deletion only where models are not used by a terrain or SCS association. Main baseline: `5de9ff54705ff69be2c3cca99be6fca7686aa70a`.

Retire five obsolete terrain binaries (32,281,841 bytes): legacy Continental/Frozen standard and high GLBs are replaced in every quality tier by Earth/Theia; the original dense asteroid model is replaced by the shared rock scene library. Keep all six terrain identities and all current quality and fallback paths. Preserve prior attribution and checksum records in the manifests' retired entries.

Retire the hidden sheet-pending Sharlin banded alternative (12,024,783 bytes). Its original registration and receipt are retained in model-imports.json's append-only retirements. The verifier checks exact previous bytes, lack of active hull/preview/SCS/quality references, and actual removal. The standard Sharlin remains. The Morshin side/tall alternatives have explicit Morshin SCS aliases and are retained, even though the main viewer exposes only the original AoG model.

Remove three historical import binaries (18,723,980 bytes) from already integrated Covran, Maximus and White Star bundles. The Maximus binary is identical to the public copy; Covran and White Star are superseded. Keep source PDFs, ship JSON, editable/static SCS and historical audit records intact. The old Centurion binary is still used by a regression checking original embedded textures and transform; retain it as a test fixture, not a runtime asset. If reproducing any historical bundle exactly, restore its removed model from the baseline, not the current live model: `git restore --source=5de9ff54705ff69be2c3cca99be6fca7686aa70a -- <path>`. These archival bundles are not intended to be reapplied to an already registered hull.

Removed paths:
- `public/models/terrain/asteroid-field.glb.gz`
- `public/models/terrain/planet-continental.glb.gz`
- `public/models/terrain/planet-frozen.glb.gz`
- `public/models/terrain/high/planet-continental.glb.gz`
- `public/models/terrain/high/planet-frozen.glb.gz`
- `public/models/ships/minbari-sharlin-banded-textured.glb.gz`
- `ship-imports/covran/centauri-covran-painted.glb.gz`
- `ship-imports/maximus/centauri-maximus-painted.glb.gz`
- `ship-imports/white-star/minbari-white-star-textured.glb.gz`

Total removal from the current tree: 63,030,604 bytes (63.03 decimal MB); public asset reduction 44,306,624 bytes. Git history remains intact. No active ship model, SCS, terrain mechanics, animation timing, or tactical/GPU derivative is changed. Regression and merge gate must pass before merge; no deployment claimed.
