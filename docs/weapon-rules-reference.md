# Weapon rules reference — Stage 17
Source: Babylon 5 Wars Rules Compendium, Second Edition, copyright 2000, project PDF "2nd Edition Rules Compendium.pdf". References below are **one-based PDF page numbers**, not assumed printed pagination. Rules are paraphrased. This is a research register, not executable configuration. Coverage labels describe existing code, not a certification of complete rule fidelity.

## Weapon categories (PDF p67; technology chapter pp68–104 and following)
| Type ID | Source | General rule / exceptions | Current coverage |
|---|---|---|---|
| particle | 67–76 | Ordinary damage and armour; interceptable; defensive capability depends on rating. Pulse and other modes are separate. | Existing Twin Array, Guardian Array and fighter guns; special variants not audited |
| laser | 67,77–78 | Cannot normally be intercepted or fire defensively; typically raking, but use listed modes. | Battle Laser; exceptions and hybrid arrays pending |
| plasma | 67,79–82 | Effective armour floor(A/2), no permanent reduction by default; usually range-dependent damage, use actual card; interceptable. Mag gun exception to range loss. | Accelerator and Stream; special cases pending |
| molecular | 67,83–86 | No universal special damage procedure; interceptable except stated exceptions; some weapons ignore armour. | Not established |
| electromagnetic | 67,87–90 | Weapon-specific critical, dropout or disabling effects; no blanket extra critical rule. | Not established |
| matter | 67,91–92 | Ignore armour, discard overkill; interceptable. | Matter Cannon |
| gravitic | 67,93–98 | Extra power, split fire, forced movement/facing and shields depend on device; some effects precede ordinary fire. | Not established |
| antimatter | 67,99–100 | X = target number minus actual roll; negative misses, cap X only if specified. Damage formula per card. Roll even for automatic hits. Without lock-on double distance before calculating range penalty, not penalty itself. Separate critical chart. Interceptable. | Not established |
| ionic | 67,101 | No universal radiation damage modifier; interceptable; Ion Bolt excludes other energy weapons on firing turn. Ion torpedo is ballistic. | Ion Bolt fighter path; other ionic weapons not established |
| ballistic | 67,102–104 | Launch before movement, resolve before other fire; fixed target and origin; LOS at launch, separate launch/distance ranges, normally no range penalty; no intercept degradation. Proximity exceptions below. | Not established |

## Firing modes (PDF pp42–47)
| Mode ID | Source | Resolution contract | Coverage |
|---|---|---|---|
| standard | 42 | One volley; normal location, armour and overkill subject to type/behaviour. | Implemented |
| raking | 42 | Split total into full subvolleys (default 10, card may specify X) then remainder. Separate location rolls; armour/shields already paid on same shot not paid again. Against fighter/shuttle use entire damage on one individual in standard mode. | Implemented for existing weapons; audit exceptions |
| piercing | 43 | Declare before roll; >=4 OEW, -4 hit; lock-on not required (jammer allowed). Capital/base three sections; HCV fore/aft three, side two with defender resolving ambiguity. Medium/LCV one volley, -2 per damage die minimum 1 per die. No smaller targets. Divide evenly, defender allocates remainder to distinct sections; reroll primary on side charts; discard overkill and damage to lost sections. | Existing Battle Laser path; HCV/base and all edge cases not certified |
| sustained | 43–45 | Double power throughout arming and holding; private until fire. Damage uses first listed ordinary mode (raking for sustained-only unless specified). Same target on continuation; maintain double arming, LOS and arc through movement, with prescribed immediate reacquisition exception. Auto-hit after earlier hit, otherwise reroll. Carry armour/shield-paid state across turns. Default two turns, S(X) overrides. One full deactivated cooldown turn; interrupted final turn may count. Not prearmed unless exception. | Not established |
| flash | 46 | Single volley, reroll location for excess rather than ordinary structural overflow; armour each new location. Primary forbidden until facing section's systems AND structure exhausted. Other units in hex (including friends) receive 25% original damage, half-up; exceptions such as energy mine use full damage instead. | Not established |
| pulse | 46–47 | One hit roll, separate volley-count roll plus floor(hit margin/grouping range), normally grouping 4 but card overrides; cap at card maximum. Each pulse independent location and armour. Roll even for automatic hit. Against selected small-craft units in same hex use best defence; defender distributes pulses among selected targets. | Not established |
| linked | 47 | One hit roll and common location/individual; separate volleys and armour. Later shots after system destroyed go to structure without destroyed-system armour. Default standard damage. | Fighter linked path; audit edge cases |

