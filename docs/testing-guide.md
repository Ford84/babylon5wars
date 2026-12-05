# Testing and deployment
Install locked dependencies with npm ci --no-audit --no-fund. Use Node 22 (CI). For a focused test use node --test tests/<relevant>.test.mjs; discover actual filenames with rg --files tests before running.
| Change | Known test files / search |
|---|---|
| Hull records | ship-validation.test.mjs, ship-assets.test.mjs |
| Models | model-registry.test.mjs, asset-audit.test.mjs |
| Weapons | weapon-catalog.test.mjs; search targeting/resolution tests |
| Fighters | fighter-catalog.test.mjs, rutarian-data.test.mjs, fighter-armour-erosion.test.mjs, fighter-special-damage.test.mjs |
| Battle/API | automated-battle.test.mjs, automated-api.test.mjs, worker-smoke.test.mjs |
| UI/SCS | browser smoke test; structural tests alone cannot prove rendering |
Before release: npm run audit:assets && npm test && npm run build. Optional strict asset audit fails on warnings. Do not suppress failures or change assertions merely to pass.
GitHub regression workflow and Cloudflare production build independently validate main. Confirm actual run conclusion, test counts, pushed commit and Cloudflare build matching that commit. A successful GitHub build is not proof of deployment.
Browser checklist: login, fleet setup, phase progression, model facing/scale, SCS editable artwork and fonts, damage crosses, fighter launch/attack/interception/drop-out/recovery. Record scenario and exact build. Never delete production battles or accounts for testing without explicit approval.
Stage 15: npm run scenario -- --list, --all or a scenario ID. scripts/battle-scenarios.mjs contains deterministic command-level and subsystem scenarios; tests/battle-scenarios.test.mjs checks repeatability. No production database access. Browser checks, full carrier launch/recovery and ELINT battle scenarios remain outstanding.

Efficiency programme: tests/hull-acceptance.test.mjs automatically runs the common data/condition/weapon checks for each playable hull. Retain specific scenario and browser tests; this is not universal gameplay acceptance. npm run profile:models reports model bytes, mesh triangles and image bytes; CI publishes JSON for repeatable comparison. tests/battle-persistence.test.mjs verifies null-safe changed-row updates.
