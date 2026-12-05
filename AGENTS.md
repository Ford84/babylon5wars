# Babylon 5 Wars — development instructions
1. Read docs/development-map.md first; use docs/architecture.md for current boundaries. Read docs/project-status.md for outstanding work. Open other guides only when relevant.
2. Identify the smallest affected module, its callers and relevant tests. Use targeted rg searches and line ranges; avoid full repository scans, generated SVGs, binaries, lockfiles and repeated whole-file reads.
3. Prefer local checkout and patch-based edits; batch related changes into one commit when tools permit. Use Chat for bounded changes, source research and asset preparation; reserve Work for complex cross-module changes and browser testing.
4. Preserve gameplay, UI, saved state compatibility, ownership and hidden orders. Reuse authoritative shared mechanics and catalogues. Do not refactor unrelated code.
5. For rules changes reopen original sources; record publication, edition/page, interpretation and tests in docs/rules-index.md. Never invent missing ship data.
6. For new ships follow docs/ship-import-guide.md. Verify actual SCS activation and model rendering; static fallback is not proof of success.
7. Run focused tests then asset audit, full tests and build as appropriate (docs/testing-guide.md). Verify Cloudflare deployment separately from GitHub CI. Do not claim unobserved results.
8. Report changed files, tests, commit, deployment, blockers and decisions. Update only relevant documentation. Keep current status concise; historical results must identify the tested commit.
9. Never expose secrets, delete production data without explicit approval, or silently weaken tests. Do not claim Work quota savings from code-size metrics alone.
