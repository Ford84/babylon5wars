# Centauri Stage 7: Astur, Falenna and Garut imports

Seven source-reviewed SCS configurations were imported and enabled into this working tree with the source-reviewed importer contract:

| Hull configuration | Systems | Weapon mounts | Hull boxes | Small-craft boxes |
|---|---:|---:|---:|---:|
| Astur 1860 | 27 | 7 | 477 | 237 |
| Astur 1985 | 29 | 9 | 473 | 237 |
| Astur 2005 | 29 | 9 | 465 | 237 |
| Falenna 1857 | 22 | 7 | 319 | 66 |
| Falenna 1975 | 24 | 9 | 315 | 66 |
| Garut 1966 | 32 | 10 | 1,106 | 72 |
| Garut 2006 | 33 | 11 | 1,108 | 72 |

The original PDFs were hash-matched to their source records and reviewed against every configuration's statistics, manoeuvring tables, system values, weapon cards/mounts/arcs, hit charts, hangars, printed refits and SVGs. Stage 6 standalone browser renders were visually checked at full page size. The original unembedded font identities map to the existing five project faces: City, Badloc ICG, OCR-A BT, Engravers Gothic BT and Omni Black. No font was introduced. Per-configuration entries are in `docs/historical-scs/typography/`.

Astur's two 12-space side hangars and 24 printed Lakrit tracks support a 12-craft capacity per side bay; its five ordinary shuttles remain in the primary bay. Falenna's forward 14-space bay contains six fighters, six Lakrit assault shuttles and two ordinary shuttles. Garut's 10% deployment restriction is stored in `limitedDeploymentPercent` and grouped under the 1966 family; ELINT is represented by the existing `elint` field. Its 2006 primary hit 9 selects installed Light Particle Beam 11.

Runtime prerequisites are present: Lakrit carrier launch/recovery, boarding and firing are covered by the existing focused test modules, and Garut's source-fingerprinted enormous-hull path is guarded by `shared/mobile-enormous-hull.mjs`. The importer dry run reported `ready: true` for all seven with supported mechanics and no development routes. The batch importer was then applied parent-first and registered/enabled all seven in one operation.

## Verification status

- Importer dry run and apply: passed, 7/7 registered and enabled.
- Focused Lakrit and Garut runtime tests: 12/12 passed (`lakrit-assault-shuttle`, `lakrit-carrier-integration`, `garut-import-capability`, `mobile-enormous-garut`).
- Activation fingerprint verification: 189 imported hulls checked, zero issues.
- Strict asset audit: 548 assets checked, zero errors, zero warnings.
- Production build: passed; Vite reported its existing large-chunk advisory.
- Typography metadata validation: all seven records passed and declare the same five existing source faces.
- Standalone historical SCS screenshots: passed and visually reviewed.
- Registered-game historical typography browser check: not run. This checkout has no local Playwright package; `/usr/bin/chromium` is a broken wrapper whose target `/usr/lib/chromium/chromium` is missing. The earlier standalone browser renders are evidence for visual review, but do not replace the consolidated merge-gate check.
- Pull request, remote branch update and merge gate: not yet completed from this checkout.

The registered-game browser check must pass before merge; do not waive it based on the earlier standalone screenshots.
