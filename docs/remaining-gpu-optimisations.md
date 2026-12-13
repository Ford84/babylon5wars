# Remaining GPU optimisation programme

Cumulative branch `remaining-gpu-optimisations` continues after merged asteroid PR #363 and celestial PR #361. Keep each subsystem independently reviewable in its own commit; require the consolidated gate on the final reconciled branch before merging. Do not sample or hide actual tactical entities or change saved state/rules.

| Stage | Status |
|---|---|
| Meteor swarm textured coverage | Implemented; CI pending |
| Fighter formation instancing | Pending |
| Shuttles, breaching pods and satellites | Pending |
| Identical capital ship instancing | Pending |
| Integrated performance benchmarking | Pending |

See [meteor-swarm-model.md](meteor-swarm-model.md) for the first stage. Preserve the continuous celestial clock, existing planet texture LOD and dedicated black-hole profile. No production deployment or measured frame-rate improvement is claimed.
