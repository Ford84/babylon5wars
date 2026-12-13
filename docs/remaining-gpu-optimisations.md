# Remaining GPU optimisation programme

Cumulative branch `remaining-gpu-optimisations` continues after merged asteroid PR #363 and celestial PR #361. Keep each subsystem independently reviewable in its own commit; require the consolidated gate on the final reconciled branch before merging. Do not sample or hide actual tactical entities or change saved state/rules.

| Stage | Status |
|---|---|
| Meteor swarm textured coverage | Initial consolidated CI passed at 5802d6b |
| Fighter formation instancing | Implemented; CI pending |
| Shuttles, breaching pods and satellites | Pending |
| Identical capital ship instancing | Pending |
| Integrated performance benchmarking | Pending |

See [meteor-swarm-model.md](meteor-swarm-model.md) for the first stage. Preserve the continuous celestial clock, existing planet texture LOD and dedicated black-hole profile. No production deployment or measured frame-rate improvement is claimed.

## Fighter formation instancing

Each compatible multi-fighter flight shares one GPU instance buffer per source mesh/primitive, using the already normalised tactical factory and the exact surviving slot positions, pitch and bank. The existing scene identity, anchor, rotation, ring and owner-flight picking remain unchanged; raycast hits on any instance retain the same flight ID. Changes in active slots or model/pose replace only that formation, disposing its instance buffers before releasing any cached asset. Movement and facing changes reuse the existing buffers. Unsupported skinned, animated, morphed, transparent or otherwise specialised templates and single-fighter formations keep the existing cloned presentation. No changes to fighter rules, combat effects, public state, texture quality or source artwork.

Instancing is local to each flight, not pooled across flights; this keeps bounds, selection, and model/pose changes independent. The audit reads actual instance slot IDs and counts rather than treating draw-batch count as fighter count. Existing tactical browser acceptance checks real registered fighter models and token variants, loss/restoration and all six facings; focused unit coverage compares matrices with the original clone path, verifies raycast and disposal, and exercises fallback. The central specialist planner selects the existing tactical browser group; no new standalone workflow. Hardware performance remains to be measured.
