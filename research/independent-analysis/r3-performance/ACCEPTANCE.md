# R3 — Weapon Performance Research

**Accepted on 27 December 2026 for the research objective in the [roadmap](../research-governance.md).** All ten topics have source evidence and reproducible checks. The decision releases five sets of named fields for one controlled starship comparison. It leaves the wider catalogue, integrated ship performance and Combat Points outside that release. R4 has not started.

This decision supersedes the earlier R3 status reports, including [the interim assessment](ASSESSMENT.md). It uses the [R2 contract](../r2-foundations/PROTOCOL.md) on top of the unmodified R1 inventory. R3A–E organise the evidence below. The roadmap specifies research topics without a sample quota. The five sheets are a purposive sample of different mechanics. No inference about their frequency in a fleet or faction is warranted.

## What changed

The Battle Laser and Heavy Laser Cannon illustrate why firing cycles matter. At five hexes against the reference target, the heavy laser has the larger expected output per attempt, 35.7 against 30.6. Over twelve turns a ready mount can fire three heavy shots or four battle shots. The totals reverse to **107.1 and 122.4** respectively. This comparison holds the target in arc throughout.

### R3A and R3C — Matched results

Each cell is expected raw damage over twelve turns, including misses, averaged uniformly over hexes at the given distance. Values are rounded to two decimal places. The last two columns each change one condition from the five-hex case.

| Sheet and weapons counted | 1 hex | 5 hexes | 9 hexes | 5 with web | 5 with turn 2 off |
|---|---:|---:|---:|---:|---:|
| Earth Omega Alpha · heavy lasers, heavy pulse, particle beams | 1372.40 | 837.60 | 617.38 | 614.40 | 782.40 |
| Narn G'Quan · heavy lasers, light pulse, twin arrays | 1239.96 | 621.42 | 145.33 | 350.46 | 576.18 |
| Minbari Sharlin · neutron lasers, fusion cannons | 1831.20 | 1096.92 | 816.58 | 802.12 | 1029.93 |
| Centauri Primus · battle lasers, twin arrays | 1626.40 | 817.92 | 287.67 | 522.67 | 764.72 |
| Centauri Vorchan · twin arrays only | 342.00 | 159.60 | 31.24 | 95.76 | 146.30 |

The Primus exceeds the Omega in the one-hex case but falls below it at five. The assumed geometry matters too. At five hexes, four steps ahead and one step towards the next clockwise direction, the Primus produces 1156.8 and the Omega 951.9. Averaging across all 30 hexes reverses that ordering. These are conditional outputs of the listed weapons. No movement, armour, target degradation, attrition, tactical weighting, embarked craft or valuation enters this table.

[Exact results](comparisons.json) include the registry, scenario, ring means in distance order and conditional shot counts, means and variances. Fractions are stored as strings. [The experiment](engagement.py) uses a fixed capital target, defence 15, OEW 1, DEW 0, lock, clear line of sight and uninterrupted power except in the shutdown case. All mounts start ready, fire on availability and use ordinary modes. The web case subtracts four once, matching the Omega's printed 16 to 12 and 18 to 14 differences, applied here to a synthetic target. No active defensive shots enter this table.

A panel is one sector class on a hex ring. The six vertices belong to the outgoing side. Side offset j means d−j steps along its starting ray and j along the next clockwise ray. Probe angles identify equivalent sectors, not exact bearings of the interior hexes. Weight each row by its number of offsets divided by 6d. All 90 positions at distances 1, 5 and 9 are represented. The five sheets and three conditions give 1,350 cases represented by 630 rows. Each case holds position throughout.

## R3B — Source decisions

