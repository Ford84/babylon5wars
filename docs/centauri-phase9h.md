# Phase 9H — specialist warfare (source preparation and rule foundation)

Independent of open Phase 9F (#331) and Phase 9G (#333). Exact original Seltat Showdowns-5 V1 and Leevan/Tavor WCR V3 sheets reopened; fingerprints and source-backed damage rectangles in `centauri-phase9h-source.json`. Reproduce with `python scripts/prepare-centauri-phase9h.py /path/to/centauri_official.zip /new/output`. Original PDFs and font binaries are not committed. All three editable and outlined static SVGs generated locally using the actual project faces; Tavor's italic note uses the existing City Medium Italic face, with no synthetic second slant. Final registered-browser typography/overlay review remains pending.

| Hull | Year | CP | Hull boxes | Shuttle boxes | Weapon mounts |
|---|---:|---:|---:|---:|---:|
| Seltat | 2134 | 550 | 320 | 20 | 7 |
| Leevan | 1970 | 340 | 296 | 45 | 7 |
| Tavor | 2005 | 700 | 399 | 9 | 7 |

1,089 unique original vector cells, 19 reviewed shaded arc associations and 10 printed chart tables. Leevan weapons 1/2 share a single original wedge. Both minesweepers are printed Uncommon variants; retain source parent identities. Seltat includes two 10-box minesweeping shuttles (thrust 4, armour 0, defence 8/10); Leevan two ordinary 9-box shuttles and three 9-box specialist shuttles (thrust 3, armour 2, defence 10/11). No fighters. Tavor has two 18-box Mass Drivers, printed power 9, 8d10+60 Standard, -1 per 6 hexes, FC +2/--/--, one shot every four turns. No shaded firing wedges for these two mounts; no assumed arcs. Ordinary beam arcs retained. Tavor forward hit chart includes both side-mounted drivers; side chart must choose only appropriate side. Confirm source-specific fire arcs before promotion.

## Shared rule foundation

Kitchen Sink §§9.6.3 (pp164–165), 9.9.5–9.9.7 (pp173–175); Compendium Mine Detection and Minesweepers. `shared/specialist-warfare.mjs`: pure server-side detection allocations, automatic detection-only bonus (+4 Seltat/+3 Leevan), full-strength offensive bonus 4 for minesweeping shuttles, half strength for ordinary small craft, signature + range, active DEW signature and terrain rounding, detection batch validation, side-specific contact views, later-turn specific lock, doubled range penalty for general lock, medium fire control/fighter fallback, damage rules and upgrade cost. No new command/API/UI yet. Ordinary zero-speed ships are not automatically derelicts. Kitchen Sink §8.7.1 pp116–117 and original Tavor card: staged Mass Driver eligibility, 8d10+60 validation, armour bypass/structure-only damage with discarded excess; target stationary base/enormous/total derelict; planet bombardment requires dedicated scenario. The pure damage function expects caller-resolved facing section and capacity; no ordinary hit-location roll. No weapon promotion or gameplay activation.

## Outstanding acceptance

The minefield scenario layer still needs authoritative purchase/placement, hidden state serialization, EW phase/movement hooks, specific lock-on and targeting, proximity/captor/DEW activation and damage routing, specialist craft launch/recovery and UI. Mass Driver needs source arc resolution, power/readiness, unrestricted interception and direct facing-structure damage integrated into the existing guided/automatic fire pipeline; planetary bombardment separate. All three remain disabled; no schema registration or source acceptance receipt. Local pure tests and exact source geometry tests passed; consolidated CI must run on integrated PR. No production changes. Do not treat source-only green tests as complete Phase 9H.