Special is a card-specific designation, not an eighth generic damage algorithm. Hybrid weapons may list multiple modes and type-dependent profiles. Never infer mode permission from type.

## Special behaviour research register
| Behaviour ID | Source PDF | Contract / research boundary | Coverage |
|---|---|---|---|
| variable-charge | 79–81 | Alternate arming durations and damage formulas from actual card; no generic assumed multiplier. | Plasma Accelerator |
| armour-erosion | 81 | Plasma Stream uses five-point raking; permanent armour weakening; unlike normal raking, subsequent subvolleys do not bypass armour already encountered. Review exact erosion ordering and fighter interaction before changes. | Existing implementation needs audit |
| guardian-interception | 73–74 | Protect nearby friendly target only with prescribed geometry, arc, defensive allocation and availability; not offensive simultaneously. | Existing Guardian Array path; audit |
| repeat-on-hit | 69 | Particle Repeater conditional additional attacks with escalating penalty and lock-on; exact limits per description. | Pending |
| sustained-power-exception | 70 | Particle Cutter has special power and initial arming exceptions; other sustained restrictions remain. | Pending |
| combined-fire | 71 | Particle Concentrator may combine with eligible nearby units; review geometry and aggregation before enabling. | Pending |
| overheat | 72 | Quad Array rapid fire may require cooldown or special critical roll; use weapon-specific thresholds. | Pending |
| energy-web | 73,81–82 | Interceptor/plasma web protection is not ordinary interception; weapon-specific effects and exceptions require separate research. | Pending |
| automatic-proximity-defence | 74–75 | Pulsar mine automatic small-craft attacks in movement, finite target capacity and defender selection. | Pending |
| hybrid-mode | 77–78 | Laser/pulse arrays switch profiles; cooldown may constrain other profile. | Pending |
| forced-movement | 93–98 | Gravitic devices can alter target movement/facing before ordinary fire; exact device timing required. | Pending |
| tractor | 93–94 | Separate tractor stage, eligibility, relative velocity, power and capture rules; not normal damage. | Pending |
| accuracy-damage | 99–100 | Antimatter margin-based formula and optional cap; separate critical table. | Pending |
| exclusive-energy-fire | 101 | Ion Bolt prevents other energy weapon use by same fighter that turn. | Existing fighter path |
| ballistic-launch | 102–104 | Record origin, target, warhead, launch and travel range; resolve before ordinary fire. | Pending |
| missile-ammunition | 103–104 | Track rack inventory, missile-specific range, fire control conditional on LOS, magazine critical; fighter launches independent of flight rolls. | Pending |
| proximity-target | 104 | Secret hex target unless exception; launch LOS, no lock-on, usually no hit roll; scatter if specified; ordinary interception unavailable; half damage against enormous units. | Pending |

This is a first-pass special-behaviour index, not an exhaustive inventory of every named weapon exception in the compendium or supplements. Read the full individual entry and critical tables before implementing any pending item.

## Current catalogue mapping
| ID | Type | Modes | Extra |
|---|---|---|---|
| plasma-accelerator | plasma | standard | variable-charge |
| twin-array | particle | standard | two shots per turn |
| battle-laser | laser | raking,piercing | raking size 10 |
| plasma-stream | plasma | raking | size 5, armour-erosion |
| matter-cannon | matter | standard | type effects |
| guardian-array | particle | standard | guardian-interception; small craft offensive restriction |
| light-particle-gun | particle (proposed normalisation) | standard/linked installation | fighter schema |
| ultralight-particle-beam | particle (proposed normalisation) | standard/linked installation | fighter schema |
| ion-bolt | ionic | standard | exclusive-energy-fire |

Statistics remain in weapon-catalog.mjs and official SCS; do not replace them with illustrative rulebook examples. For example p79's accelerator damage example differs from current catalogue; reconcile against exact SCS before changing.

## Implementation audit and next stages
Current weapon-catalog.mjs derives armourMode from class and assigns specialRules by weapon ID. Fighter records use different field names. weapon-targeting.mjs hardcodes piercing requirements. vorchan-damage.mjs handles type armour, overkill and mode flags. Its armourPaid handling needs explicit Plasma Stream exception audit against p81. Unknown type/mode must fail closed in future registries, not default silently to normal. Stages 18–22 should migrate existing behaviour with compatibility tests, then implement unsupported mechanics separately. No new rules enabled by this document.

