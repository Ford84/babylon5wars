# Historical ship archive migration — 5 December 2026

Baseline main: 178968215a7c71a9e6d682d2b3f3d5f19b592101. Initial audit 47460665175, serializer round-trip audit 47460802060. All 22 archives survived serialization with unchanged values; four exactly matched live records, 18 had runtime-only additions. There were no changed or removed source values in that comparison.

Each original ship.json is preserved byte-for-byte as ship.source.v1.json (same Git blob). The new ship.json is v2 and remains disabled as an import record; live hull modules and availability are untouched. Reconciled differences are copied from the existing runtime records, not represented as newly transcribed source values. The migration regression checks every original against its v2 counterpart, runtime and generated modules.

| Archive | Reconciled runtime-only fields |
|---|---|
| Maximus; White Star; Command White Star; White Star Scout | No data changes; format version only |
| Centurion; Covran | testingStatus |
| Amar; Balvarin; Balvarix; Decurion | modelConfig, modelDeferred, modelFormat, modelUrl |
| Altarian; Altarian Magnus; Darkner; Elutarian; Haven; Kutai; Octurion; Sulust; Vasachi | mapToken, modelDeferred, modelFormat, modelUrl |
| Darmoti | mapToken, modelConfig, modelDeferred, modelFormat, modelUrl (existing legacy Vorchan asset) |
| Civilian Passenger Liner | modelFormat, modelUrl |
| Secundus | assaultShip=true, marineComplement=4 (already present in the runtime record; not a new source interpretation) |

Covran and civilian liner geometry retain their original hash-only scs.source record; full source identity is already present at hull level. Historical model labels and reused assets are retained exactly. Several historical models use implicit runtime scale/rotation; the coverage report flags missing explicit configuration for future imports rather than inventing values. No source or gameplay reapproval is implied by the migration. Remaining detailed source and browser verification is tracked separately.

## Altaron staged acceptance
Original Altaron archive retained byte-for-byte as `ship.source.v1.json`. The v2 record adds the format version only; `specialNotes` is an empty source-only list accepted by the schema. No changes to printed values or production activation. Four other recently imported specialist archives still require their real capability implementations before migration.

### Historical derivation (not a byte-equivalent v1 migration)
The two conditional-reliability sources are preserved verbatim as `ship.historical-source.json` in their original bundle directories. `scripts/derive-historical-sheets.mjs` deterministically derives the early and late schema-v2 records and static/editable SVGs from those originals. All mechanical values/geometry except explicit reliability traits and selection metadata are retained. The original 23 exact migration archives and their existing reconciliation test are unchanged. The Emperor's Transport and Primus Maximus remain held for their specialist mechanics. Activation gates remain in place.

### Command hull migration
The Emperor's Transport and Primus Maximus originals are retained byte-for-byte as ship.source.v1.json. Their ship.json and runtime records add schemaVersion 2, without changing printed fields, geometry, or model paths. All 25 exact migration archives must pass the shared reconciliation test. Both hulls remain disabled pending acceptance.
