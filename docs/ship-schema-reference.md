# Ship import contract v2

Use [ship.template.json](../ship-imports/ship.template.json) as a blank transcription checklist; copy to a new bundle as `ship.json` and set `$schema` to the correct relative path (normally `../ship.schema.json` for checked-in bundles). The null placeholders and empty required tracks are deliberately invalid: replace with verified printed values, never guess. Use null for jumpDelay/pivotCost/rollCost only if the source confirms absence. Omit unused optional capabilities; zero means verified zero. The schema is a Draft 2020-12 document; the CLI evaluates its supported assertion subset and then existing semantic validation. `schemaVersion: 2` is unrelated to the old database SCS v1 format; `dataRevision` is the runtime hull revision. Unversioned archives remain supported; unknown versions fail. Do not add new top-level fields without updating the schema and review tests.

| Field | Required in v2 | Meaning |
|---|---|---|
| `$schema` | Optional | Editor link to this schema |
| `schemaVersion` | Yes | Versioned ship bundle format; distinct from legacy SCS templates and dataRevision |
| `id` | Yes | Stable faction-hull-printed-revision ID |
| `name` | Yes | Printed ship name |
| `faction` | Yes | Registered faction name |
| `class` | Yes | Source hull class used by rules |
| `dataRevision` | Yes | Runtime ship data revision |
| `source` | Yes | See source definition. |
| `traits` | Optional | Unconditional registered capabilities: vulnerable-to-criticals, ablated-armour, sluggish. Duplicates and unknown identifiers rejected. Select separate service-period records, not a scenario year. |
| `specialNotes` | Optional | Descriptive printed notes only; executable capabilities require explicit fields and review |
| `serviceYear` | Yes | Printed year in service |
| `combatPoints` | Yes | Printed combat points |
| `rammingFactor` | Yes | Printed ramming factor |
| `jumpDelay` | Yes | Printed jump delay; null only when no jump engine |
| `initiativeBonus` | Yes | Printed initiative modifier |
| `extraPower` | Yes | Printed extra power; may be negative |
| `powerShortage` | Optional | Explicit printed shortage |
| `sensorStrength` | Yes | Printed sensors |
| `engineEfficiency` | Yes | Printed engine efficiency |
| `accelerationCost` | Yes | Printed acceleration cost |
| `pivotCost` | Yes | Printed pivot costs |
| `rollCost` | Yes | Printed roll costs |
| `turnCost` | Yes | Twelve printed speed entries |
| `turnDelay` | Yes | Twelve printed speed entries |
| `turnCostDivisor` | Optional | Printed turn cost divisor |
| `turnDelayDivisor` | Optional | Printed turn delay divisor |
| `turnCostRatio` | Optional | Source-backed turn cost fraction |
| `turnDelayRatio` | Optional | Source-backed turn delay fraction |
| `defence` | Yes | See defence definition. |
| `shieldedDefence` | Optional | Printed shielded defence |
| `agile` | Optional | Printed agility capability |
| `graviticDrive` | Optional | Printed gravitic drive capability |
| `atmosphericCapable` | Optional | Printed atmospheric capability |
| `elint` | Optional | Printed ELINT capability |
| `adaptiveArmour` | Optional | See adaptive definition. |
| `selfRepair` | Optional | See repair definition. |
| `shuttles` | Yes | Total standard shuttles |
| `hangarRate` | Yes | Printed total launch rate |
| `hangar` | Yes | See hangar definition. |
| `combatFlyers` | Optional | See flyers definition. |
| `assaultShuttleComplement` | Optional | See assault definition. |
| `assaultShip` | Optional | Printed assault ship capability |
| `marineComplement` | Optional | Source-backed marine complement; review rules mapping |
| `fighterComplement` | Yes | Source-backed fixed/initial fighter complement |
| `fixedFighterComplement` | Optional | Existing fixed fighter configuration; copy only reviewed record shape |
| `crewQuality` | Optional | Reviewed crew quality; use crew-rules module |
| `officers` | Optional | Reviewed officers |
| `customRefit` | Optional | Explicit custom refit metadata; review pricing and source |
| `uniqueVessel` | Optional | Unique vessel restriction |
| `variantOf` | Optional | Parent ship ID |
| `deployment` | Optional | Printed deployment restriction |
| `historicalRefitOf` | Optional | Historical parent ID |
| `limitedDeploymentFamily` | Optional | Deployment family ID |
| `limitedDeploymentPercent` | Optional | See schema. |
| `limitedDeploymentException` | Optional | Source-backed exception; review rules mapping |
| `weapons` | Yes | Weapon references |
| `weaponMounts` | Yes | Physical weapon installations |
| `scs` | Yes | SCS source geometry |
| `smallCraftDamageTracks` | Optional | Printed small-craft tracks; source-only surplus is not an active complement |
| `hitCharts` | Yes | Printed d20 hit charts; continuity checked by shared validator |
| `hitLocationOverrides` | Optional | Source-specific physical hit-location mapping |
| `damageDiagram` | Yes | Damage geometry audit |
| `scsImage` | Yes | Original schematic URL; matching -live.svg required |
| `modelUrl` | Optional | Textured GLB gzip path |
| `modelFormat` | Optional | Must equal `"glb-gzip"`. |
| `modelConfig` | Optional | See modelConfig definition. |
| `modelDeferred` | Optional | Optional model omitted; use a tactical counter |
| `reuseModel` | Optional | Explicitly reuse a registered existing model; no overwrite |
| `mapToken` | Optional | Existing reviewed tactical counter |
| `verification` | Optional | Review evidence only; importer resets readiness |
| `selectable` | Yes | Must equal `false`. |
| `automaticCombatReady` | Yes | Must equal `false`. |
| `completeForAutomaticCombat` | Optional | Must equal `false`. |
| `supportedScenarios` | Optional | Scenario metadata; no activation |

