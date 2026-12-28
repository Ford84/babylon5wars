# Tirrith patrol prototype

The Tirrith map generates its patrol state once at battle initialisation and keeps it in the battle state. One patrol or both patrols are selected with equal probability. When only one is moving, either patrol can be selected. The other waits within three hex steps of Freedom Station. Moving patrols start along the 116-hex station-to-gate route, travel in either direction, and reverse before the installations.

The scenario uses four hex steps per turn and a contact radius of 12 hexes. These are scenario assumptions in `shared/tirrith-patrols.mjs`. The carrier's 24 unspecified embarked fighters are represented in the roster as four Delta-V flights pending confirmation of the fighter type. Its escorts are six Gorith and six Star Snake. The other patrol has six each of Gorith, Double-V and Star Snake.

At the end of a turn, hostile fire involving the station's side can transfer a nearby fighter patrol to the station controller. The station controller may be human or AI. Transferred flights use the normal fighter combat system. The map markers before contact are informational.

## Remaining dependency

The Raider Strike Carrier has no registered playable hull in the current catalogue. Its patrol remains a strategic marker when contact is triggered and reports the missing carrier. Its carrier and 24 embarked fighters do not enter tactical combat. Import and independently review the original carrier SCS, then implement its transfer and escort deployment before releasing this prototype. Do not substitute another hull.
