# R6 ballistic damage adjudication and additional cross-faction outcomes

## Source-backed damage arithmetic

The two captured seed-42 ballistic histories were checked against the printed Dag'Kar v2 Ion Torpedo card, the Compendium's basic missile and ordinary overkill rules, and the reviewed Vorchan v3 armour values. The captured Hyperion salvos are type B, registered as basic missiles. Compendium p103 gives the basic missile example 20 points of standard damage. The Dag'Kar sheet prints 15 points for its Ion Torpedo.

Three recorded missile volleys of 20 and nine recorded ion-torpedo volleys of 15 match those values. Five missile trace steps and thirteen ion-torpedo trace steps conserve marked and outgoing damage after the recorded armour. Examples include the missile's 20-point hit on a ten-box forward thruster with armour 5, leaving five overkill points that are stopped by forward structure armour 5. Compendium p41 applies structure armour to overkill.

These checks use the earlier reviewed printed armour and source chart evidence. They do not independently establish each targeting condition, ammunition load, hit location or previous state.

## Additional simulator cases

At main revision 3bd07ff42c894ee6330a2bda6ab6b7bacae83b, Earth missile, Narn mine, Vorlon and Shadow cases were run against a Vorchan with seeds 4, 5, 6, 7 and 8, capped at four turns. All 20 cases completed without reported errors or off-board live units.

| Scenario | Red wins | Blue wins | No winner at cap |
|---|---:|---:|---:|
| Earth missile | 2 | 0 | 3 |
| Narn mine | 5 | 0 | 0 |
| Vorlon | 2 | 0 | 3 |
| Shadow | 5 | 0 | 0 |

The table describes these fixed scenarios only. Capped runs are censored. Five seeds do not establish probabilities, fair value or faction balance. No individual new cross-faction run is certified solely because it executed.

## Verification and acceptance

Run ballistic-damage-reference.py against a directory containing the seed-42 full ledgers saved in evidence. The new simulation results are in additional-cross-faction-results.json with timing removed. Reproduce from the stated main revision using node scripts/ai-battle-simulation.mjs ballistic-missile ballistic-mine vorlon shadow-cruiser --seeds=4,5,6,7,8 --turns=4.

R6 full acceptance remains open. Prior source checks and these additional runs establish selected arithmetic and execution boundaries. They do not independently adjudicate every declaration or specialist interaction in the new cases, demonstrate representative empirical accuracy, or establish an independent Combat Point scale. No production data was changed.
