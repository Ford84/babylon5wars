# Stage 6 — battle SCS instances

Component type definitions are shared and read-only. Imported hull weapon
views share the immutable nested data of the registered card. Mount counts and
technology origin remain specific to the hull. A sheet retains its own
installation IDs, section, armour, capacities and source geometry. These values
can differ between ships using the same type. The compact records continue to
refer to the shared type catalogue.

Compact sheets expose lightweight system descriptors for catalogue listings,
historical power calculations and initial damage allocation. Expanded damage
rectangles are materialised on first access to `scs.systems` and cached for that
sheet. The existing direct-import interface remains available. Some legacy
records and consumers still require expanded geometry during catalogue load.

At battle initialisation, each deployed ship receives fresh mutable damage
tracks through `createBattleDamageTracks`. The normal ship condition and weapon
readiness initialisation remain responsible for other battle state. Two ships
using the same sheet do not share damage tracks. Saved battles and campaign
condition handoffs retain the existing record format and damage IDs.

This stage does not activate the Stage 5 review sheets or change source
statistics, availability or combat rules. Legacy hulls continue to use their
existing records.

## Verification

```sh
node --test tests/battle-scs-instance.test.mjs tests/compact-scs.test.mjs \
  tests/compact-scs-cells.test.mjs tests/battle-persistence.test.mjs \
  tests/tfs-campaign-condition.test.mjs
```

The corpus test compares descriptors and initial tracks with expanded records
for every converted standalone module. Other tests cover independent
deployments, JSON campaign handoff, invalid headers and lazy catalogue access.
