# R6 ballistic interception, source damage and cross-faction runs

## Ballistic event

A controlled simulator fixture at main revision 3bd07ff42c894ee6330a2bda6ab6b8b7bacae83b used two Vorchan v3 ships. The attacker's plasma mount was temporarily replaced in memory with a synthetic torpedo launcher. This is a test fixture and is not a published Vorchan loadout.

The defender reserved both shots of one Twin Array against the same ballistic salvo. The recorded interception modifier was −4, consistent with the printed −2 per gun and the no-degradation rule against ballistic weapons in the Second Edition Compendium p49. With base defence 12, fire control +4, offensive EW 8 and interception −4, the recorded target number was 20. Roll 20 hit. This checks the declared fixture and the arithmetic. The fixture torpedo's fire-control field is synthetic and is not asserted to be a published rack.

The hit used a 2d10 roll of 10 and 10 for a 20-point volley. The target chose its port Twin Array after the system-choice prompt. The original Vorchan v3 2E/SF sheet was reopened, SHA-256 04d59dec44a446771c50aa5e617d90652ff96e758b7b4617c5e05d68a1e76af9. It prints armour 3 and six boxes for each Twin Array and armour 5 for forward structure. The recorded trace applies 20 − 3 = 17, marks all six array boxes, passes 11 overkill to the forward structure and marks 11 − 5 = 6 boxes there. This agrees with the ordinary overkill sequence in Compendium pp40–41 for this preselected target and damage state.

The event, including declarations, rolls, interception and damage trace, is in ballistic-interception-capture.json. The fixture runner ballistic-interception-reference.mjs imports the simulator from the stated revision. It temporarily substitutes the synthetic launcher and restores the registered weapon definitions before exit. Twenty-two ballistic, craft and interception tests passed.

## Cross-faction runs

Twelve seeded simulator cases were run at the same main revision, with seeds 1, 42 and 87 and a three-turn cap. They cover an Earth Hyperion missile cruiser, Narn Dag'Kar, Vorlon light cruiser and Shadow cruiser, each against a Centauri Vorchan. These are different scenarios and do not establish equal-value comparisons.

| Scenario | Runs finished | Runs at turn limit |
|---|---:|---:|
| Earth missile cruiser | 2 | 1 |
| Narn mine ship | 2 | 1 |
| Vorlon | 2 | 1 |
| Shadow cruiser | 3 | 0 |

Some finished records have no winner and must not be counted as wins. Results and outcomes are recorded in cross-faction-results.json. Reproduce with node scripts/ai-battle-simulation.mjs ballistic-missile ballistic-mine vorlon shadow-cruiser --seeds=1,42,87 --turns=3 from the stated main checkout. Timing is omitted from the saved output.

## R6 acceptance assessment

The synthetic ballistic case establishes an actual no-degradation defensive assignment and one source-backed ordinary damage trace. Earlier R6 evidence includes conventional interception, 64 printed chart checks, 94 firing-sector and card checks, and the 47-test battle suite. This evidence does not independently certify every state change or weapon rule across the twelve cross-faction runs. Three seeds and a short cap cannot establish balance, model fit or uncertainty for complete battles. Source-specific Vorlon, Shadow, mine and missile event adjudication and full multi-turn damage histories remain open.

Full R6 acceptance is withheld. The Vorchan's own printed weapon values remain authoritative for that configuration. No Combat Point calibration or production data changes are made.
