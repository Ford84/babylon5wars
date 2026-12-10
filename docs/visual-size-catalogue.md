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

A fighter is 12% **per craft**, with six existing formation slots unchanged; shuttles and breaching pods use 20%. Satellite, civilian-station and starbase figures are provisional suggestions, not yet approved. The Double Cruiser uses the approved cruiser extent (see revision below). Further unregistered models and hulls should be added as their source identities are reviewed.

## Integration boundary

The runtime now resolves approved categories centrally for registered hulls and variants, prepared models, fighters (including individual formation tokens), shuttles and hull fallback tokens. Classified Minbari models use the same normalisation path as other factions; unclassified models and provisional station/satellite categories retain existing rendering. Map targets use maximum linear extent and retain hex anchors; the classified model viewer uses a common orthographic frame and independent user zoom. The existing Shadow targets, model bytes, saved games and combat rules are unchanged. Actual WebGL appearance and browser fixture expectations still require visual verification; no visual acceptance claimed.

## Dedicated Planet-Killer visual category

Owner-approved dedicated category `planetKiller`: 250% of the current Sharlin baseline (17.5 map / 35 viewer units), or 43.75 map / 87.5 viewer units before racial scaling. The Vorlon 1.25 multiplier produces 312.5%, 54.6875 map / 109.375 viewer units. It supersedes the prior Superheavy assignment; no SCS or gameplay changes. The older table above is the historical proposed baseline, not the current runtime scale table.

## Owner-approved Battle Destroyer and fighter scaling revision

The Battle Destroyer family (Battle Destroyer, Destroyer Escort, Scout, Light Carrier and Heavy Destroyer) uses `frigate` visual size: 40% base, 50% after the Vorlon multiplier (8.75 map / 17.5 viewer). Its HCV rules classification, SCS and mechanics are unchanged. Both prepared petal poses use that same target. All fighters, including Shadow and Vorlon fighters, now use the standard 10% per-craft extent (1.75 map / 3.5 viewer), without the 1.25 multiplier. Other mobile categories retain their prior racial scaling; the Strike Cruiser remains a cruiser even though it reuses the fighter mesh.

## Concurrent historical Centauri registrations (PR #237)

Assign missing visual-only categories to the newly registered base families: Tacit (and Taras variant) Destroyer; Celerian (and Kasta/Nalor variants), Sakar and Talvan Cruiser; Optine (and Valtor variant) Battlecruiser; Centaurum Battleship. Dated configurations inherit their parent category. These are proposed display classifications based on the registered source names, HCV/capital classes, family links and existing comparable ships, not new canon dimensions. No source, activation or combat data changes.

## Shadow Double Cruiser and viewer camera continuity

The stacked Double Cruiser is assigned the same maximum linear display extent as the ordinary Shadow Cruiser: cruiser 80% base, 100% after Shadow scaling, 17.5 map / 35 viewer units. Its existing geometry and proportions are unchanged; it is a single prepared model, not a new playable hull. All six Shadow previews now use the common orthographic frame. The viewer retains camera orientation, distance and zoom when switching models within the same projection mode, while provisional perspective previews keep their own camera state. Closing the viewer starts a fresh viewing session.

## Super-Heavy Fighter category

Owner-approved `superheavyFighter`: 130% of ordinary Fighter extent, 13% of Sharlin (2.275 tactical / 4.55 viewer units). Both fighter classes are exempt from the First One multiplier. Reviewed printed class determines display size independently of formation size. Single-craft units use a centred slot; flights retain their existing positions. No rules or hangar capacity change.
