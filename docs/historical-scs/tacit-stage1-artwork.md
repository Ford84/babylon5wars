# Tacit stage 1 — source-backed artwork candidate

Original PDF: Wars of the Centauri Republic, Version 3: 2E/WCR, page 1; SHA-256 ebf9b287c69108e1aaf4b6e0e118832a9fc5dd3418be1eacca9fe3acb4f5cbca. Source-derived editable SVG at Git blob 0a924523d7abb68be3fb5f3a896d396be28c540d preserves the original vector paths, positioned source text and already corrected turn-cost row. Both base and refit have dedicated static and live art. The 1820 configuration uses the original 4 projectors; 1990 uses the six printed light particle beam mounts at their registered lower-right positions. Each retained cell was checked against the clipping regions (293 base, 281 refit). All inactive registered cells fall entirely within the removed regions (12 and 24 respectively). The seven armour ratings are restored from the appropriate year column; the inactive armour table, instructions and weapon cards are removed. The LPB card and recognition-key entry are moved without rescaling. Existing combat data, activation, weapon arcs and coordinates are unchanged. The new heading identifies the active LPB bank instead of an instruction panel.

Actual project font blobs (not substitutes):
- City: deb1c0b949303da29b843373c92d3c6f49e54a3c
- Engravers Gothic BT: 42cd33f8e3dd93b4e1280d0248c4c649e0e33429
- Badloc ICG: 7b60d01a69079cc931e64728ebcdf22af9146e69
- Omni Black: 3a1139d60f1b6964967a7e47dffd268d1199e763
- OCR-A BT: db55007abff81677a1067ea274d1bc5b1e242a7f

Every visible glyph in the source has a non-empty outline in the actual bundled TTF. The static SVGs outline positioned glyphs directly using TrueType contours, while live SVGs retain editable text, mapped font family and source glyph origins. Exact glyph coverage and source-derived clipping checks ran; static/live visual proof in the actual game, including all 293/281 damage markers, is still pending. The existing historical typography/browser test is extended to cover both IDs. No final visual approval or merge is claimed. Other 13 refits remain open.
