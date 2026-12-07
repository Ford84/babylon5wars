# Visual ship-size catalogue — proposed implementation baseline

The size percentages are owner-approved for fighters (12%), shuttles (20%), scouts/destroyers (35%) and the Shadow cruiser family (70/100/150%). The intervening classes follow the proposed standardisation table. These are **linear display targets**, not physical canon measurements or rules classes. A 100% cruiser is 14 map units / 28 preview units, preserving the current Shadow reference.

| Visual category | Relative size | Map | Viewer |
|---|---:|---:|---:|
| Fighter | 12% | 1.68 | 3.36 |
| Shuttle / breaching pod | 20% | 2.8 | 5.6 |
| Patrol boat / light combat vessel | 25% | 3.5 | 7 |
| Scout / destroyer | 35% | 4.9 | 9.8 |
| Frigate / gunship | 50% | 7 | 14 |
| Light / patrol cruiser | 70% | 9.8 | 19.6 |
| Standard cruiser / carrier | 100% | 14 | 28 |
| Heavy cruiser / heavy carrier | 125% | 17.5 | 35 |
| Battlecruiser | 150% | 21 | 42 |
| Battleship / dreadnought | 175% | 24.5 | 49 |
| Superheavy vessel | 200% | 28 | 56 |
| Orbital satellite (provisional) | 25% | 3.5 | 7 |
| Civilian station (provisional) | 250% | 35 | 70 |
| Military starbase (provisional) | 300% | 42 | 84 |

## Hull families

Explicit proposed families live in `shared/visual-size-catalogue.mjs`. They cover the registered Centauri, Minbari, Narn and civilian hulls and the known Shadow assets. Registered refits/variants inherit a resolvable parent size before their own proposed category. A substitute model is not proof of identical hull dimensions. For example, Shargoti is a battlecruiser although it uses a Sharlin mesh; Letann is a Tinashi variant, and G'Quonth inherits the G'Quan size. Kendari/Ventrus are a shared light-cruiser family. Independent large scouts and civilian ships are assigned provisional visual classes for review. No unknown ship is automatically classified by name.

A fighter is 12% **per craft**, with six existing formation slots unchanged; shuttles and breaching pods use 20%. Satellite, civilian-station and starbase figures are provisional suggestions, not yet approved. The Double Cruiser requires an explicit size decision. Further unregistered models and hulls should be added as their source identities are reviewed.

## Integration boundary

This PR is the catalogue only. It does not change either renderer or any model asset. Next, route hulls, all fighter assets/formation tokens, shuttles and viewer entries through this catalogue, replace per-model normalisation targets (including the native-scale Minbari path) deliberately, preserve orientation and selection/hex anchors, and compare actual visible bounds at a fixed camera scale. Preserve the current Shadow asset sizes, existing model hashes, saved games and rules. No global scale change should be deployed before that review.
