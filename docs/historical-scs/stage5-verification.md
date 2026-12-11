# Stage 5 — offline verification and candidate review

Status: **offline verified; runtime acceptance outstanding; do not merge as a completed artwork migration.**

- Stage 4 commit 92adac96e0ca694f4758a278428c5988479db039 passed Actions run 48770280718.
- Source PDF rectangles for all 24 registered variants across ten families match their registered damage and ordinary-shuttle rectangles at 0.001 pt precision (sorted four-edge FNV-1a fingerprints). Total: 11,415 cells.
- The previous 19 Stage 4 pairs passed standalone Chromium outline tests (9,543 cells per mode). This is not the actual game browser or bundled-font check.
- The Stage 5 review pack contains 24 revised static/live pairs and 24 previews, with 122 additional cleanup operations on the 19 batch candidates. All revised static renders passed the two-pixels-per-point edge/interior visibility check: 11,415/11,415. Five pilot configurations were regenerated alongside the batch.
- Font outlines use original embedded source glyph contours with a few missing glyphs recovered from the repository game fonts. No substitute outlines in the revised static candidates. Exact binary parity with game font versions has not been established. No raw fonts are distributed.
- Refit panel coordinates are retained to preserve registered damage locations. Blank areas are intentional where obsolete instructions/banks were removed. Final visual inspection of cards, arcs, keys and actual game text is still required.
- The external ZIP, its checksum and configuration fingerprints are identified in stage5-verification-manifest.json. The ZIP contains detailed SHA-256 artwork/recipe manifests and evidence. It is not checked into this PR. Runtime SVGs and approval fingerprints are unchanged.

## Remaining acceptance

In a full checkout with dependencies, start local Vite (port 5173), extract the Stage 5 review ZIP, verify the ZIP SHA-256 against the committed manifest, then run:

```sh
node scripts/historical-scs-candidate-browser.mjs /path/to/extracted-pack /tmp/stage5-browser-proof
```

This review-only helper intercepts the registered artwork request in the actual fixture, checks registered geometry fingerprints and candidate SHA-256s, verifies five loaded custom font faces, checks damage-all/clear overlays and rendered cell edges, and writes per-ship evidence. It does not update receipts. The helper has not yet been executed against the complete game checkout in the offline review environment. The static SHA is verified but its final game rendering and exact font version comparison remain separate review requirements.

After passing the game checks, inspect every candidate image for full source semantics and typography. Stage reviewed files using the established importer and acceptance process, update approval fingerprints only for the verified asset bytes, rerun all required browser and consolidated merge gates. Do not mark this stage complete solely on offline geometry results.
