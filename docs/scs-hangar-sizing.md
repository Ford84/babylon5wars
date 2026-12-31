# Hangar icon sizing

A shared hangar vector can be placed with a launch rate and the reference
launch rate represented by its source artwork. For example, a placement may
contain the following fields.

```json
{"id":"kind:hangar","region":"shipDiagram","launchRate":6,"referenceLaunchRate":2}
```

The composer scales the source horizontally by the ratio of those rates,
centred on the original artwork. It updates the placement bounds before
collision checks and records both rates for SVG validation. The reference
rate must be supplied from the source sheet or import data. No rate is inferred
from the number of damage boxes. Omit both fields to retain the original size.

This changes the illustration only. The ship's launch rate and capacity must
still be supplied in its mechanical data. The standalone utility can also
prepare an SVG with explicit rates.

```sh
python3 scripts/scs-catalogue/size-hangar-icon.py source.svg sized.svg --launch-rate 6 --reference-rate 2
```