The [Second Edition Rules Compendium](https://drive.google.com/file/d/1bGNAy4RzX0v8lzi7_yhBEH95QBOsTapA/view) supplies procedures. [Ships of the Fleet](https://drive.google.com/file/d/1SeDCsNem-gwq9yeE8AfGP0js7t5-n1hq/view) p89 explains the revised sheets and corrections. Use the identified 2E/SF v3 card for the named configuration. All references use PDF page numbers.

| Original one-page sheet | Fleet page | Mounts | Cards | Decision for ordinary output |
|---|---:|---:|---:|---|
| [Omega Alpha](https://drive.google.com/file/d/1JEaWm0Zt4Keb1ni0RLi-w6LfsI9n5JQr/view) | 109 | 24 | 4 | Exclude Mk-II against capital targets |
| [G'Quan](https://drive.google.com/file/d/1f449_Leo2JAaRbHo32GioYtPVJtCv8Fk/view) | 191 | 12 | 4 | Treat mines as hex effects separately |
| [Sharlin](https://drive.google.com/file/d/10daIDUYwpIi3PD7-abTCOPxkR7hxDMps/view) | 140 | 25 | 3 | Separate electro-pulse dropout |
| [Primus](https://drive.google.com/file/d/13IVe_nZrPV2msvUm2Ygn--ixWjep-Xds/view) | 172 | 12 | 2 | Both ordinary cards included |
| [Vorchan](https://drive.google.com/file/d/1HTDYR1ATEHI7VMOrHVXUfrJIV9SDGpd0/view) | 176 | 3 | 2 | Keep accelerator readings separate |

Each standalone SHA-256 matches R1. Each page matches the corresponding collected page in whitespace-normalised text and rendered pixels at 144 dpi. This establishes which published revision was inspected. The two copies reproduce the same artwork and cannot independently rule out a printing error. The card readings include control by class, signed range step, interval, intercept, turns, power and damage. These were checked against the resolved fields, including twin shot count and pulse grouping. The accelerator interval describes full charge.

The [source ledger](source-results.json) keeps both volume digests, five sheet digests, 15 card occurrences covering 12 types, R1 restrictions and directed mount observations. Mount tuples give printed number, component ID, card ID, measured start and width from R1, then adjudicated start and width. The [replay](source_gate.py) measures the PDF curves again, assigns symbols by proximity to damage tracks and compares a separate printed-number transcription with the frozen evidence and registered geometry. Omega particle beams 7–12 and 13–18 share respective diagrams. Angles increase clockwise from forward. Both endpoints must lie within 10 degrees of the inferred 30-degree grid for the study. This is an explicit drawing interpretation, with agreement required on both direction and extent.

The audit screens 2,771 R1 arc records across 283 hulls. Thirteen above tolerance on six other configurations remain on hold by ID in the ledger. Only the 76 study mounts received this original-page replay. The other hulls, 25 flight profiles and six excluded candidates receive no new eligibility. R1 field-review flags and the authority flags on Sharlin, Primus and Vorchan remain attached to the inventory. The collected edition and field checks resolve the narrower question of what these specific pages show. They confer no approval of every field, alternate edition or simulator behaviour.

## R3D — Rules and checks

| Roadmap topic | Compendium pages | Adjudication and tested boundary |
|---|---|---|
| Distributions | 37–39, 46–47 | Exact fair dice, miss mass at zero, independent rolls conditional on a fixed state. Enumerate pulse count from d5 plus one per four points of hit margin, capped at six for these guns. |
| Accuracy | 36–38 | Defence plus OEW less DEW plus control and signed modifiers. The jammed Omega example gives 18 on d20. A nonpositive ordinary threshold gives no hits. Grouped flight attacks use a different procedure. |
| Fire control | 38, 103 | Capital and heavy, medium and light, then small craft use the three respective columns. Unavailable entries cannot become zero bonuses. Missile rack control requires the launcher and impact LOS. |
| Range | 38, 79, 102–104, 109 | Round intervals up before doubling for no lock. Twin Array and Light Pulse lose two per hex. At five hexes a Twin Array shot has threshold 10 and expectation 4.75. Plasma damage attenuation is additional. |
| Cycle | 33, 44–45, 71, 80 | A four-turn gun fired on turn 5 returns on 9, or 10 after shutdown on 6. Twin shots roll separately. Charge resets after firing or shutdown. Sustained fire has a separate cooldown. |
| Arcs | 34–36, 74 | Include half-hex boundaries. Check both ends, exterior points and wrap. Same-hex direction requires reconstructing prior positions. Unresolved bearings cannot enter the study. |
| Damage modes | 42–47, 68–71, 77–78, 83 | Test standard, raking, piercing, sustained, flash, pulse and linked examples separately. Raw output stops before hit-location allocation. |
| Interception | 34, 49, 55, 57, 59, 71, 73–74, 103–104 | Separate active declarations, passive web, grouping, flight and ballistic exceptions. Apply each defensive shot to one attack. |
| Requirements | 33–38, 43–45, 73 | Require power, readiness, target class, arc, LOS and mode prerequisites. Normal power is assumed available. Optional half-powered twin fire on p48 is disabled. |
| Special effects | 46, 79–80, 87, 104, 109 | Separate mine placement, dropout, charge and armour cases retain their distinct units and uncertainties. |

### Damage and timing

- Standard volleys pay armour separately. A 25-point rake splits 10, 10, 5. Against structure 5, array 3, then the same structure, 17 gets through. Linked guns share hit and location, paying armour separately while the location survives. Later shots pass to structure after destruction.
- Piercing requires a listed mode, at least four OEW and a −4 pre-roll adjustment even without lock. The defender can distribute 35 as 12, 11, 12. Heavy vessel side hits use two sections. Destroyed portions and overkill are lost. Medium and light targets use the reduced single volley rule and are outside this split calculation.
- Sustained requires double power through arming and continuation, the same target, LOS and tracking or prompt recovery. After a hit the continuation is automatic, after a miss it rerolls. No initial sustained state or combination with piercing is assumed. Turns 4–6 of a sustained three-turn sequence require turn 7 off. A failed continuation can supply that cooldown. The tracking judgement is an input.
- Flash reassigns excess to fresh locations, rerolling primary until the facing is cleared. The 40-point example marks 8, 4, 8 and 7. Ordinary collateral is a quarter rounded half up. Mines use their own area rule. The helpers take legal locations as inputs.

### Defensive and specialist results

- Declare defence before seeing rolls. Three −3 interceptors give six against a single ordinary shot and nine against a ballistic shot. An Omega heavy pulse at five hexes facing zero to three eligible −2 shots yields 55.95, 47.55, 43.5 and 43.5. A Twin Array may split offence and defence. Lasers resist ordinary active interception. Earth web protection persists in offensive mode and does not stack. Switching normally costs a deactivated turn. Heavy batteries switch during power allocation. Guardians require defensive readiness, arc towards the attacker, the same incoming damage sector and a shorter distance to the attacker.
- Three Mk-IIs give six against a grouped multi-fighter attack and nine against an individual ordinary shot. At zero the grouped flight still rolls for partial hits. For self-defence the whole flight commits and linked contributions stay together without degradation or an arbitrary cap. Six paired guns can allocate 8, 2, 2. Defensive Intercept requires the friendly ship's hex after movement and guns facing the launch hex. The pool may split against ballistics only, with offensive rating reduced by three to a minimum of one.
- The p103 basic missile example gives 16 − 8 + 3 + 3 = 14. Losing launcher LOS removes the final three. Fighter control also needs arc and no other fire unless a navigator waives those two restrictions. Ordinary defence cannot intercept proximity weapons.
- G'Quan mines require LOS to a hex at range 1–50. Direct, scatter and fizzle probabilities are 0.75, 0.15 and 0.10. Scatter uses six directions and d5 capped by launch distance. Damage of 30 or 10 includes friendly units and each fighter, halved against enormous units. Expected raw damage at the aim hex is 24 at one hex and 22.8 at ranges 3 and 50.
- Sharlin electro-pulse hits force end-turn dropout of an eligible fighter or shuttle. Super-heavy fighters are immune. With zero through three damage-reduced criticals the conditional chances are 1, 2/3, 1/3 and 0.
- Vorchan charge caps at three. At range five against armour five, halved to two, mean damage given a hit is 2.8 then 12. The full-charge card on p176 gives 27 using +12. The generic example on Compendium p79 gives 20 using +5. Preserve both outcomes. No universal correction or blended estimate is supported.

## R3E — Reproduction and release boundary

Run from this directory. The offline suite uses the frozen research data. For original-page replay place the seven linked files in one directory under the names fleet.pdf, compendium.pdf, omega.pdf, gquan.pdf, sharlin.pdf, primus.pdf and vorchan.pdf. The replay used PyMuPDF 1.26.6 and SciPy 1.17.0.

~~~sh
python3 -B -m unittest discover -s ../r2-foundations -q
python3 -B -m unittest discover -s . -q
python3 -B source_gate.py /path/to/pdfs > /tmp/r3-sources.json
cmp source-results.json /tmp/r3-sources.json
python3 -B engagement.py > /tmp/r3-results.json
cmp comparisons.json /tmp/r3-results.json
~~~

[Acceptance tests](test_acceptance.py) independently reconstruct actual bearings from hex coordinates, count opportunities analytically and recompute moments from dice identities and direct pulse enumeration. They reject altered eligibility, claim, population and revision. Exact conditional results have no Monte Carlo sampling error. The cases share source readings and scenario assumptions. Agreement does not measure uncertainty in those readings or predict battle outcomes. The existing statistical and context tests retain their original reference scope.

This closes the research stage. Any new claim requires its own source and applicability decision. Keep unresolved fields out of quantitative use. No production mutation, whole-catalogue certification, historical price fitting or independent CP assignment follows from this decision.
