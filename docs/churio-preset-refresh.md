# Refreshing the House Churio fleet (01/05/2258)

The May preset (`house-churio`) restores recorded condition. The January
preset (`house-churio-undamaged`) uses the same seven named hulls without
recorded damage. Refreshing May does not change January or the live battle.

## Export and identify vessels

After a battle finishes, the host exports the battle JSON. Keep it private:
it contains other players' data. Use the individual IDs in the export's
ships array, not hull IDs. Supply them in this exact order:

| Slot | Vessel | Hull |
| --- | --- | --- |
| 1 | Varla Prido | Primus |
| 2 | Harlock | Demos |
| 3 | Havelock | Demos |
| 4 | Coalarlis | Mograth |
| 5 | Vacelini | Maximus |
| 6 | Garaele | Balvarin |
| 7 | Eperre'lea | Vorchan |

The importer checks names as well as hulls for seven-vessel exports. Do not
interchange the two Demos. All seven ships must belong to the same owner.

## Preview, apply and verify

```sh
node scripts/update-churio-preset.mjs battle.json ID1,ID2,ID3,ID4,ID5,ID6,ID7
node scripts/update-churio-preset.mjs battle.json ID1,ID2,ID3,ID4,ID5,ID6,ID7 --apply
node --test tests/churio-preset-import.test.mjs tests/churio-fleet.test.mjs tests/churio-release-battle.test.mjs
```

The first command previews records; the second updates only
`shared/churio-battle-damage.mjs`. Review the diff against the export before
committing. The seven-vessel format records full ship condition, marked
tracks, armour loss, critical effects, destroyed sections, finite ammunition,
recorded reserves and carried craft inventories. Repairs already recorded
in the export are retained. No automatic repairs or replenishment should
be inferred from the refresh.

Unfinished battles, duplicate IDs, mismatched identities or hull revisions,
destroyed ships, unresolved criticals and deployed craft requiring recovery
are rejected. Resolve replacement or recovery decisions before refreshing.
A complete craft inventory is required for seven-vessel imports.

Legacy five-vessel exports remain supported in the original slot order,
but cannot overwrite an existing seven-vessel condition record. The legacy
May snapshot is unchanged until an authorised refresh is applied.

Run the regression and browser acceptance checks before merging. The
automated round-trip fixture is not a substitute for reviewing the actual
completed battle export and checking the next battle's SCS and inventories.
