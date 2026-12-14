# Phase 9H.2 — Directed Energy Weapon mine research

Base: main `7991aa4` (merged #311 Soladon safeguards and #337 mine foundation). No ship registration or public scenario admission.

## Source recheck

- Kitchen Sink §9.9.8 printed p176, supplied PDF, reopened and rendered: automatic first eligible unit ending movement, not entering; 360° fire; activation makes location known and switches signature; fastest rearming; no shot on zero or less; defensive mode only when specified.
- Wars of the Centauri Republic, Centauri Mines p42, [public text reproduction](https://doczz.net/doc/5689161/wars-of-the-centauri-republic) and [second copy](https://www.scribd.com/document/547305928/Wars-of-the-Centauri-Republic): Acar-A 15 CP, range 5, accuracy +3, signature 2/1, armour 2, structure 4, Particle Projector; Acar-B 20 CP, range 6, accuracy +4, signature 3/1, armour 2, structure 4, Light Particle Beam. Neither states a defensive mode.
- Exact Kendari V3 WCR SCS from project ZIP reopened: SHA-256 6ba980b4470bb747b6fc2e05cb3680c43fb3cba4f30e6757061005ed19009451. Projector Standard 1D10+4, -1/hex, FC +2/+2/+1, one shot per two turns; LPB Standard 1D10+4, -2/hex, FC +3/+3/+3, one shot per turn. Reuse existing reviewed cards rather than duplicate them.

## First integration checkpoint

The explicit private `dewActivationResearch:true` server fixture admits only DEW mines and is mutually exclusive with explosive combat research. Actual ship and craft movement-completion boundaries queue the first eligible target. Contacts reveal only location and active status to the opposing side; presets remain private. Detection pulses are recalculated using the active signature. Save/reload preserves the pending intent. At activation-only turn closure, clear unresolved intent without fabricating a shot or changing readiness; retain the active signature. Ordinary scenarios and mixed DEW/explosive combat remain blocked.

The staged `dew-mine-fire.mjs` contract derives arming and damage from the actual weapon cards, uses normal degrading interception, rolls via the existing dice port, and returns Standard particle damage orders. It does not treat DEW as a captor/ballistic salvo. The staged calculation interprets printed accuracy as additive to normal weapon fire control and uses doubled range penalties without lock-on; verify these interpretations with source and full defensive context before promotion. Five regression cases cover real movement, privacy, admission, profiles, conventional hit/damage and rearming/no-shot.

## Remaining 9H.2 acceptance

Wire the DEW intents into the authoritative simultaneous conventional fire tier, including legal reserved gun and fighter interception, canonical defensive EW/jammers/shields, all target aspect and damage choices, actual destruction and readiness, save/replay, and simultaneous mine/ship fire. The current helper returns damage orders only; it does not apply damage in a battle. Add mixed minefield acceptance and other modes/small-craft attacks against mines. Test the actual battle UI. No ordinary gameplay or registered hulls changed. Do not merge as completed DEW combat on pure-contract tests alone.
