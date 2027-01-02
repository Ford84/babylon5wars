# Heavy Gunboat Stage 5

## Result

The standard-period source bundle passes the importer dry run with no mechanical blockers. It is prepared for a single reviewed import when integrating the game. The working catalogue remains unchanged and no ship is enabled, pushed or merged by this stage. The generic tactical counter is intentional because no reviewed 3D model was supplied.

## Source decisions

The source is the Belt Alliance Heavy Gunboat, Version 2: 2E/SF2, page 1. Its SHA-256 is `2d1d8a197c02ea6f4c2b9bccbbcb0a75d09b7c5809a9f6ea064185b651abe559`. The original remains outside Git.

| Item | Stage 5 decision |
|---|---|
| Forward and aft chart result 18 | Both printed charts overlap at 18. Assign 18 to structure and 19–20 to PRIMARY Hit for continuous d20 coverage. This is a project interpretation; no publisher correction was found. |
| Interceptor history | Use the sheet's before-2235 note for a 2213–2234 prototype candidate and Mk-I from 2235. The supplement's before-2210 statement conflicts with the sheet. This date choice is a project interpretation. |
| Costs | The standard sheet prints 475 CP. The early candidate deducts 5 CP for each of two interceptor replacements, giving 465 CP. |
| Deployment | 33% Limited Deployment applies to the shared hull family. The official FAQ confirms the percentage. |
| Faction | Belt Alliance has its own fleet race entry. Its interceptors have active modes and receive no Earth Alliance interceptor web. |
| Complement | Six external fighter positions and two shuttles. External positions do not supply free fighters. |

The printed service year remains 2213. The standard candidate's service period starts in 2235. The early candidate is retained for review only and must receive its own historical artwork, period-specific source receipt and unique asset paths before a separate import. It is excluded from the standard import bundle.

Sources include *Raiders, Pirates & Privateers*, printed p. 23, and the [Agents of Gaming FAQ](https://www.agentsofgaming.com/b5w2efaq.htm), which confirms 33% deployment. The FAQ did not settle the overlapping chart entry or interceptor date.

## Artwork and checks

The editable and static SVGs are in the pending artwork directory. The source uses six unembedded font faces. The editable sheet uses the matching bundled fonts. The static sheet outlines the same faces at the source positions, including the italic note. The per-configuration typography record is in `docs/historical-scs/typography/`. Both source-scale renders were visually reviewed for text and geometry.

The browser test rendered the actual game SCS component using an unregistered fixture. Chromium confirmed six custom faces, 295 aligned ship and shuttle damage marks, four ammunition overlays and a working static fallback. Stage 4 retains 24 systems, 275 ship boxes, ten mounts and ammunition capacities 10/20/30/30. The 20 shuttle boxes and 90 ammunition boxes are separate from ship damage.

The application build passed with the existing large-chunk warning. All 64 focused tests passed. The static outline was reproduced with `scripts/outline-heavy-gunboat-artwork.py` and matched the reviewed SHA-256.

Focused tests cover the import schema, capability report, fleet setup, deployment family, faction web behaviour and CI routing. No full regression, remote test monitoring, merge or deployment was performed.

## Prepare the standard import

With the original PDF available locally, run

```sh
node scripts/prepare-heavy-gunboat-stage5.mjs /path/to/source.pdf /path/to/new-empty-bundle
node scripts/import-ship.mjs /path/to/new-empty-bundle
```

The preparation command checks the original PDF and both artwork hashes. The dry run reports `ready: true`, `registered: false`, `selectable: false`. The eventual reviewed import registers the standard hull and availability together. Require the consolidated merge gate before any merge. No import with `--apply` was performed on this checkout.
