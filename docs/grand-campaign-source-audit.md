# Grand Campaign Source Audit

## Authority

*Advent of Galactic Wars — Completely Unauthorized Kitchen Sink Edition*, draft 17 April 2013, chapter 14 (PDF pp. 270–285) and Appendix C (PDF p. 288). This is an unofficial source. Chapter 13 is the tactical campaign reference. Existing B5W 2E rules govern tactical resolution. Page numbers here refer to PDF pages.

## Initial inventory

| Source | Area | Planned stage |
|---|---|---|
| 14.1–14.2, pp. 270–272 | Galaxy generation, celestial bodies, resources and routes | 13E, 13C |
| 14.3, pp. 272–274 | Production, facilities and construction | 13D |
| 14.4–14.8, pp. 274–277 | Strategic orders, movement and operational context | 13E, 13J |
| 14.9–14.13, pp. 277–280 | Encounter handoff and persistent outcomes | 13J |
| 14.14–14.15, pp. 280–282 | Colony administration and first contact | 13I, 13F |
| 14.16–14.22, pp. 282–285 | Research, government, diplomacy and economic tiers | 13H, 13F, 13C |
| Appendix C, p. 288 | Strategic and tactical phase ordering | 13A, 13J |

## Turn boundary

Appendix C places upkeep and strategic orders on the strategic turn, with four tactical turns per strategic turn. Upkeep covers completion, production, trade, food, maintenance and supply checks. The order phase covers production, training and government choices. The tactical sequence has separate order and action phases. The existing tactical campaign uses pulses, so equivalence is not yet established. Record the mapping before implementing clock advancement.

## Architecture proposal

Use a separately versioned grand campaign aggregate linked to tactical campaigns by stable IDs. Keep strategic orders and private projections server-side. Store resolved turn receipts and resource ledger entries atomically. Reuse the existing authentication, ownership, migration and campaign persistence patterns. Design a narrow adapter for tactical handoff and return without duplicating the tactical engine. Grand campaign availability remains opt-in.

## Open decisions

- Confirm how strategic turns map to existing pulses and how to pause for unresolved encounters.
- Review resource rounding, facility capacity, upkeep timing and scenario defaults against the source before coding.
- Establish visibility and simultaneous-order rules for diplomacy and intelligence.
- Audit the remaining chapter subsections individually and record exclusions before marking 13A complete.

## Evidence

Initial source review on 18 December 2026. No runtime tests have been run for Stage 13A. This inventory is a starting audit, not a completed rules specification.
