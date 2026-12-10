# Register or replace a 3D model

Model-only imports do not require an SCS, a playable hull, fighter mechanics or an activation PR. Use the same permanent **Import or replace 3D model** workflow for both operations. Source models stay at full quality; existing IDs, shared aliases, facing corrections and gameplay records are not changed by a replacement.

## New model for the viewer

Provide a self-contained GLB (or gzip GLB), a stable ID, display name and faction. For example:

~~~json
{
  "registration": {"id":"earth-example","label":"Example Cruiser","faction":"Earth Alliance"}
}
~~~

The default asset URL is /models/ships/earth-example.glb.gz; optionally supply target to choose a ships, fighters or shuttle folder. Models are marked sheetPending and can later be reused by a matching ship import; registering one does not make it selectable in a battle. Current public viewer policy: only Shadows may have sheetless entries. Other prepared model assets remain registered but hidden until connected to a control sheet or existing source-backed craft card. Only races with visible entries appear in the model selector.

## Replace an existing model

Supply its current original asset URL:

~~~json
{
  "target":"/models/ships/example.glb.gz"
}
~~~

The importer calculates input and previous source SHA-256 automatically. Optionally supply sha256 or previousSha256 to enforce an expected checksum. Replacement retains the registered identity and assumes the supplied model is aligned to the existing asset's facing; check orientation and shared aliases in the PR. All ships and fighters referencing that source URL receive the replacement. To change just one of several shared models, register a distinct asset and explicitly change that unit's association.

Attribution, licence and redistribution declarations are optional metadata. Neither the importer nor the receipt verifier requires or checks them. Existing credits are not removed; import success is not a determination of legal rights.

## Import from local file or Dropbox

For a local new model or a replacement without an existing tactical derivative, save the request JSON outside the repository and run:

~~~sh
npm run import:model -- /path/to/request.json /path/to/model.glb
~~~

For remote imports or existing optimised models, add the public download-enabled Dropbox URL as url to the request, create a model-import/<name> branch from main and commit .model-replacement-request.json. The existing workflow downloads, validates and packs the asset automatically. It commits the original and registry receipt to the branch, then removes the request. Open the PR after that commit.

New models and unoptimised replacements use the original model directly; optimisation is optional. The standalone Stage 3 tactical mesh candidates workflow is manual only. Hidden prepared alternatives can be replaced without adding them to the viewer. Existing tactical derivatives are regenerated automatically to preserve map performance. The targeted three-view comparison is part of derivative preparation only, not a separate regression suite. Stale GPU derivatives are retired when the source changes; valid original or tactical fallback remains available. If a safe derivative cannot be produced or a fixture depends on a removed derivative, report that blocker rather than silently installing stale assets.

## Fast pre-merge validation

Model-only PRs use basic asset and receipt integrity checks only, with no automated test suite. Do not run game mechanics, Designer mechanics, ship acceptance, a mandatory browser suite or a pre-merge production build for these changes. The exact changed-model viewer diagnostic remains available manually. A new model needs no SCS or combat activation. An existing model replacement retains the previous ship rules approvals; the receipt binds exact previous/current model bytes to the same URL. Existing optimised variants are regenerated or invalidated as appropriate during preparation.

No duplicate local/remote regression, separate ship activation, or post-merge/deployment tests. The consolidated merge gate reports only the applicable fast checks. The production deploy performs its necessary build. Valid geometry, embedded dependencies, identity and safe handling of old variants remain essential.

## Historical implementation notes

Tactical LOD browser acceptance must assert the actual fixture's registered tactical assets, requested/rendered URLs and level-of-detail behaviour, not a hard-coded total of optimised models or an obsolete source filename. The separate fingerprint suite continues to verify every manifest entry; dedicated fighter registry tests distinguish Sentri from Sitara.

The tactical LOD fixture explicitly opts into fighter rendering audits (`auditFighters`). The audit must classify the fighter's actual loaded asset independently of hull/shuttle assets. Its six rendered units use five cached sources (two White Stars share a source); after removing Amar the expected counts are five units and four sources. This preserves the existing cache and full-detail assertions while verifying the Sentri's actual six-model formation and reduced asset URL. PR #116 tactical failure on run 47685051741 was caused by the missing opt-in, not a demonstrated model decoding failure.

## Standard visual scale

The younger-race heavy cruiser (Sharlin) is the 100% reference: 17.5 tactical units and 35 preview units, retaining its former absolute extent. Mobile category percentages are fighter 10, shuttle/pod 15, patrol/LCV 20, scout/destroyer 30, frigate 40, light cruiser 60, cruiser 80, heavy cruiser 100, battlecruiser 125, battleship/dreadnought 150, superheavy 175. There is no global cap. Shadow and Vorlon mobile categories multiply both linear extents by 1.25; shared meshes and hybrid technology do not change a younger-race hull's faction scale. Both views use the same catalogue. Fixed installation dimensions remain unchanged and provisional; their percentages are rebased to the Sharlin. Unclassified assets (including the double Shadow cruiser and Vorlon planet killer) require explicit category review rather than a guessed size. No combat data or stored geometry is changed.
