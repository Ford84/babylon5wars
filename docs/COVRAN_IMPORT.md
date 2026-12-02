# Covran Scout import

The supplied `Covran_Native_Import.zip` was checked against the current importer and reopened original `Ships of the Fleet/centauri covran scout.pdf`, Version 2: 2E/SF, page 1. The official sheet spells the name **Covran**. Its SHA-256 is `16164d2d1c02a49d838c958d134ee172a5e3e4922214e2bb86893994b6421311`.

All 399 prepared damage rectangles match original 6.75-point vector squares. The record has 24 systems and eight mounts: four Twin Arrays and four Guardian Arrays. Printed values include 730 points, ELINT, 14 EW, 8 engine thrust and efficiency 3/1.

## Integration corrections

- The single printed side chart is explicitly supplied as port and starboard charts, so side hits select the appropriate side structure.
- Jump engine kind and ID use `jump-engine` and `jump_aft_centre`; the aft chart uses the existing `jump_drive` token.
- Retro-thruster and Guardian hit candidates derive from physical systems, supporting one retro thruster and four independently tracked Guardians.
- Engine free thrust, projected loss and purchased-thrust costs use each hull's printed values in both the authoritative command handler and power UI.
- Guardian modes are tracked per mount; switching disables only that physical mount for the existing one-turn delay. The legacy single `guardianMode` state remains supported. Offensive and defensive declarations and readiness consult the selected mount's mode.
- The model is rotated, centred and scaled to an 18-unit maximum extent with canonical -Z nose. The delivered original model is retained outside the repository unchanged. The importer bundle uses the new game-ready model.
- The source import bundle remains disabled for the importer's safety gate. Runtime activation, if present, is a separate change; user visual/gameplay acceptance remains pending.

Dry run and apply were executed successfully using `scripts/import-ship.mjs`. No combat points, armour or damage squares were inferred. The 33% limited-deployment annotation is retained as metadata; fleet enforcement remains unimplemented.

## Verification and limits

`tests/new-ship-preparation.test.mjs` checks damage selection, points/EW, native model images/UVs, engine power and independent Guardian switching through two battle turns. Existing Mograth Guardian compatibility tests are retained. The live SVG has 149 editable text elements and passes the same element/attribute allow-list shape expected by `ScsArtwork`.

The cloud browser could not reach the local preview server; actual WebGL rendering, editable-SCS activation, font fidelity and overlay appearance are not browser-verified. Do not describe static/XML checks as browser verification. Manual acceptance should check all four Guardian selectors, port/starboard hit choices, ELINT sharing/disruption and jump operations.

## Runtime manual-testing activation

Release 0.8.2 enables the reviewed Covran runtime record for fleet selection and existing automatic combat paths. The original source bundle stays disabled and unchanged by activation. This is not a claim of completed browser acceptance; `manualTestingPending: true` and `browserVerified: false` remain explicit.
