# Refreshing the House Churio fleet (01/05/2258)

The existing `house-churio` preset is the dated May fleet. The January
`house-churio-undamaged` preset uses the same hull roster but never loads
battle damage. This refresh procedure updates only the May fleet.

After the next battle finishes, the host can use the game's Export action to
save the battle JSON. Keep the export private. It includes other players' data.

From the repository root, identify the five Churio ship IDs in the export.
Supply them in this order: Varla Prido, first Demos, second Demos, Mograth,
Maximus. Use the IDs in the export's ships array, not the hull IDs. The two
Demos must be separate ships.

```sh
node scripts/update-churio-preset.mjs battle.json ID1,ID2,ID3,ID4,ID5
node scripts/update-churio-preset.mjs battle.json ID1,ID2,ID3,ID4,ID5 --apply
node --test tests/churio-preset-import.test.mjs tests/churio-fleet.test.mjs
```

The first command previews the damage records. The second updates
`shared/churio-battle-damage.mjs`. Review the diff and submit it through a
pull request. The importer rejects unfinished battles, mismatched hulls,
duplicate IDs, destroyed ships and unresolved criticals. A destroyed ship
requires a replacement decision. Repairs already recorded in the export
are reflected in the marks. The command does not modify the live battle.
Only the selected fleet's damage and critical effects are written to the
preset. Ship names and hull IDs remain the preset's existing values.
