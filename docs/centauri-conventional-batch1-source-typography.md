# Centauri conventional batch 1 — source typography evidence

Source-only audit, not artwork acceptance or a registration receipt. Original archive SHA-256 403bc5ec688a0a2ca176e804d791f4add0c1adfa0eb04e2563a85177285885d8. All 13 original PDF fingerprints independently match the existing source manifest. PyMuPDF 1.26.7; 3,071 positioned text spans and 30,034 glyphs. 27 configurations are covered by these 13 source sheets; generated configuration artwork was not available for comparison.

| Family | Embedded / total PDF font resources | Positioned spans | Glyphs |
|---|---:|---:|---:|
| aurillia | 5/5 | 278 | 2581 |
| falassa | 5/5 | 191 | 1530 |
| soladon | 5/5 | 196 | 1424 |
| taras | 5/5 | 184 | 1520 |
| celerian | 0/21 | 295 | 2999 |
| centaurum | 0/30 | 287 | 2950 |
| kasta | 0/26 | 227 | 2223 |
| nalor | 0/30 | 239 | 2313 |
| optine | 0/30 | 287 | 2944 |
| sakar | 0/33 | 227 | 2137 |
| tacit | 0/15 | 173 | 2033 |
| talvan | 0/17 | 249 | 2901 |
| valtor | 0/30 | 238 | 2479 |

All five required semantic font families are present in each original PDF. Four V6 sheets use embedded subset fonts, with local resource names F1 City-Medium, F2 BadlocICG, F3 OmniBlack, F4 EngraversGothicBT and F5 OCR-ABT. All nine WCR originals use **unembedded** font resources with per-document indices and names City-Medium, BadlocICG, OmniBlack, EngraversGothicBT-Regular (some also EngraversGothicBT), OCR-A. Source indices cannot be copied between WCR sheets. The unembedded source rendered outline and extracted bounding boxes may reflect renderer substitutions; preserve source positioning evidence but do not mistake substituted glyph appearance for correct typography.

Compared actual CSS declarations in src/style.css at dd44b2db17333d575a0ca3731760be24432a8e43: City (weight 500 for Medium), Badloc ICG, Omni Black, Engravers Gothic BT, OCR-A BT are declared. This establishes named mappings, not actual browser font loading or glyph appearance. Actual source face names and local resource IDs, spans, glyph origins, sizes, colours, directions, and source samples are in the downloadable evidence package `centauri-batch1-source-evidence.zip` (757359 bytes; SHA-256 b8e79bd8f64f079315514060221aba33e5cfa8ad469be791c0ad37b3c0a68206). No fonts or PDFs are included in that package. A reproducible extraction script is included.

Soladon source reopened visually: 2002, 475 CP, Celerian Variant (Uncommon/Rare), no date qualifier on the sheet; HRT design/SCS credit dated 2005. Public search did not recover a primary V6 descriptive text resolving the designation. Do not assume a date or treat a secondary conversion as errata. Keep Soladon blocked, independently of the other 26 configurations.

The prior transcription ZIP still cannot be transferred to the current workspace (file service denies raw bytes). No candidate or SVG has been modified or approved. On recovery, apply the existing correction script, compare source-side evidence to each active configuration (including alternative panels), complete per-configuration typography and source receipts only after actual comparison, run the normal importer in dependency order, and require the consolidated gate. No production change or new real importer run.