Minimum future tests: armour 5 plasma -> 2; matter overkill discarded; raking 25 -> 10/10/5 and repeated location armour once; raking small craft one target; piercing OEW 3/4, jammer, HCV geometry and remainder; sustained interruption/continuation/cooldown; flash primary gating and collateral; pulse margin/cap and small craft distribution; linked destroyed system; antimatter range doubling and margin; ballistic launch/impact and no degradation. These are proposed tests, not executed results.

## Stage 18 — initial weapon-type registry
shared/weapon-types.mjs recognises ten categories, rejects unknown types and refuses executable armour defaults for unsupported categories. weapon-catalog.mjs now derives existing armourMode metadata from the registry without changing card shape or statistics. Legacy fighter cards are mapped explicitly. Overkill and interception metadata are descriptive until their consumers are migrated; ionic support remains partial. tests/weapon-types.test.mjs adds four compatibility/validation tests. CI and deployment verification pending. No unsupported mechanics enabled; further rule implementation requires reopening the original Compendium.

## Molecular Disruptor — staged source record
Tigara v2: 2E/SF gives 6 power, 2D10+30, −1 per hex, +4/+2/−4 fire control, no interception, one shot per four turns. Both the Second Edition Rules Compendium (PDF p83) and Kitchen Sink §8.5.2 (p98) specify Raking, whereas the Tigara card says R, P. Source record retains both; Raking (10-point volleys) is the conservative provisional mode. The special effect applies once per successful hit against a ship to its facing structure armour, regardless of whether any damage actually struck that structure. Accumulate losses, apply only during the Critical Hit Step, floor armour at zero; no same-turn effect and no armour-damaging special ability against advanced armour. Do not use the immediate Plasma Stream erosion path. The source card is indexed in STAGED_WEAPON_CATALOG only. The generic weapon-import JSON contains conventional statistics only; the separate reviewed source record retains the special effect and discrepancy. Promotion requires the dedicated runtime mechanic, resolution of the mode discrepancy, and tests of simultaneous damage, multiple hits, destroyed structure, and replay.

### Molecular Disruptor runtime
Raking only is the project decision (rulebook precedence). Successful raking shots enqueue one loss on the facing physical structure independent of location/penetration; the replay reducer creates the pending entry only on completion of that shot. At the critical step the pending list is consumed into the normal armourLoss field, with zero floor, and destroyed structures do not redirect to primary. For heavy combat ships shot from a side with no side structure, use geometric forward/aft half; at an exact beam use the defender's first rake section selection (not a subsequent primary redirect). Ships with only primary structure use it. Advanced armour blocks this special effect unless the firing hull is explicitly an advanced race; existing adaptive armour is distinct. This ambiguity handling is a project interpretation, not an additional printed rule. The weapon is promoted to the shared catalogue; no Tigara activation is implied.

## Antimatter Converter and universal Flash implementation (staged)
The source card follows Tigara v2: 2E/SF: 5 power, Flash, (4×X)+2, -1/hex, +4/+4/-6, no defensive intercept rating, one shot per three turns. X is the unclamped to-hit target minus actual d20, floored after the non-stacking X−2 critical; a miss produces zero. The non-stacking range critical adds three hexes before the usual linear no-lock doubling. For Flash, the initial target takes full damage and each other deployed unit in the hex takes a separate 25% volley, rounded half up; every other fighter in the direct target's flight receives collateral. Reroll missing systems and Primary until the entire facing section is gone. Armour is charged afresh on every surviving physical system; overkill rerolls, never leaks automatically into structure. Guided prompts and deterministic replay share the same reducer. Source-independent collateral facing uses normal approach geometry or a defender choice if unavailable; exact side of an HCV uses normal forward/aft decision. Hardened advanced ship armour doubles. No mine entities exist in the current ship fire snapshot; mine collateral and special attached-pod dual-target interactions need review before broader use. The card remains staged pending automated/browser acceptance; no hull activation implied. Generic import refuses unreviewed Flash and antimatter cards. The corrected Tigara bundle requires the Raking-only artwork, not the old reference sheet.

## Current specialist capability registry (supersedes Stage 17 coverage labels)
The canonical index is `shared/weapon-behaviours.mjs`. Six reusable inline
flags retain their existing composition behaviour. Seven dedicated families
now expose exact subject/domain routes, module and regression references and
explicit scope limitations. They do not add generic flags or grant permission
to promote a new weapon. Existing Gravity Net, Pulsar Mine and tractor
dispatch consume the same route definitions; ballistic profile lookup checks
that every low-level profile has a registered route. Existing weapon card
shapes, source-review fingerprints, promotion allowlists, dice, phase timing
and hull activation are unchanged.

