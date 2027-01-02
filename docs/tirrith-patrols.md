# Tirrith patrols

The Tirrith map generates its patrol state once at battle initialisation and keeps it in the battle state. One patrol or both patrols are selected with equal probability. When only one is moving, either patrol can be selected. The other waits within three hex steps of Freedom Station. Moving patrols start along the 116-hex station-to-gate route, travel in either direction, and reverse before the installations.

The scenario uses four hex steps per turn and a contact radius of 12 hexes. These are scenario assumptions in `shared/tirrith-patrols.mjs`. The carrier carries 24 standard Delta-V fighters only. Its five physical rails hold 6, 6, 6, 3 and 3 fighters. Its escorts are six Gorith and six Star Snake. The other patrol has six each of Gorith, Double-V and Star Snake.

At the end of a turn, hostile fire involving the station's side can transfer a nearby fighter patrol to the station controller. The station controller may be human or AI. Transferred flights use the normal fighter combat system. The map markers before contact are informational.

On contact the carrier enters play with its fighters aboard their assigned external rails and its two shuttles in the internal bay. Its six Gorith and six Star Snake escorts enter as independent flights under the same controller. The carrier uses the normal hangar interface to launch and recover its Delta-V fighters. The Tirrith restriction does not change the general Raider carrier catalogue.
