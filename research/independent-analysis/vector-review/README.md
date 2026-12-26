# R1 follow-up • 47 incomplete vector comparisons

This supplement supersedes the **bounds** queue in [the assessment](../baseline-v1/R1.md) at 53912b3402e6e532cc07de240176ff9ba4545ae3. The original baseline, source transcriptions, production geometry and CP are unchanged. No evidence here approves a weapon arc, armour rating or valuation.

All 17,210 system cells on the 47 flagged profiles were rechecked. The initial 11,721 matches reproduced exactly. [cells.csv](cells.csv) identifies the remaining 5,489 by configuration, system, cell and evidence. [summary.json](summary.json) records profile totals, offsets, artwork paths and hashes.

| Additional evidence | Cells | What was checked |
|---|---:|---|
| PDF component rectangles | 3,342 | Individual rectangle operators inside compound drawings, previously hidden by the overall drawing bounds |
| Translated PDF panels | 512 | Four Lupa variants, two Legion satellites and two light transports, one fixed translation per complete panel |
| Rendered PDF grid | 1 | Planet-Killer capacitor at [240.75, 601.75, 247.5, 608.5]. Visual inspection confirmed the cell. An 8× rendering tests nine points on each edge and the interior |
| Configuration schematic only | 1,634 | Distinct bounds in the exact variant artwork. This establishes implementation consistency only |

The PDF screen now covers 260 of 283 profiles in full, including one rendered-grid exception. The other 23 have complete schematic coverage. All 10,059 cells on those 23 profiles also passed a separate whole-SVG check for distinct matched bounds. Freedom Station 2258 accounts for 658 schematic-only cells and Confederation Constellation for 725. The two Churio refits account for 41 and the other 19 profiles for 210. Comparing these against the parent PDF alone conflates the two layouts.

The original tolerance remains 0.12 PDF points per edge. Translations are display minus source coordinates, applied uniformly without resizing. Where the sheet repeats a layout the left copy is used. The detector checks for duplicate registered positions and reused evidence within a profile. The rendered capacitor is not counted as a standalone vector. A drawing bounding box alone cannot identify the system or establish correct gameplay.

**Remaining source review.** Keep the 23 schematic-only profiles separate from full original-page matches. Use the schematic-only rows for independent checks of replacement instructions and refit authority. The five Churio arcs in [the exception record](../baseline-v1/arc-exceptions.jsonl) remain provisional. The broader visual comparison and R1 gate remain open.

## Replay

In a full checkout with Python 3.12 and PyMuPDF 1.26.6, use the private PDF directory described in [the baseline guide](../baseline-v1/README.md). From this folder run the following commands with assertions enabled.

```sh
sha256sum -c SHA256SUMS
python3 review.py /path/to/originals
sha256sum -c SHA256SUMS
```

The verifier checks PDF hashes before parsing. The final manifest check covers the regenerated results, including the SHA-256 of every schematic used. No private publications are included.
