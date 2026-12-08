# EA Stage 15 — partial specialist batch

Baseline: merged Stage 13 PR #169, main `1eee1f3ca0c4bcc852f8ec7dbc686207b3d1d240`. Combined patch includes all six Stage 14 hulls plus the three Stage 15 hulls, not the previously merged 22 units.

## Canonical registrations

| Source-reviewed hull | CP | Systems | Mounts | Ship cells | Shuttle cells | Ammunition cells |
|---|---:|---:|---:|---:|---:|---:|
| Apollo Alpha, 2E/SF2 | 900 | 38 | 20 | 559 | 40 | 240 |
| Warlock Alpha, 2E/S3 | 1800 | 53 | 32 | 837 | 20 | 80 |
| Hyperion Aegis, 2E/SF | 800 | 35 | 15 | 515 | 20 | 40 |

All three original PDFs and reviewed vector assets are bundled separately. Sources and review receipts must not be committed as PDFs. Canonical source JSON, SVGs, registry and evidence are in registration.patch. Aegis retains its historical pending record as evidence of earlier status.

## Rules and decisions

- Class-LH: Apollo and Warlock printed cards: capacity 20, no power, once per turn, FC +4/+4/+4, +10 launch range. Basic missile range 30, maximum travel 70. Rules Compendium missile rack magazine section (printed p104): ordinary magazine critical natural 20, distinct exceptions for Class-R/A and B. No LH-specific exception verified; use ordinary natural 20 as explicit interpretation, with existing quarter magazine-strength raking damage. All existing ammunition restrictions and one-space/two-space inventory accounting retained.
- Aegis: Rules Compendium Experimental EW System: external unarmoured pods, rating three CCEW against one fighter flight per pod, cannot stack with another pod or ordinary OEW/CCEW from that ship. Compendium Called Shots: -8 for exposed system, standard/pulse only, no ballistic/raking/flash/piercing; Aegis +2 gives -6. Direct target and deterministic damage replay added; destroyed system falls back to normal random hit location. Critical 16+ disabling previously implemented. Player-side selector patch is based on exact main source; browser not run.
- Existing older test catalogue-size expectation changed 67 to 68 and previously inactive LH assertion changed to active, retaining source-card checks. Historical stage tests retain original source identities; Aegis historical disabled record retained and active record independently verified.

## Remaining official sources (11)

Babylon 5 battle and diplomatic configurations; Hephaestus; Orion Epsilon; Explorer; Shadow Omega; Earthforce One; Hyperion Assault; Tantalus; Laertes Assault; Tethys Escort Carrier. They remain unregistered/disabled. Stage 14 inventory notes preserve precise blockers. No unverified station power distributions, armed-shuttle profile, advanced armour, armed-pod or barracks rules invented.

50 of 61 official-section PDFs now covered locally (45 hulls/platforms and six fighters, two heavy satellites on one PDF). 17 supplemental Richard Bax PDFs are separate. Main still 36 EA hulls/platforms. 130 local targeted tests passed; full GitHub regression and browser acceptance outstanding. No production change or model work. `registration.patch` includes exact main-only UI and test hunks in addition to locally tested core patch; these require integrated validation.
