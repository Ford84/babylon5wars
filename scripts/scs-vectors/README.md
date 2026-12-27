# Original SCS vector catalogue

Retained from PR #430 for reuse during ship artwork imports. The catalogue contains 44 registered assemblies and primitives from six digest-checked source sheets. It is a build-time tool and is not imported by the browser.

Use `listVectors` and `placeVector` from `index.mjs` to select artwork. Placement translates the original geometry and matching damage boxes. Supply `boxCount` to reject mismatched tracks. Map spatial cell order to verified gameplay IDs separately.

Rebuild from the original PDFs using Python 3 and PyMuPDF 1.26.6:

```sh
python scripts/scs-vectors/extract.py /path/to/source-pdfs --check
node --test tests/scs-vector-catalogue.test.mjs tests/scs-constellation-reference.test.mjs
```

Omit `--check` to regenerate the catalogue. Source PDFs are not committed. The original Federation reference is in `docs/historical-scs/constellation`. The active Confederation reconstruction and its geometry are maintained separately in the stage 10 master files. The earlier playable conversion from #430 is superseded by that work.
