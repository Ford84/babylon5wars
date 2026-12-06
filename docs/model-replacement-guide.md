# Register or replace a 3D model

Model-only imports do not require an SCS, a playable hull, fighter mechanics or an activation PR. Use the same permanent **Import or replace 3D model** workflow for both operations. Source models stay at full quality; existing IDs, shared aliases, facing corrections and gameplay records are not changed by a replacement.

## New model for the viewer

Provide a self-contained GLB (or gzip GLB), a stable ID, display name, faction and confirmed redistribution rights. For example:

~~~json
{
  "registration": {"id":"earth-example","label":"Example Cruiser","faction":"Earth Alliance"},
  "attribution":"Creator and source",
  "licence":"Applicable licence",
  "redistributionConfirmed":true
}
~~~

The default asset URL is /models/ships/earth-example.glb.gz; optionally supply target to choose a ships, fighters or shuttle folder. New factions automatically appear in the model race selector. Models are marked sheetPending and can later be reused by a matching ship import; registering one does not make it selectable in a battle.

## Replace an existing model

Supply its current original asset URL and rights information:

~~~json
{
  "target":"/models/ships/example.glb.gz",
  "attribution":"Creator and source",
  "licence":"Applicable licence",
  "redistributionConfirmed":true
}
~~~

The importer calculates input and previous source SHA-256 automatically. Optionally supply sha256 or previousSha256 to enforce an expected checksum. Replacement retains the registered identity and assumes the supplied model is aligned to the existing asset's facing; check orientation and shared aliases in the PR. All ships and fighters referencing that source URL receive the replacement. To change just one of several shared models, register a distinct asset and explicitly change that unit's association.

## Import from local file or Dropbox

For a local new model or a replacement without an existing tactical derivative, save the request JSON outside the repository and run:

~~~sh
npm run import:model -- /path/to/request.json /path/to/model.glb
~~~

For remote imports or existing optimised models, add the public download-enabled Dropbox URL as url to the request, create a model-import/<name> branch from main and commit .model-replacement-request.json. The existing workflow downloads, validates and packs the asset automatically. It commits the original and registry receipt to the branch, then removes the request. Open the PR after that commit.

New models and unoptimised replacements use the original model directly; optimisation is optional. Existing tactical derivatives are regenerated automatically to preserve map performance. The targeted three-view comparison is part of derivative preparation only, not a separate regression suite. Stale GPU derivatives are retired when the source changes; valid original or tactical fallback remains available. If a safe derivative cannot be produced or a fixture depends on a removed derivative, report that blocker rather than silently installing stale assets.

## One pre-merge acceptance

The integrated PR checks verify actual model bytes, registration, replacement history, model-only compatibility and real model-viewer rendering of the changed sources. They also check relevant tactical/performance paths when derivative files change. The core Node suite and build run once. The preparatory workflow no longer repeats unit, asset or ship-activation tests.

The replacement receipt links the previous exact source bytes to the new source bytes at the same URL, preserving existing SCS/rules approvals without reaccepting the hull or altering ship evidence. CI checks the chain against the actual PR base and requires the changed asset to render. Historical fixed-hash tests remain strict for unchanged models; deliberate replacements must have valid history. No separate activation, post-merge regression or deployment tests. Inspect Cloudflare deployment status only.

Keep the consolidated merge gate and existing required checks; do not merge a failed or untested revision. This workflow is for GLB assets only; STL conversion and authoring remain asset preparation tasks. Rights, size, embedded dependencies, unique identity and valid geometry checks remain essential.

## Historical implementation notes

Tactical LOD browser acceptance must assert the actual fixture's registered tactical assets, requested/rendered URLs and level-of-detail behaviour, not a hard-coded total of optimised models or an obsolete source filename. The separate fingerprint suite continues to verify every manifest entry; dedicated fighter registry tests distinguish Sentri from Sitara.

The tactical LOD fixture explicitly opts into fighter rendering audits (`auditFighters`). The audit must classify the fighter's actual loaded asset independently of hull/shuttle assets. Its six rendered units use five cached sources (two White Stars share a source); after removing Amar the expected counts are five units and four sources. This preserves the existing cache and full-detail assertions while verifying the Sentri's actual six-model formation and reduced asset URL. PR #116 tactical failure on run 47685051741 was caused by the missing opt-in, not a demonstrated model decoding failure.
