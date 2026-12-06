# Routine model replacement

Use the permanent **Replace registered 3D model** workflow for replacing an existing textured GLB. Do not create another one-off workflow. New ship registration and reviewed availability are submitted in the same import PR.

1. Prepare a self-contained GLB or gzip GLB; preserve geometry and textures, confirm rights and attribution. Inspect all shared-model aliases and align the nose to the existing asset and its registered yaw correction. The game already centres and scales models at runtime; never infer nose direction from bounds alone.
2. Upload to Dropbox Babylon 5 Wars/Asset Imports; obtain a public download-enabled link and SHA-256 of both the uploaded file and existing GitHub source. The public link will appear in branch history; never supply private links.
3. Create a fresh branch from main named `model-import/<unique-name>`. Commit only `.model-replacement-request.json` (example placeholders below).
~~~json
{
  "target": "/models/ships/example.glb.gz",
  "url": "https://www.dropbox.com/scl/fi/ID/example.glb?rlkey=KEY&dl=0",
  "sha256": "<64 lowercase hex characters for uploaded bytes>",
  "previousSha256": "<64 lowercase hex characters for current source>",
  "orientation": "existing",
  "attribution": "Creator and original source URL",
  "licence": "Applicable licence and URL",
  "redistributionConfirmed": true
}
~~~
4. The branch push starts the workflow. It checks the exact old and new hashes, validates self-contained GLB, wraps losslessly in gzip if needed, generates only the requested tactical model and compares three WebGL views. It retains a model already below the simplification budget; unsafe simplification fails closed. It updates only the affected tactical entry and retires obsolete GPU encodings, falling back to the new reviewed tactical mesh until GPU optimisation is separately regenerated. It runs unchanged fingerprint tests, asset audit and activation verification, then commits source, variants, registry and evidence together, removing the request. No direct main push or rules/activation change.
5. Verify the successful workflow and branch head; open the PR **after** the automated commit so normal PR checks start. Review actual game facing, anchor, scale, screenshots, aliases and rights. Require the consolidated merge gate before merge/deployment. If approved v2 hull asset fingerprints change, activation verification deliberately blocks: stage a fresh reviewed declaration in the same model PR and require the consolidated gate rather than editing hashes alone. If the import fails, inspect logs and correct the request; no candidate commit is made.

Asset conversion and inspection prepare the candidate; the consolidated PR gate is the sole mandatory automated acceptance suite. Further narrowing the shared regression gate requires separate dependency analysis and testing. No production branch protection changes.

Per-model evidence is saved under `docs/model-replacements/`, and CI retains the comparison report and screenshots. Automated source/candidate comparisons are not human approval of canonical orientation or artistic accuracy. The original texture resolution is not downgraded.

Tactical LOD browser acceptance must assert the actual fixture's registered tactical assets, requested/rendered URLs and level-of-detail behaviour, not a hard-coded total of optimised models or an obsolete source filename. The separate fingerprint suite continues to verify every manifest entry; dedicated fighter registry tests distinguish Sentri from Sitara.

The tactical LOD fixture explicitly opts into fighter rendering audits (`auditFighters`). The audit must classify the fighter's actual loaded asset independently of hull/shuttle assets. Its six rendered units use five cached sources (two White Stars share a source); after removing Amar the expected counts are five units and four sources. This preserves the existing cache and full-detail assertions while verifying the Sentri's actual six-model formation and reduced asset URL. PR #116 tactical failure on run 47685051741 was caused by the missing opt-in, not a demonstrated model decoding failure.
