# Original Federation Constellation

![Original ship control sheet](original-schematic.svg)

The [editable sheet](original-live.svg) preserves the reviewed text and positions. The preview uses outlined glyphs from the project's fonts so it can be viewed without installing them. See [the typography review](review.json) for the font mappings.

This historical reference retains the original four strength-40 shield symbols. The playable Confederation conversion keeps its own ratings and live counters.

## Reproduction

Use the original constellation.pdf from the reviewed source package, PyMuPDF 1.26.6 and fontTools 4.61.1. Run from the repository root.

```sh
python scripts/scs-vectors/reconstruct-constellation.py /path/to/constellation.pdf --check
node --test tests/scs-vectors.test.mjs tests/scs-constellation-reference.test.mjs tests/confederation-constellation-scs.test.mjs
```

Omit `--check` to regenerate both sheets. The generator paints the registered silhouette, 31 system tracks and four facing symbols in the original drawing order. Each of the 402 damage cells has a paired fill and stroke. The `data-source-cell` identifiers describe source artwork order only. Gameplay damage allocation remains separate.

The tests compare registered artwork and the reviewed editable source. The historical browser check verifies the live fonts using the existing Constellation viewer styles.
