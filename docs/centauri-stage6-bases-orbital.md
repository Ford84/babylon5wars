# Centauri Stage 6 — bases and orbital defences

Independent draft from main 58b67efc8d63193442c622ad6832192b0a0d6a1d. Original WCR Version 2: 2E/WCR p1 sheets reopened and rendered. Four disabled configuration candidates; source-only archive SHA-256 87e6d7a273d641fefb2a51bedd714db3f01111d0a19955d106739e7f23a59da9. Exact original bytes and geometry outside Git.

| Configuration | Year | CP | Hull cells | Megaboxes | Hull damage points | Shuttle cells | Systems | Mounts |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Daverous | 2003 | 850 | 476 | 25 | 701 | 36 | 32 | 14 |
| Worthus | 2001 | 2000 | 750 | 34 | 1056 | 36 | 51 | 28 |
| Legion-A | 1966 | 175 | 54 | 0 | 54 | 0 | 8 | 4 |
| Legion-B | 1966 | 125 | 52 | 0 | 52 | 0 | 7 | 3 |

Original hashes: Daverous 41c5d31a4cf083f429964ff76834cf89a3ed57b06733c4c62051709cd78a16c5; Worthus 052dabfa284e97a0bb05dd2223101162da8f09fe8175e5a037ac90534c4f060c; Legion f04b1c692c723716009d5cd63ba908b4df0e6d763a17689f68fb656cb2831f73. Source archive covers 1,510 unique printed cells (59 megaboxes, 72 rotated Worthus cells), 1,404 active cells across four candidates (1,332 hull plus 72 shuttle) and 106 additional duplicate satellite cells. All 49 mount associations, raw shaded path sequences and twelve expanded d20 charts retained. All source groups assigned once; both satellite diagrams compared to their exact duplicate counterpart. Actual polygon vertices retained for the rotated cells. No automatic registration.

## Existing mechanics

Rules Compendium PDF pp115–117, Kitchen Sink §§9.4.1–9.4.8 pp159–161: stationary base rotation, section arcs and same attacker section selection, ten-point megaboxes (no rounding), section armour and independent reactor loss, pooling and primary-only destruction. Daverous: four side reactors plus primary; 4 armour throughout, 80-point side and 100-point primary structure, four 20-cell cargo holds with transfer 3; 12 light fighters and four ordinary 9-box shuttles, 16-cell primary hangar with launch 6; two primary sensors rated 6 each, power 3 each. Four Tactical Lasers, ten Light Particle Beams. Existing base functions exercised via disabled source-count fixture, not mocked combat result. Existing cards reused.

Worthus: 108-point side structures, primary 140. Side armour 5 and primary 6, four 25-cell cargo holds transfer 3, four side reactors and one primary. Two C&C and two primary sensors rated 8 each, power 4 each. Four six-fighter bays at rate 6, four-shuttle primary bay rate 1. Six Imperial Lasers, six Tactical Lasers and sixteen Light Particle Beams. Shared hangar, sensor and backup C&C functions exercised. Printed note: only four main sections; angled systems hit on either adjacent section hit and lost only if both sections lost. Four angled groups contain one Imperial Laser, two Light Particle Beams and one hangar each, but no separate structure/reactor. New pure source-bound helpers calculate exactly the shared hit candidate and section-loss memberships. They are deliberately not wired into the single-owner base power or battle routing model. Existing starbase layout validator requires exactly one structure/reactor per section and each system to be in a single section. Canonical Worthus import blocked pending shared-section integration: random and called hits, section choice, spill, damage/power reconciliation, reactor supply and isolation, shared hangar availability and rotated polygon rendering. No assumed split power demand.

Legion: one individual record per A and B, 24 structure, 6 sensor rating 6/power 3, 6 reactor, 4 pivot thruster N/A rating, defence 10, +12 initiative. A has two tactical lasers and two beams; B one imperial laser and two beams. Compendium PDF p127 / Kitchen Sink §9.8 pp171–172: stationary, pivot, command loss, tow and release; shared runtime exercises with test-only unmanned fixture. Original page shows two copies each; printed (4) is sheet count evidence, not by itself a compulsory four-unit purchase. No unsupported mixed-group rule imposed. Verify service narrative and unmanned eligibility before import.

## Remaining acceptance

Local git DNS fails. All source fonts unembedded; actual font restoration, final visual inspection, canonical standalone Legion SCS (not whole four-diagram page), independent receipt and importer required. Daverous and Legion runtime fixtures are not registered hulls. Worthus requires shared-sector runtime integration and exact rotated-cell overlay treatment. Consolidated gate required after integrated import. No production or main changes.