| Dedicated family | Active scope | Deliberately incomplete |
|---|---|---|
| Automatic proximity defence | Pulsar Mine craft movement | Other devices |
| Forced movement | Gravity Net | Other gravitic devices |
| Tractor | Physical tractor equipment | Chained/competing links and simultaneous ship tows |
| Ballistic launch | Ballistic Torpedo, Ion Torpedo, Energy Mine, basic Class-S rack, Razarik, Tishann and Tarza torpedoes | Other missile racks and specialist warheads remain staged |
| Missile ammunition | Razarik, Tishann | Class-S rack and Tarza staged; no Tishann reload rate |
| Proximity targeting | Energy Mine | Other hex-targeted devices |
| Exclusive energy fire | Existing Ion Bolt fighter selection | General hybrid ship arrays |

Six unimplemented research entries remain fail-closed: repeat-on-hit
(Particle Repeater), sustained-power-exception (Particle Cutter), combined-fire
(Particle Concentrator), overheat (Quad Array), energy-web and hybrid-mode.
This is a consolidation of previously implemented paths, not new tabletop
rules or an exhaustive category certification. Existing source references
above remain authoritative. Focused tests: `tests/weapon-behaviours.test.mjs`,
plus the linked existing module tests.

## Centauri conventional cards — 7 December 2026
Original PDF page 1 weapon cards and power diamonds reopened and visually
reviewed from the supplied Centauri archive. Kitchen Sink PDF pp72,74,88;
2E Compendium PDF pp42–47 (ordinary modes) and Basic Weapon Criticals.
No new algorithm or specialist behaviour.

| Weapon | Source | Power | Damage | To-hit range | FC (L/M/S) | Intercept | Rate | Mode |
|---|---|---:|---|---|---|---|---|---|
| Imperial Laser | Centaurum v2 2E/WCR, corroborated by Optine, Celerian, Talvan, Kasta and Aurillia | 8 | 4d10+8 | -1/3 hexes | +3/+2/-5 | n/a | 1/4 turns | Raking |
| Heavy Particle Beam | Lupa v2 2E/V4, particle variant | 2 | 2d10+6 | -1/hex | +4/+3/+2 | -2 | 1/turn | Standard |
| Light Particle Cannon | Cestus v1 2E/V6, Raider refit; Dux and Liuli cards agree | 2 | 2d10+8 | -1/hex | +4/+2/0 | -2 | 1/2 turns | Raking |

Range limits are not printed; retain null rather than inventing a maximum.
Imperial Laser uses fractional range steps, not damage falloff. Both Raking
cards use ordinary ten-point volleys, but the particle cannon remains
interceptable. Source classification is separate from mechanical review;
the WCR and HRT V6 sheets remain expanded candidates. The Lupa is
from Variants 4. Exact source digests are recorded in each weapon module.
No Lupa hull or other ship activated by this change. Fighter plasma,
fighter missiles and Mass Driver remain separate work. Tests:
tests/centauri-conventional-weapons.test.mjs, weapon-catalog.test.mjs and
weapon-import.test.mjs. The latter's historical promotion list is updated
to the exact reviewed catalogue, retaining negative assertions.

### Shared defensive mechanics Stage 1 — Earth Alliance energy web
Source reopened: 2E Rules Compendium PDF pp38 (nonstacking defence), 49 (active interception), 73 (Interceptor and Heavy Interceptor Battery), 86 (Phasing Pulse Cannon), 153 (advanced defensive targeting affects active fire only), 233 (advanced sensors). The four reviewed Earth interceptor cards already feed ship, fighter, Combat Flyer and ballistic hit calculations. Register the dedicated energy-web route without enabling generic arbitrary composition. Passive protection now also observes authoritative forced shutdowns from Energy Damping Field and burst-power constraints before/independent of fresh power allocation; the public offline ID list contains no requested offensive/defensive mode. All attack adapters carry the actual weapon where applicable. Physical arcs and reverse approach (ballistic launch origin rather than moving launcher), reactor state, destroyed/repair-locked mounts and single strongest covering printed rating retained. No active shot reserve consumed and no Guardian/Belt Alliance web, no League weapons. Explicit interpretation: range-zero shield bypass is a separate printed shield rule; no blanket web bypass added. Source-specific phasing and sensor rules remain distinct from active interception. Tests: energy-web-integration, earth-alliance-phase1, earth-stage3-mechanics, weapon-behaviours. New candidate awaiting GitHub CI; no live deployment or local test claim.
