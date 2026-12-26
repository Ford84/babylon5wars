# R1 field review and replay

Read each row with the same ID in [comparison.jsonl](../baseline-v1/comparison.jsonl) for page and source, then [hulls-resolved.json](../datasets/hulls-resolved.json) for effective systems, weaponMounts and hitCharts. The [first pass](fields.jsonl) is preserved. Its provisional labels, unordered rays and chart matches are superseded for these three comparisons. Earlier [render checks](visual.jsonl) cover 118,443 cells at two pixels per point. Ink occupancy does not identify a component.

## Armour

[armour.jsonl](armour.jsonl) gives evidence type and observed rating for each system. The 7,332 numeric agreements include candidate badge associations, shared sections, manual readings and provisional custom evidence. Their authority differs. The second reading extracts numeric spans and words, decodes the Engravers Gothic P–Y digit mapping where used, and matches circular labels to individual damage tracks by minimum distance with a 30-point limit. The lookup never minimises differences in ratings. [Panel transcriptions](panels.py) apply dated armour tables, collective labels and detail readings. Station section badges are shared. Six campaign additions use Stage 2 values, including the provisional Mograth jump rating. The interim Confederation PDF supports only the fields it actually marks.

* Capit’s central retro uses 3. The 2 belongs to the forward weapon. Its conversion inset shows jump armour 4. Centaurum weapons 9 and 10 have 3 on the parent and 4 in the 2005 assault laser panel. The adjacent inner thrusters have 4.
* Lupa escort, matter, particle and plasma show 4 over the drive. The effective rating is 3. Preserve 4 as the printed reading and withhold the effective value from source-based comparisons.
* T’Lacran early and standard cargo A lack an associated rating. The effective zero cannot establish printed zero. The reviewed Confederation tractor has a blank armour line. The effective 3 remains a design assumption.

## Directed arcs

[combat.jsonl](combat.jsonl) stores starting bearing, clockwise sweep and maximum circular endpoint discrepancy in degrees. Forward is zero. [Extraction](extract.py) uses vector paths and an interior Bézier point to choose the shaded side. Match by damage-track distance within 85 points, with [explicit anchors](callouts.py) for shared or displaced symbols. Base sectors use section positions. Full circles ignore start bearing. Empty or ambiguous geometry cannot be treated as a full circle. The Planet-Cracker's forward arrow and row-only text give zero angular width. The five Churio additions follow [campaign decisions](../authority-review/README.md). The 24 Confederation readings use the interim diagram's printed direction and width. These readings confer no publisher authority.

The existing ten-degree screen now tests directed endpoints. It accommodates drawn hex glyphs, including roughly 307° through 53° for 300° through 60°. It cannot prove exact boundary play. 2,758 of 2,771 pass this screen. The following 13 are held. Values below round the artwork to nearby conventional bearings for readability. Use the ledger for measurements.

| Sheet and mount | Drawing, start / sweep | Effective start / sweep |
|---|---|---|
| G’Karith 1, 2 | 240/240, 60/240 | 270/180, 90/180 |
| Thentus and Heavy Thentus 5, 6 | 240/180, 300/180 | 210/180, 330/180 |
| Sheganna 1 | 300/120 | 270/180 |
| Kendari 1966 replacement pair 4–5 | 240/240 | 270/180 |
| Federation Constellation phasers 1–4 | 240/180, 240/120, 0/120, 300/180 | 210/150 twice, 0/150 twice |

Preserve the measured symbols. Verify the intended hex convention or errata before treating any difference as a game defect. The Federation parent and Confederation design are separate.

## Hit charts

For every section, combat.jsonl stores status and observed intervals with labels. [Reconciliation](reconcile.py) sorts printed ranges, uses geometric text rows to recover split columns and handles missing punctuation. Shared tables expand by section. The unarmed transport uses the upper panel. The Tradana and Rolentha Minbari notes replace 9–10 and 8–9 respectively with jammer hits. Keep the printed base table in the source when analysing another operator. [Normalisation](labels.py) covers abbreviations and section names. The audit tests each effective d20 partition and compares all 21,000 roll outcomes. Source extraction and manual readings remain fallible.

* 843 section charts agree on intervals and normalised targets. Another 192 share intervals with alternate labels. [targets.jsonl](targets.jsonl) lists ID, section, first and last roll, printed target, effective target, category and section weapon IDs. Of 240 label pairs, 142 narrow a generic family to a locally installed subtype. This supports compatibility only. Another 90 retain qualifiers, alternatives or different names. Six pulse-to-beam substitutions follow the four early RP2 notes. Two involve the interim Confederation primary chart, including tractor/jump and hangar versus jump. Do not infer identical target selection or fallback behaviour.
* Fifteen sections differ in intervals. Varla Prido and Mograth account for four. Both entire effective charts match their Stage 2 drafts. Freedom 2258 accounts for five against the parent. Confederation forward and aft account for two against the interim diagram. All eleven remain version-specific.
* The other four are upgraded Talvan primary (printed 10 overlaps, effective sensors start at 11), parent Freedom primary (18 absent, effective sensors 15–17 and reactor 18), and Jastat and Jadul aft (effective direct primary routing versus generic section table). Keep the two routing exceptions separate from transcription errors. No rules override is inferred.

[differences.jsonl](differences.jsonl) lists system evidence, observed and effective armour, arc triples, or chart status and affected rolls. A review flag records a disagreement or limitation. The full ledgers retain the underlying readings even when no flag is raised.

## Replay

Run from this directory in a complete checkout with Python 3.12, PyMuPDF 1.26.6, SciPy 1.17.0 and NumPy 2.3.5. Supply private files outside the checkout. PDF contains Drive originals by ID and the Federation parent by SHA-256 with a .pdf extension. CUSTOM contains House_Churio_Stage2_Pack.zip and Confederation_Constellation_Reviewed.pdf. Both custom hashes are checked. Keep assertions enabled.

```sh
PDF=/absolute/originals CUSTOM=/absolute/custom sh replay.sh
```

The replay verifies the manifest and earlier baseline and authority manifests, checks every selected original hash, rebuilds the private page cache and regenerates armour, combat, differences, scope and targets. The final manifest check passed after fresh extraction. For an offline consistency check run `python3 audit.py && sha256sum -c SHA256SUMS`. Manual observations are versioned inputs. Replaying them tests application of the readings and cannot create a second independent reviewer.

For the earlier census use `python3 population.py "$PDF"` with all 603 files. Earlier renders use visual.py and inspect_fields.py with the same directory, Node and librsvg. See the [baseline](../baseline-v1/README.md) and [authority replay](../authority-review/README.md) for additional private material. No original PDF is redistributed.
