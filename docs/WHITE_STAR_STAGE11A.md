# White Star Stage 11A — repository staging

Base: 0.8.2, commit `0c91160ecfda141d4c3bb5b11d6653da3b027db7`.

## Scope

- Nine shared rules modules and nine test files imported byte-for-byte from White_Star_Stage10_Combat_Flyers.zip. Original Git blob IDs were checked during transfer.
- 99 standalone tests, plus three repository-specific staging safety tests using the real Version 3 SCS source cards.
- The two advanced weapon source cards are copied unchanged (apart from staging verification metadata) into IMPORTED_WEAPONS / STAGED_WEAPON_CATALOG. The standard import CLI intentionally rejects their unsupported modes and advanced fields. Do not call this an executable weapon import.
- All original SCS vector assets, ship data, ship availability, existing gameplay modules, database migrations, package version and production deployment configuration are unchanged.
- The archived cumulative integration notes are preserved in [WHITE_STAR_SYSTEMS_REFERENCE.md](WHITE_STAR_SYSTEMS_REFERENCE.md). Statements there about no GitHub changes refer to the previous standalone preparation stages.

## Validation

Run `npm test`, `npm run audit:assets`, and `npm run build` in the full repository. The standalone suite passed 99/99 locally; the full suite is expected to contain 548 tests (446 existing + 99 imported + 3 staging checks), subject to actual CI results.

## Activation gates

Keep Pulse and Sustained unsupported in weapon-modes and Molecular unsupported in weapon-types until their authoritative combat paths and regressions are ready. Never enable a hull merely by changing flags. Later stages must manually promote reviewed cards into the executable catalogue, with no duplicate staged IDs.

Next: 11B power and persistent state; 11C shields, adaptive armour, jammers; 11D weapon resolution; 11E movement; 11F Combat Flyers; 11G tractor operations; 11H original vector SCS and interface. Stage 12 is full gameplay regression and explicit activation. Prepared helpers accept verified server-side geometry and condition inputs; they must not trust client-provided flags.

Remaining rules uncertainties are retained in the archived reference notes: sustained continuation/arc history; precise numbered Flyer firing arcs, linked fire and dropout exceptions; tractor relative velocity and maintenance power, mixed manoeuvres; specialist criticals and atmospheric/skin-dance effects. These are not resolved by staging the code.
