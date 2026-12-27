# House Churio Stage 4 — scenario fleet and refit registration
Review branch only, not a production release. The recorded fleet consists of Varla Prido (Primus refit), two Demos Heavy Warships, one modified Mograth, one Maximus Defense Frigate, and 13 Sentri carried by Varla Prido. The preset replaces only the chosen side and preserves the opposing fleet. Normal hulls remain standard, including the Demos and Maximus. No crew selection UI is added. Both refits are unique per battle and selectable on this draft branch for testing.
The fixed 13 Sentri use the existing one-to-six flight constructor (6+6+1); purchase at 42 each = 546 points. The fixed selection is automatic and cannot be replaced with other fighters. Original ship base records and models are reused. New SVGs reproduce the Stage 2 icon placements using repository-native editable base art, not byte-for-byte the earlier local draft. All original damage rectangles retained except the expanded Primus hangar row. PR #440 superseded the proposed 180-degree forward arcs. Twin Arrays 13 and 14 now follow the original Primus forward arc from 240° to 120° (240° coverage). Heavy Array 15 covers 180° aft and the extra Guardian Arrays cover 360°. Mograth jump engine armour 4 and power 3 remain assumptions.
## Provisional scenario price
Kitchen Sink §§11.1.2, 11.1.6, 11.1.9, 11.4.4, 11.4.23 and 11.6.1: base + individual enhancements, no compounding. Primus 830 + Elite Crew 415 + Navigator 58 + Security Officer 42 = 1345. Security officer uses normal authoritarian-state price; no 50% premium assumed. Mograth 450 + Elite Crew 225 + ADT 72 + sequential thruster rating upgrades 84 + engine module 45 = 876. Demos 575 each, Maximus 475, fighters 546. Fleet subtotal 4392. These are explicitly provisional subtotals: missing custom hardware/initiative/jump-engine cost rules have not been invented. Do not treat them as balanced tournament prices.
Stage 3 CI (dcb9697) all three workflows passed. Stage 4 CI pending at creation. Custom SCS art and ship combat browser verification, armed-shuttle replacement, boarding, timed hangar tasks, specialist critical paths and final price review are remaining gates. No automatic merge or deployment.

## Revised provisional Varla Prido price — 5 December 2026
Owner-selected test price: 1,475 CP, rounded from the v0.8 Centauri refit-model subtotal of 1,473.49 CP (830 published base + 128.49 estimated hardware changes + 515 crew/officer costs on the original base). The 13 Sentri remain 546 CP; equipped flagship 2,021 CP; unchanged other fleet units give 4,522 CP before optional equipment. The 8 dedicated weapon power, permanent +2 initiative and additional firing-arc effects remain unpriced; the quote remains incomplete and this is not a calibrated final price. Original Stage 4 values above are retained as historical records. No other hull, mechanics or production data changes.

## Optional Churio bonuses

Fleet selection offers Elite Crew for both Churio refits and Expert Navigator
for Varla Prido. Both default to enabled for existing selections and presets.
Deselecting a bonus applies standard crew or removes the navigator respectively
for the entire battle. The security officer, permanent refit hardware and the
recorded flagship initiative adjustment remain unchanged. The provisional
scenario price subtracts the recorded individual enhancement cost of 415 CP
for Elite Crew or 58 CP for the navigator on Varla Prido, and 225 CP for
Elite Crew on the Mograth. These deductions retain the original provisional
hardware valuation and rounding. Existing damage and fixed fighter complements
are preserved.
