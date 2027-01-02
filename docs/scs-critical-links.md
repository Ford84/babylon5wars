# SCS component critical links

Every catalogue ship component and weapon card has a critical profile link.
Open the [artwork catalogue](../assets/scs-catalogue/index.html), select an
item and expand **Linked critical profile**. The panel shows the table,
specialised rule reference or review status.

```sh
python3 scripts/scs-catalogue/compose.py critical component-raider-battlewagon-v3-2e-sf-w-01
python3 scripts/scs-catalogue/compose.py critical sensors
```

The command returns the profile ID, status, applicable weapon ID and table
rows where a display table exists. Specialised effects can depend on hull
and current system state. Refer to the linked resolver for those cases.

## Links and rules

- `shared/critical-profiles.mjs` selects profiles by system kind and weapon
  characteristics.
- `shared/critical-tables.mjs` contains the shared display tables.
  `shared/rule-tables.mjs` uses them for the game’s critical table view.
- `shared/ship-condition.mjs` and its specialised modules apply the actual
  critical effects.
- `assets/scs-catalogue/critical-links.json` is the generated catalogue
  snapshot. It includes alternative reactor outcomes and engine secondary
  rows where applicable.
- `assets/scs-catalogue/critical-component-overrides.json` maps the curated
  artwork that lacks a source-index system kind. The Confederation phaser
  and photon links follow the registered Constellation mounts. The generic
  interceptor artwork retains both candidate weapon IDs until a mark is chosen.

Composed SVG groups carry `data-critical-table-id`,
`data-critical-status` and, where known, `data-critical-weapon-id`.
Conditional interceptor links also carry
`data-critical-weapon-candidates`. Sheet validation checks these against the
catalogue. The SVG stores references; the game’s damage resolver continues to
apply effects using the ship’s registered system and weapon IDs.

## Status

| Status | Meaning |
| --- | --- |
| `ordinary` | Shared table available, with contextual notes where needed. |
| `specialised` | A specialised resolver or conditional check governs the result. |
| `no-ordinary-check` | The current damage resolver excludes this kind from ordinary critical checks. |
| `conditional` | Candidate weapons share a displayed table; the exact weapon still needs selection. |
| `needs-review` | No supported link has been established. |

The generic regenerator artwork and the two indexed regenerative-generator
entries need review. Do not assign a projector or self-repair table without
confirming the source and resolver.

## Regenerate

```sh
node scripts/scs-catalogue/build-critical-links.mjs
node scripts/scs-catalogue/build-critical-links.mjs --check
python3 scripts/scs-catalogue/build-browser.py
node --test tests/critical-catalogue.test.mjs tests/scs-catalogue.test.mjs
```

The catalogue tests check every component link, the browser snapshot and SVG
metadata. Update the profile selectors and source references when adding a
new system type. Generated snapshots should be committed with the changes.
