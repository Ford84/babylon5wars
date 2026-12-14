# Stage 3C — shared rules corrections

Base 2fdbc757d333254be07bb2990bf85db77a307ed1. Stage 3B PR #355 remains separate; this branch changes only the shared called-shot engine, adds tests and records tractor audit results. Original Compendium PDF pp48,90,93–94,236 and Kitchen Sink §§8.6.5,8.8.1 reopened. Seven installed Vorlon Lightning Cannon hulls affected; the Strike Cruiser's archaic Lightning Gun is a different weapon and remains outside this exception.

## Implemented

The called-shot options now admit the verified Cannon physical track from front or mounting side, using its canonical forward track ID in the existing command format. Do not substitute the narrower weapon firing arc for target exposure. The roll penalty, allowed attack modes, armour and overkill are unchanged. Damage adjudication respects the dual attachment if the forward structure is lost, and committed shots preserve private rolled orientation when checking geometry after a weapon has been destroyed. The existing guided/pulse/replay helpers resolve the same system, and subsequent volleys against a destroyed prong revert to the ordinary random-location route. No changes to hull registration, historical data or other First One called-shot policy. The ordinary structural overflow convention stays canonical (forward then primary if destroyed), since the Cannon paragraph does not specify an alternate overflow selection.

## Tractor review

The cited sources do not establish simultaneous ship tow chains, competing link arbitration or sums for multiple targets, so retain the existing restrictions and the already supported independent small-craft capture links. No blanket mechanic expansion. The original rules do explicitly allow a non-disabled captured pilot to shoot into the hangar, applying unarmoured damage to the bay with the captive's box last, then unarmoured supporting structure damage. Current shared/tractor-beams.mjs exposes pure helpers but shared/battle-tractors.mjs does not implement the full resisting pilot battle path. This is a confirmed separate integration gap; track for Stage 3D across hangar occupancy, guided/automatic firing, ownership and critical/damage consequences. Do not claim complete tractor acceptance or allow capture without the retaliation rule. Candidate minesweepers and Mass Driver remain in their existing specialist PR.

## Verification

New focused tests cover all installed Lightning Cannon hulls, aspects, rolled geometry, destruction, dual attachment, direct and pulse damage, and immunities. Existing central planner selects targeting, standard/guided damage and Vorlon specialist regressions. Local checkout attempted; GitHub DNS resolution failed, so full Node tests depend on GitHub CI. Consolidated gate required before merge. No deployment.
