# Babylon 5 Wars — development instructions
1. Read docs/development-map.md first; use docs/architecture.md for current boundaries. Read docs/project-status.md for outstanding work. Open other guides only when relevant.
2. Identify the smallest affected module, its callers and relevant tests. Use targeted rg searches and line ranges; avoid full repository scans, generated SVGs, binaries, lockfiles and repeated whole-file reads.
3. Prefer local checkout and patch-based edits; batch related changes into one commit when tools permit. Use Chat for bounded changes, source research and asset preparation; reserve Work for complex cross-module changes and browser testing.
4. Preserve gameplay, UI, saved state compatibility, ownership and hidden orders. Reuse authoritative shared mechanics and catalogues. Do not refactor unrelated code.
5. For rules changes reopen original sources; record publication, edition/page, interpretation and tests in docs/rules-index.md. Never invent missing ship data.
6. For new ships follow docs/ship-import-guide.md. Stage source-reviewed and visually reviewed availability in the same PR as the import; the consolidated PR gate checks actual SCS, model, battle and fleet selection. Static fallback is not proof.
7. Route testing by actual changed domain. Only ship data imports/activation need full ship acceptance. Gameplay/rule edits use directly relevant fast checks; full regression is optional diagnostic. Importer/CI, model-only, documentation and presentation edits use fast relevant checks without gameplay or Designer suites. Designer verification runs only for actual Designer-related changes. No repeat acceptance after merge or at deployment.
8. Report changed files, tests, commit, deployment, blockers and decisions. Update only relevant documentation. Keep current status concise; historical results must identify the tested commit.
9. Never expose secrets, delete production data without explicit approval, or silently weaken tests. Do not claim Work quota savings from code-size metrics alone.

10. Preserve historical evidence and immutable source/record/asset fingerprints. New merge-gated review records are declarations, not fabricated passing test results; GitHub records actual CI results for the exact integrated PR revision.
11. Stage final availability and review metadata together with source/data/assets in one PR using npm run stage:ship. Never merge a disabled candidate solely to trigger acceptance, and never require a second promotion PR. Unsupported or unreviewed candidates stay disabled.

12. Require Consolidated merge gate before merge; it uses the scoped fast or game path. Local preflight is optional preparation; do not run full regression for importer/model-only changes or unrelated edits. Never bypass required checks.

13. For new or replacement 3D models use docs/model-replacement-guide.md and npm run import:model or the permanent Import or replace 3D model workflow. No ship/SCS or activation PR is required for model-only changes. Calculate checksums automatically, keep identity and aliases, check orientation; ownership, licence and redistribution declarations are optional and never import gates, retain existing tactical performance where applicable, invalidate stale GPU variants and require one integrated PR gate. Do not repeat regression during preparation or after merge.
