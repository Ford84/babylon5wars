# Archived Centauri Stage 7 preparation (PR #310)

Historical evidence, not active implementation. Original draft head: `fefceb32b36bf10079305c3a20b93c1b6de4a480`. Successor [#337](https://github.com/Ford84/babylon5wars/pull/337) merged as `bba63581cd0c8ab1ab37774d4c8dc1064b5a84df`. The Phase 9H.1 research foundation in main supersedes the staged calculations. These archived files are byte-for-byte copies of their original Git blobs; JavaScript and test files deliberately end in .txt so they are not runtime modules or executable regression tests. The historical note's paths, draft claims and imports are retained verbatim.

| Original path | Archive file | Original Git blob SHA |
|---|---|---|
| `docs/centauri-stage7-specialist-warfare.md` | [centauri-stage7-specialist-warfare.md](centauri-stage7-specialist-warfare.md) | `1e4c946c8965544f67094ff385c125ba3d52d953` |
| `shared/centauri-stage7-source.mjs` | [centauri-stage7-source.mjs.txt](centauri-stage7-source.mjs.txt) | `c92e608565d0393de7e1948bba3c7ec68ec2c709` |
| `shared/mass-driver-rules.mjs` | [mass-driver-rules.mjs.txt](mass-driver-rules.mjs.txt) | `c524a3388f626c45f3405fe7a96264c013449277` |
| `shared/minesweeping-rules.mjs` | [minesweeping-rules.mjs.txt](minesweeping-rules.mjs.txt) | `a59594a9bb15557541a13ca7fc555e4a0ea5c589` |
| `tests/centauri-stage7-source.test.mjs` | [centauri-stage7-source.test.mjs.txt](centauri-stage7-source.test.mjs.txt) | `0ef411bc5ca2edee95a90d3584da7f47ce6d36ad` |

## Comparison with merged source preparation

Compared the original source-candidate module with `docs/centauri-phase9h-source.json`: the three original PDF SHA-256 identities, service years, combat points, hull/shuttle cell totals, variant parents and rarity, specialist shuttle characteristics, movement ratios and 19 printed weapon-arc associations agree. Both Mass Driver arcs remain unresolved. The original archive checksum, candidate transcription, hangar rates, historical deployment-family tests (including the Navask historical refit), and staged formula/test history remain available here for future source review. The later manifest contains detailed original geometry and supersedes earlier unverified arc metadata. The old rule helpers and tests are retained for provenance rather than duplicated in the active engine.

## Current scope and follow-up

Use `docs/centauri-phase9h.md`, `docs/centauri-phase9h-source.json`, `shared/specialist-warfare.mjs`, `shared/mass-driver-combat.mjs` and their integrated tests for current behaviour. The merged foundation covers research minefields, detection and locks, proximity and captor combat, Standard-mode stationary mine fire and specialist shuttle profiles. The original #310 tests are historical, not a new acceptance claim. Carry forward family caps, shuttle launch/recovery and upgrades, DEW and remaining mine fire, Mass Driver readiness/arc/fire resolution, source review, and registration in the later phases. No change to selectable ships, activation records, game rules, or runtime imports.

Original PDFs, fonts and external preparation ZIP referenced in the old documents are not copied by this archive. The original PR branch is retained.
