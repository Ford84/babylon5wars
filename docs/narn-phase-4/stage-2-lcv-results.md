# Stage 2 — Narn LCV registration results

7 December 2026. Tested integration commit: 472c9edd390082897ae9c83b16228a1680e4b1eb. Source review and registration workflow: https://github.com/Ford84/babylon5wars/actions/runs/47845994088 (job 146721779342, success).

- Exact source archive and regenerated artwork checks passed.
- Canonical importer registered and enabled eight LCVs; no development entries returned by that batch.
- Focused LCV, civilian, privateer and shared Minbari tests: 23 passed, zero failed.
- Eight registered Narn LCV guided battle acceptance tests: eight passed, zero failed.
- Activation verification: no issues. Production build succeeded.
- The activation manifest at the tested commit contains 39 Narn entries. The five remaining pending ship configurations are not enabled by this stage.
- Reuses the existing combined Control/Drive, EW, damage and movement implementations. No duplicate LCV engine.
- Source originals preserved; called-shot interface and dedicated models remain separate work.
- PR #142 marked ready for review. Initial pull-request workflows reported action_required with no jobs; consolidated merge gate and production deployment have not yet been verified.