## Capability and evidence boundaries

- Physical systems, arcs, exact rectangles, hit charts and independent hangar totals are validated by the existing shared validator as well as the schema. Structural acceptance is not source verification or proof of gameplay support.
- Optional blocks are defined in `$defs` in the schema. Use the archived Centurion, Decurion and Command White Star as actual examples; do not copy their values into a different hull. Some historical source notes and specialised extension shapes remain permissive pending detailed capability validation. Unknown nested extension keys require review.
- Faction/class, source-specific system kinds, legacy movement and advanced rule semantics still need independent review. Import and enable together after the single source review. Unknown mechanics must be implemented and tested from the official source before the hull can be enabled.
- New models use GLB gzip; a reviewed existing registered model can be reused with `reuseModel: true`, or a missing model explicitly deferred with `modelDeferred: true`. Neither is an activation requirement or bypasses source review. Existing runtime data is unaffected.

## Stage 1 additions
The capability report also validates source hash agreement, specialist ratings and references, fleet deployment parents, crew/officer vocabulary, ship/weapon geometry, and optional model configuration. `scs.source` may contain only the PDF SHA-256 if the complete source identity is on the hull. `testingStatus` is historical release metadata. `mapToken` labels may coexist with actual models; model-less imports use generic tactical counters. The legacy Vorchan model path is only allowed with explicit registered model reuse. Other nested extension fields remain reviewable, not implicitly supported.

`servicePeriod: {start, end}` is optional inclusive display/selection metadata (null end means open-ended). `serviceYear` remains the original printed class introduction date. Traits are unconditional for the selected record; never derive them from a scenario date.

## Special ship source profiles
Legacy `historicalReliability` is accepted for archival source fidelity only and remains an activation blocker; derive separate unconditional `traits` and `servicePeriod` records before use. Typed `yachtComplement` and `fleetInitiativeBonus` now have shared mechanics. Preserve printed notes and confirm remaining source and gameplay restrictions. Specialty variants retain an individual-rule review blocker until the relevant rule is understood.

## Optional model fields for the blank template

For a prepared hull, add these fields to the completed v2 transcription (illustrative configuration; verify sizes and rotations for the actual model):

```json
{
  "modelUrl": "/models/ships/minbari-letann-textured.glb.gz",
  "modelFormat": "glb-gzip",
  "reuseModel": true,
  "modelConfig": {
    "mapSize": 20,
    "previewSize": 28,
    "mapRotation": [0, 0, 0],
    "previewRotation": [0, 0, 0]
  },
  "selectable": false,
  "automaticCombatReady": false
}
```

For a model-less ship simply omit modelUrl, modelFormat, modelConfig and reuseModel; modelDeferred is optional. The ship can be played after source review. A prepared model must match the faction, exact registered URL/format and numeric hull revision family. For a registered parent/refit, use a source-backed `variantOf` or `historicalRefitOf` pointing at the same-faction hull which owns the model. Neither path establishes source or gameplay approval.

#### Gravitic shield data (engine research)
For a future source-reviewed gravitic SCS, use the original printed primary `shield-generator` with `iconValue` (or `shieldCapacity`) and `powerRequired`; emitters are `shield` or fixed-platform `shield-projector` with `shieldFactor`, a verified printed `arc`, zero armour, and no recoverable emitter power. If multiple generators are installed, each emitter requires a verified `generatorId`. Do not infer a generator from a gravitic drive or the presence of EM shields. The White Star's printed EM shields remain ordinary `shield` records. This engine contract is not a reviewed import receipt; source schema/capability validation and actual source hull acceptance must still pass before any new generator or projector hull is enabled.
