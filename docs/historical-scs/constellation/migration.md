# Confederation Constellation presentation migration

The live viewer uses the standard ship template with the reviewed Stage 10.3G
artwork. The original SVG remains the authority for its vectors and the
registered Confederation hull remains the authority for combat data.

## Rebuilding

Run these commands from the repository root.

```sh
python3 scripts/scs-catalogue/migrate-confederation-constellation.py verify-index
python3 scripts/scs-catalogue/migrate-confederation-constellation.py build
python3 scripts/scs-catalogue/migrate-confederation-constellation.py verify
node --test tests/confederation-constellation-presentation.test.mjs
```

Inkscape is required for the independent source measurements in
`verify-index`. The `index` action regenerates the index after a reviewed
source or hull revision. A changed source requires updating its pinned SHA-256
and reviewing the mapping first. The generated SVG uses the current catalogue
composer, including its weapon cards and component key. The source artwork
provides the physical diagram and its original paths and outlined numerals.

## Validation

The index binds 49 systems and 725 cell IDs to catalogue components and the
registered hull revision. The build checks all 24 mount arc annotations against
the hull. The original incomplete interceptor rows are centred in the
reproducible expansion pass. The side hit chart is labelled “Not recorded”
because the registered sheet has no side chart.

The live viewer maps damage marks into the indexed artwork, displays current
shield strength at the four source positions, and provides pointer and keyboard
mount selection. The revision guard falls back to the registered sheet if the
hull revision or original sheet changes.

The visual acceptance workflow mounts the actual Ship Systems view with a
changing condition and checks the artwork, damage marks, shields and mount
selection. It uploads a screenshot of the live sheet as an Actions artefact.

This migration leaves the hull's combat readiness and selection flags unchanged.
