# Remaining GPU optimisation programme

Cumulative branch `remaining-gpu-optimisations` continues after merged asteroid PR #363 and celestial PR #361. Keep each subsystem independently reviewable in its own commit; require the consolidated gate on the final reconciled branch before merging. Do not sample or hide actual tactical entities or change saved state/rules.

| Stage | Status |
|---|---|
| Meteor swarm textured coverage | Initial consolidated CI passed at 5802d6b |
| Fighter formation instancing | Scoped regression 312/312 passed at 8d0b498; combined browser revalidation required |
| Shuttles, breaching pods and satellites | Scoped regression passed at 3d977cf; tactical screenshot timeout requires revalidation |
| Identical capital ship instancing | Implemented; CI pending |
| Integrated performance benchmarking | Pending |

See [meteor-swarm-model.md](meteor-swarm-model.md) for the first stage. Preserve the continuous celestial clock, existing planet texture LOD and dedicated black-hole profile. No production deployment or measured frame-rate improvement is claimed.

## Fighter formation instancing

Each compatible multi-fighter flight shares one GPU instance buffer per source mesh/primitive, using the already normalised tactical factory and the exact surviving slot positions, pitch and bank. The existing scene identity, anchor, rotation, ring and owner-flight picking remain unchanged; raycast hits on any instance retain the same flight ID. Changes in active slots or model/pose replace only that formation, disposing its instance buffers before releasing any cached asset. Movement and facing changes reuse the existing buffers. Unsupported skinned, animated, morphed, transparent or otherwise specialised templates and single-fighter formations keep the existing cloned presentation. No changes to fighter rules, combat effects, public state, texture quality or source artwork.

Instancing is local to each flight, not pooled across flights; this keeps bounds, selection, and model/pose changes independent. The audit reads actual instance slot IDs and counts rather than treating draw-batch count as fighter count. Existing tactical browser acceptance checks real registered fighter models and token variants, loss/restoration and all six facings; focused unit coverage compares matrices with the original clone path, verifies raycast and disposal, and exercises fallback. The central specialist planner selects the existing tactical browser group; no new standalone workflow. Hardware performance remains to be measured.

## Shared small-craft and satellite batches

Compatible repeated shuttles and breaching pods (the existing shuttle unit kind) and orbital satellites (authoritative registry classification) now share scene-level instance buffers for each identical resolved factory, model key and visibility category. Each instance retains its own unit ID for selection and SCS access. The original anchors, facing, rings, overlapping-hex layout and model hierarchy transforms are preserved. Unchanged groups reuse buffers; movement updates only changed instance matrices and recomputes bounds. Membership or factory changes retire obsolete buffers before the associated cache lease can be released. Single units and incompatible materials/meshes retain the existing clone path. Visual-only units are kept outside the picking list.

The current T’Gan, Phalanx and Sheganna records use deferred models, so the existing tactical tokens are pooled, not replaced with invented models. This stage reduces draw submissions, not triangle count. Hidden source clones remain in memory for transform and audit parity; no CPU or memory gain is claimed. The same pool can be extended to compatible capital ships in the next stage. Tests cover world-matrix parity, real raycasting, reuse, movement, membership, identity isolation, and cleanup. Existing small-craft browser acceptance now exercises repeated real shuttle/pod assets and satellite tokens. Production and hardware measurements remain outstanding.

## Capital ship instance pooling

Extend the existing scene-level pool to registered hulls, including repeated capital ships and other compatible hull sizes, without pooling transient jump/ballistic markers or fighter flights. Only identical resolved factory and model/pose keys share buffers. A focused full-detail model remains independent; while its higher-resolution asset is pending or unavailable, its tactical batch remains visible. On promotion, reset or pose change the pool reconciles before releasing leases. Unit IDs, source model sizing/orientation, independent anchors, public damage/pose state, rings and SCS picking are unchanged. Current visual-only status gates both pooled and ordinary picking.

For groups exceeding eight matching units, split by 384-world-unit spatial cells; singletons retain ordinary rendering. Independent bounds allow frustum culling, and unchanged groups reuse buffers. Compatible material arrays may share buffers when every material identity matches. Transparent, animated or otherwise unsupported assets fall back to original rendering. No source models, textures, rules or state formats change. Source clones remain in memory; this is primarily a reduction in draw submissions, not geometry count or guaranteed FPS.

Regression tests cover detail promotion, pose separation, restoration, material arrays, chunk culling and singleton retention. The tactical LOD acceptance checks actual paired White Stars, focused model separation and reset, and two real Octurion models with independent positions/facings and one cache source. The preceding tactical suite failed while capturing a screenshot after its initial fighter assertions passed; increase the existing screenshot timeout to 120 seconds, without skipping captures or checks. Fresh combined regression, browser acceptance and consolidated gate are required. Benchmarking remains a separate final stage.
