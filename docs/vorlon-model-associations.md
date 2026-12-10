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

## Assault Fighter preparation

The source-reviewed Assault Fighter (Version 2: 2E/SF2) now has its own visual entry, FCS association and centred individual-craft display. Interim presentation uses the existing closed/open Heavy Fighter meshes and textures, broadened 15% and thickened 10% before normalising to the owner-approved Super-Heavy Fighter extent. The original Heavy Fighter and Strike Cruiser are untouched. This is explicitly a proxy: central-hull re-sculpting and differentiated twin weapon-bearing geometry require a dedicated new GLB pair through the normal model import pipeline. The original source's modelDeferred marker remains true until that dedicated asset is prepared. No original FCS, rules or purchase changes. Focused tests prepared; exact-head CI pending.
