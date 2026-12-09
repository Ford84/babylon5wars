# Babylon 5 Wars — development instructions
1. Read docs/development-map.md first; use docs/architecture.md for current boundaries. Read docs/project-status.md for outstanding work. Open other guides only when relevant.
2. Identify the smallest affected module, its callers and relevant tests. Use targeted rg searches and line ranges; avoid full repository scans, generated SVGs, binaries, lockfiles and repeated whole-file reads.
3. Prefer local checkout and patch-based edits; batch related changes into one commit when tools permit. Use Chat for bounded changes, source research and asset preparation; reserve Work for complex cross-module changes and browser testing.
4. Preserve gameplay, UI, saved state compatibility, ownership and hidden orders. Reuse authoritative shared mechanics and catalogues. Do not refactor unrelated code.
5. For rules changes reopen original sources; record publication, edition/page, interpretation and tests in docs/rules-index.md. Never invent missing ship data.
6. New ships: follow docs/ship-import-guide.md. Transcribe original SCS, reuse/implement required modules, generate SVG, independently double-check source and register with npm run import:ship -- BUNDLE --apply. Models are optional; unsupported rules remain pending.
7. Route testing by changed domain. Ship imports use focused source/registration checks; test only new or changed mechanics. Full battle/browser/Designer suites are manual release diagnostics, not ship import gates. No repeated acceptance at deployment.
8. Report changed files, tests, commit, deployment, blockers and decisions. Update only relevant documentation. Keep current status concise; historical results must identify the tested commit.
9. Never expose secrets, delete production data without explicit approval, or silently weaken tests. Do not claim Work quota savings from code-size metrics alone.

10. Preserve historical review records. New imports use a single source-reviewed receipt, tied to the original PDF, data and SVGs. Never claim tests ran when they did not.
11. Register reviewed data and availability in one operation. No separate stage/accept/activate cycle. Existing disabled legacy imports may use the source-review compatibility command.

12. Require Consolidated merge gate before merge; it uses the scoped fast or game path. Local preflight is optional preparation; do not run full regression for importer/model-only changes or unrelated edits. Never bypass required checks.

13. For new or replacement 3D models use docs/model-replacement-guide.md and npm run import:model or the permanent Import or replace 3D model workflow. No ship/SCS or activation PR is required for model-only changes. Calculate checksums automatically, keep identity and aliases, check orientation; ownership, licence and redistribution declarations are optional and never import gates, retain existing tactical performance where applicable, invalidate stale GPU variants and require one integrated PR gate. Do not repeat regression during preparation or after merge.

14. Historical SCS reconstruction: the mandatory typography review in docs/ship-import-guide.md §3a applies to every historical configuration, including replacements of existing sheets. Use the actual source font identities, preserve glyph positions and refit geometry, and require the focused historical typography browser check in the consolidated gate. Never accept renderer-substituted outlines as verified typography.
