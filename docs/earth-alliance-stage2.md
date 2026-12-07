# Earth Alliance stage 2 — fighter catalogue registration

All six original FCSs in earth_official.zip, Ships of the Fleet, page 1, were reopened, text and printed armour/damage diagrams compared. Exact source member, revision and SHA-256 are in shared/earth-fighter-source.mjs. The source files themselves are not committed.

| Fighter | CP each | Structure | Thrust | State |
|---|---:|---:|---:|---|
| Tiger-Class Starfury | 47 | 11 | 8 | Registered |
| Nova-Class Starfury | 52 | 12 | 10 | Registered |
| Starfury | 57 | 13 | 12 | Registered |
| Badger | 70 | 15 | 10 | Source only |
| Thunderbolt | 80 | 15 | 13 | Source only |
| Aurora Gamma | 61 | 13 | 12 | Source only |

The three conventional fighters use the same flight chart, linked Uni-Pulse Cannon, ordinary fighter movement, damage, recharge, defensive fire and carrier purchase paths. They are available to eligible Earth Alliance carriers only; the other three are retained in EARTH_STAGED_FIGHTERS, outside the executable lookup, until their equipment is implemented. Existing fighter assets and generic fighter presentation are used; no new 3D models or original graphical SCS assets are supplied in this commit. No ship hull imported.

The printed cards class Uni-Pulse and Gatling as Particle despite their names; Compendium PDF p75 and Kitchen Sink PDF p81 say Standard-mode damage, not multi-pulse rolls. Uni-Pulse uses the engine's ordinary −1 per gun defensive rule; Gatling prints −2. Gatling is registered as a fighter weapon for the later Thunderbolt integration but no Thunderbolt is enabled.

Badger rear gun, Basic Fighter Missiles, Thunderbolt navigator, and Y-missile dogfight mechanics remain pending. Source-only equipment is deliberately not an executable ammunitionWeapon. Tests: tests/earth-fighter-catalog.test.mjs, tests/fighter-catalog.test.mjs, tests/weapon-catalog.test.mjs. CI status must be confirmed for this exact branch revision before merging.

## Basic Fighter Missiles
Shared missile card and installation capacities 8 (Badger) and 6 (Thunderbolt). Launch 2 per fighter per turn; 10-hex launch range, halved by jammer, 30-hex travel limit; +3 built-in missile bonus independent of fighter guidance; fixed 10 Standard damage per missile. Purchase 8 CP per missile including reserve, reload one per fighter per full hangar turn, lose one loaded missile per volley penetrating armour for at least two points. Fighter ammo and ballistic engine reused; legacy Centauri stock remains compatible, Earth stock cannot reload torpedoes. Both fighter profiles remain staged until their respective tail gun and navigator mechanics are ready. Y-missiles, dummy missiles, and range-limited ammunition visibility remain deferred. See tests/earth-fighter-missiles.test.mjs.
