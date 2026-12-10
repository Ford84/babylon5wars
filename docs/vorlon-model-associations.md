# Vorlon current fleet model associations
Model assets imported by PR #208, merge f7a7b806. Five activated ships and the activated Heavy Fighter use the registered models below. Source-reviewed ship receipts and printed SCS geometry remain unchanged; model metadata is independent of source rules.
| Hull | Model | Basis |
| --- | --- | --- |
| Battle Destroyer | Battle Destroyer (closed petals) | Shared destroyer silhouette |
| Destroyer Escort | Battle Destroyer (closed petals) | Printed Battle Destroyer variant; identical illustration |
| Scout | Battle Destroyer (closed petals) | Printed Battle Destroyer variant; identical illustration |
| Light Cruiser | Light Cruiser (yellow/black) | Renamed original yellow model; same geometry and scale |
| Transport | Transport (copper) | Named matching asset |
| Heavy Fighter | Heavy Fighter (closed petals) | Named matching asset, six-slot formation |
Open-petal alternatives remain prepared for future rendering states; no mechanics are inferred from the poses. Reuse the standard visual-size classes: destroyer 35%, light cruiser 70%, small transport 25%, fighter 12%. Asset rotations initially match registered preview orientation [0,0,0]; tactical orientation has not been independently rechecked in this association PR. The initial rename retained existing SCS associations; subsequent owner-directed corrections are recorded below.

## Model identity corrections — PR #238
The yellow Heavy Cruiser is now Light Cruiser; the original four-pronged copper Dreadnought is Heavy Cruiser; the new symmetric eight-pronged asset is Dreadnought. Destroyer and its open pose are renamed Battle Destroyer; Novo Carrier is Supercarrier. At the time of PR #238, Heavy Cruiser and Heavy Carrier retained the yellow asset pending the separate SCS assignment review. The Dreadnought keeps its existing model URL, now containing the eight-pronged asset. No SCS statistics, rules, activation flags or source receipts change.

## Owner-directed model associations
| Hull | Model | Presentation |
| --- | --- | --- |
| Heavy Cruiser | Bronze four-pronged Heavy Cruiser | Existing heavy-cruiser size |
| Heavy Carrier | Bronze four-pronged Heavy Cruiser | Existing heavy-carrier size |
| Strike Cruiser | Single Heavy Fighter mesh | Cruiser size, no fighter formation; open mesh follows existing public petal state |
The Light Cruiser retains the yellow model. The Heavy Fighter retains its own FCS and six-slot formation. No new asset bytes, combat rules, source-review receipts or activation changes.

## Owner-approved size revision

All five Battle Destroyer-family SCSs and both registered poses now use the Frigate visual category (50% of Sharlin after Vorlon scaling). First One fighters use standard fighter size (10%); the Strike Cruiser remains at 100% and uses a single fighter mesh. No changes to combat classifications or damage data.

## Viewer petal control

The public model viewer lists one entry per SCS/FCS. Transport (Open Petals) is no longer a separate list option. A viewer-only Open/Close Petals control appears when the selected Vorlon asset has a registered open-petal counterpart. Identity, original sheet, size and formation are retained; selecting another model starts closed. The tactical public petal state and combat mechanics are unaffected.

## Dedicated Assault Fighter model pair

The owner-supplied closed and open GLBs are imported as separate original assets using the permanent model import workflow, with both exact SHA-256 input receipts retained. Both meshes have distinct port/starboard Light Discharge Gun housings and embedded textures. The open mesh has a wider petal span, with the same longitudinal extent. The native forward gun apertures are at +Z; a 180-degree Y rotation aligns both to the canonical tactical -Z nose. Preserve native geometry, apply 2.275 map / 4.55 viewer maximum extent, display as one centred craft, and use the existing public petal state and viewer control. The original Assault Fighter FCS is unchanged. Only runtime model availability is updated; the archived source receipt is retained. Exact integrated gate pending.
