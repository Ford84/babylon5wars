# Confederation Phase 11 integration status

**In progress.** The existing draft remains unready for review. No Confederation hull, fighter or weapon is enabled for combat. The Phase 10 transcription is research data, not a runtime catalogue.

## Authority

Use the Phase 9 Rules Compendium, Phase 10 reconciled baseline and approved decisions, and the Phase 11 offline package. The latter provides partial deterministic contracts and does not establish host integration. Original sources reviewed include the Second Edition Rules Compendium, Kitchen Sink, supplied Confederation design and weapon tables, and STW Conversion Rules Guide v2.5.2. See [rules index](rules-index.md) for inherited propulsion and shield rules and tests.

Source SHA-256 values

- Second Edition Rules Compendium `3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3`
- Kitchen Sink `5d233f73b3a1aff701d9d157417ab29ced8080d887e5aad25b4e8c7b2ed7faf2`
- [STW guide](https://planetside.firenebula.com/startrek/resources/strulesv252.pdf) `5029c1d87e8e7221b32a99e444057ac12605764632469273faf55e5da9f5deb4`
- Confederation weapon table `c5c2697b7a45a48055f0ff7ca04ce59393d743234152eb564128e1b6a6f8b8f8`
- Confederation design notes `a71dcd5ba6198ce866f92b57411051a21327dda54cfca2d7186461ccc25fdac5`

## Integrated so far

- Explicit, verified configuration gates impulse allocation and emergency manoeuvres, warp orders and departure, and regenerative shield power and damage. Existing hulls retain their original rules.
- Regenerative shield criticals, coverage collapse and independent volleys use shared damage, power and upkeep paths. Hybrid shield bypass and combined-class adaptive protection use the existing defence modules.
- Section ablative reserves follow armour in the shared damage path. Phase 10 corrections remain in the research baseline.
- Power controls expose the opt-in warp and regenerative orders. Synthetic test hulls exercise the runtime without registering or activating ships.

## Outstanding completion criteria

| Area | Remaining work |
| --- | --- |
| Registration and propulsion | Complete verified hull adapters, power-loss and ionically disabled engine recovery; validate all timing and source-specific cases. |
| Shielding and fighters | Verify First One, ramming and energy-drain interactions; integrate fighter shield state, mixed flights and restoration. |
| Weapons | Complete linked and sustained/piercing fire, phaser and tri-phasic profiles, adaptation awards, interceptor modes and energy webs. |
| Special damage | Integrate ionic and EM shutdown, repair and power loss, immediate rocket criticals, and remaining critical categories. |
| Ballistics | Integrate finite stocks, reload, RF capacity, variable damage and flak spillover using the existing ballistic and carrier paths. |
| EW and boarding | Integrate advanced sensors, ELINT and AEGIS eligibility and accounting, Chopper attachment and replenishment. |

Unresolved specifications remain in the Phase 9 register and Phase 10 baseline. The omitted basic critical result 13, special shield composition, EM transition and incomplete ship data require authoritative decisions or verification. No missing statistics have been inferred.

## Verification

`tests/confederation-runtime.test.mjs` covers shared power, damage replay, criticals, movement and an automatic battle turn with synthetic equipment. Existing focused defence, warp, firing and battle tests also run. The full asset build uses a complete checkout. Record final regression results and the reviewed commit in the PR before declaring completion.

### Verification results

- Scoped CI domain and specialist selection ran 98 test files, 756 tests passed.
- Full asset build `npm run build` passed in a complete checkout. Vite reported its existing large-chunk warning.
- Full `npm test` ran 4,022 tests with 4,021 passing and one failure in `automated-api.test.mjs` at the same-hex scenario, reporting “Resolve carrier escape first”. The affected test and the complete API test file passed on isolated reruns. The failure remains recorded pending investigation of the random scenario.
- Earlier full-suite failures exposed missing optional fighter geometry in the new adapter. The adapter was corrected and the affected carrier, Chameleon and fighter regression tests passed.

The completion criteria above remain open. In particular, shield-facing adjudication for ambiguous geometry and unsupported special interactions need a live decision path before any hull can use these shields. The current synthetic fixtures are for verification only.
