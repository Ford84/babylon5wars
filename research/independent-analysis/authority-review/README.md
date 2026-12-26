# R1 source authority and acceptance reassessment

26 December 2026 • Input c80bde249d2e6815b170bfa936e0b9046613cf64 • [Evidence commit](https://github.com/Ford84/babylon5wars/commit/37b1282804dfa308499fd7744e7cedd3c7e15301)

**All 23 investigations are complete. R1 remains open for unconditional acceptance.** This supplement updates the dispositions in [the original gate](../baseline-v1/R1.md) and [vector review](../vector-review/README.md). It preserves those snapshots. It confers no gameplay approval. R2 has not started.

## What the evidence supports

The [register](register.json) covers all 1,634 schematic-only cells. Counts measure the scope of each group, not how many cells have a printed equivalent. The [verifier](verify.py) reads 18 distinct parent PDFs, three campaign archives, six custom-source files and a historical station module. It checks source identities and the recorded differences. The 19 published or supplemental profiles come from 15 sheets. A document may govern several refits.

| Authority | Configurations | Cells | Disposition |
|---|---:|---:|---|
| Wars of the Centauri Republic and Showdowns-8 | 11 | 144 | Original sheet instructions supported and product publication corroborated |
| Variants-6 | 4 | 42 | Historical Repair Team source. Keep outside the verified AoG subset |
| Raiders & Privateers-2 | 4 | 24 | Early configuration instructions supported. Publisher release unresolved |
| House Churio and Freedom Station | 3 | 699 | Campaign versions only |
| Confederation Constellation | 1 | 725 | Custom design, distinct from Federation parent |

The [Agents of Gaming stock list](https://www.agentsofgaming.com/b5wstock.htm) identifies BW-172 and BW-117 as released products. It lists BW-133 and BW-162 as prospective downloads. That distinction cannot establish the publication or non-publication of every later digital file. The [publisher homepage](https://www.agentsofgaming.com/) dates closure to November 2002. The three V6 originals credit the Historical Repair Team in 2005. Preserve the catalogue claims, including official-aog on the Asturias and Equata records, as prior metadata only. For this assessment those credits outweigh a folder name or inherited classification. The RP2 revision and copyright markings identify the sheets but do not establish release. Do not use either set as confirmed publisher examples without a release record. Product corroboration does not authenticate an individual scan as a publisher master.

## Independent readings

Each row refers to page one of the matching file and revision in the register. The register's groups use B for light particle beam and A for assault laser, then armour and mount numbers. Commas disambiguate multi-digit sequences. The historical points are comparison evidence only. Centauri refit start dates use servicePeriod.start where available. Hull introduction and refit introduction are different events.

| Sheet | What the source establishes | Historical CP |
|---|---|---:|
| Astur | 1985 beams 6–9. Cumulative 2005 adds 4–5 | 440 / 455 |
| Balciron | 1985 beams 4–5 and 8–9. Cumulative 2005 adds 6–7 | 425 / 450 |
| Falenna | 1975 beams 6–9 | 425 |
| Kendari | 1966 beams 4–9 | 540 |
| Navask | 2002 beams 7–10 | 400 |
| Strela | 2003 beams 6–9. Cumulative 2008 adds beams 4–5 and assault lasers 1–3 | 440 / 470 |
| Armus / Capit | Capit beams 1–3 and primary jump engine replacing cargo G/H. Twelve boxes, armour 4, jump delay 40 | 210 |
| Garut | 2006 assault lasers 1–3 and primary beam 11. Retained laser armour 4/3/3 is inherited from the parent, not independently labelled on the refit panel | 800 |
| Asturias | 2005 beams 1–3. Cumulative 2012 extends through 9 | 510 / 530 |
| Equata | 2008 assault laser 1 | 445 |
| Ventrus | 2007 assault lasers 3–4 | 560 |
| L’Karus | 2231–2243 beams 5–8 | 430 |
| T’Laca | 2226–2243 beams 3–4 | 280 |
| T’Lacran | 2217–2243 beams 1–2 | 110 |
| T’Los | 2223–2243 beams 1–4 | 240 |

The Centauri panels were inspected visually alongside the replacement inventories. The Narn notes specify the earlier weapon and cost. Mount positions follow the later pulse-cannon installations. Two-box beam tracks are the repository adaptation. The notes do not independently specify their rendered coordinates. No equality between replacement-panel coordinates and installed coordinates is assumed.

## Campaign and conversion findings

**Varla Prido and Mograth.** Both House Churio archives and docs/churio-stage4.md record the earlier proposal. Stage 2 tracks reproduce the two resolved profiles within 0.006 PDF points per edge. The old 180° Twin Array proposal was superseded by [merged PR #440](https://github.com/Ford84/babylon5wars/pull/440), commit 3e345711c3d0379a2b492979568387f81e91568f. Its shared/churio-ships.mjs blob 7447c5ce90e3c3f4a7214ba805f537600abdb7cc matches the research snapshot. The focused test comparing six forward mounts and the original vector icons passed. The earlier blanket hold on five arc values can therefore be replaced by the following campaign-only decisions.

| Mounts | Accepted campaign geometry | Evidence |
|---|---|---|
| Twin 13 and 14 | 240° through forward, from 240° to 120° | Corrective merge and Primus donor test |
| Heavy 15 | Aft 180°, from 90° to 270° | Initial pack decisions, stage 2 and stage 4 notes |
| Guardian 7 and 8 | Full 360° | Initial pack decisions, stage 2 and stage 4 notes |

The generic arc origin text is stale. Heavy 15 also carries a forward orientation label despite its aft section and endpoints. Rely on the documented endpoints for this audit. Do not infer official status, complete custom hit charts or validated prices. Mograth jump armour 4 and power 3 remain assumptions. The 1,475 and 876 scenario figures are provisional. No original CP was replaced.

**Freedom Station 2258.** The 2243 source only establishes the parent. The saved stage 6.7 map matches the repository map and the [PR #433](https://github.com/Ford84/babylon5wars/pull/433) layout. The [PR #442](https://github.com/Ford84/babylon5wars/pull/442) merge already contains the research snapshot's revised SCS blob 6b988351906e2ea3a1a5cea69e7f78a0e43a2c6e. The earlier and later versions have the same 60 systems, 658 cell identities and system box counts. Nine reactor and 14 secondary hangar rectangles moved. The register records every before/after pair. This resolves the version discrepancy without rewriting the stage map. The active research coordinates match the later schematic. No independent historical price exists for this refit in the evidence. Zero remains a placeholder.

**Confederation Constellation.** Table 19 of CONFEDERATION B5 wars.docx controls the design statistics. The design and weapon document hashes match the earlier research record. Table 19 supports 1,175 points, distinct from the 500-point Federation parent. The interim reviewed PDF leaves the price blank. The 49 systems and 725 cells are implementation evidence. The source table cannot independently establish all their geometry or a shuttle inventory. The older fixture's six shuttles and resolved zero remain separate. [PR #438](https://github.com/Ford84/babylon5wars/pull/438) records this difference and was not treated as release evidence.

## R1 reassessment

| Criterion | Result | Basis |
|---|---|---|
| 1. Publication populations | Exception | Seven trees reconciled at file level. 350 unassigned records and uncertain release status prevent a claim of exhaustive unique design coverage. |
| 2. Provenance and checksums | Exception | All 23 evidence routes recorded. Four RP2 release claims and four unrelated Centauri fighter catalogue identities lack independent confirmation. |
| 3. Configuration accounting | Pass | 283 hulls, 25 flight profiles and six additional configurations retain dispositions. |
| 4. Exceptional records | Pass | All 23 reviewed, including later custom revisions. Earlier draft exclusions remain. |
| 5. Duplicates, revisions and conflicts | Pass | Campaign arc and station precedence established. Outstanding design and release differences explicitly recorded. |
| 6. Mechanical classification | Pass | No population changes. Supplemental and custom authority stay separate from mechanical class. |
| 7. Completeness assessment | Pass | Prior field review plus replacement mount and track checks. No claim of universal completeness. |
| 8. Missing and ambiguous attributes | Pass | Inherited armour, derived tracks, draft power and hit charts, shuttle discrepancy and stale labels identified. |
| 9. CP preservation and isolation | Pass | The entire authority register is historical evidence and excluded from independent inputs. |
| 10. Exception register | Pass | Read this report with the register, baseline decisions and unassigned records. |
| 11. Reproducibility | Pass | Two identical register builds, both prior manifests and the focused Churio test passed. |
| 12. Readiness assessment | Pass | Inventory research is supported. Unrestricted quantitative use is withheld. |
| 13. Versioned consolidation | Pass | This additive supplement preserves the original baseline and vector audit. |

**11 passes and two exceptions.** The specific five-arc obstacle is resolved at campaign level. Full original-sheet visual comparison under [the governing comparison protocol](../scs-comparison-methodology.md) remains incomplete. Neither a matching checksum nor a successful local artwork check certifies every hit table, arc, ammunition allowance, armour value and rule. Resolve the remaining release and identity questions or document a justified restricted population before quantitative release. No criterion is waived.

## Reproduce

Use a complete checkout, Python 3.12 with PyMuPDF 1.26.6 and Node 24. Keep originals private. Supply the baseline PDF directory, both custom-source directories and the three named ZIPs checked in verify.py. Save the historical module as old.mjs in a private evidence directory. The script verifies its Git blob ID and parses its JSON without executing it.

```sh
# From the repository root, with the historical merge fetched
git show 25a9853930625e9cce4c26660483320fe0761bfa:shared/ships/civilian/civilian-freedom-station-2258-scs.mjs > "$EVIDENCE/old.mjs"
node --test --test-name-pattern='added forward Twin' tests/churio-scs-artwork.test.mjs
cd research/independent-analysis/authority-review
sha256sum -c SHA256SUMS
python3 verify.py "$PDF" "$DESIGNS" "$ARCHIVES" "$EVIDENCE"
sha256sum -c SHA256SUMS
```

Keep assertions enabled. The replay tests the transcribed panel decisions and pinned bytes. Publisher catalogue interpretation and visual readings are human-readable evidence, not automated release certificates.
