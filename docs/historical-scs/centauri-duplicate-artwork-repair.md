# Historical Centauri SCS duplicate-artwork repair

Status: **draft repair inventory; artwork not yet reconstructed or certified.**

## Reproduction and scope

The full ordinary game regression on main `c4d014c593ee26c1994c02cae861150983a44703` (Actions run 48672978425, job 149603613975) and the First One integration candidate `3110935fcca2a92a7fc5f0d3880e843ea1e7eaf7` (job 149603614483) report duplicate static and editable SCS files for 14 historical refits in `tests/asset-audit.test.mjs`. This is not a First One mechanics regression. Keep the repair independent of PR #279. The ownership/uniqueness test must remain enforced.

The official Centauri archive has been located and the first-page printed text has been inspected for the relevant refit headings and replacement instructions. The following is a source inventory, not a completed source review. A preliminary per-configuration source inventory (including exact source SHA-256, point values, weapon roster and font embedding status) is in `centauri-duplicate-source-inventory.json`. Run `node scripts/inspect-centauri-duplicate-refits.mjs > refit-repair-plan.json` from the repository root to compare archive records and emit retired, introduced and active damage-track coordinates, armour changes, and duplicate asset status. This is a read-only planning aid, not artwork acceptance; it has not been executed against a local checkout. Nine WCR PDFs have unembedded fonts; Aurillia has embedded fonts. Existing Tacit live artwork already contains the five relevant game font families, but the refit layout still requires reconstruction and rendered verification. WCR denotes the archive directory `Wars of the Centauri Republic`.

| Family | Base hull ID (prefix centauri-) | Source archive member | Refit years | Printed evidence to resolve |
|---|---|---|---|---|
| Tacit | tacit-v3-2e-wcr | WCR/centauri tacit police cruiser.pdf | 1990 | 1990 refit; particle projector replacements; armour refit table |
| Celerian | celerian-v4-2e-wcr | WCR/centauri celerian warcruiser.pdf | 1975, 2007 | 2007 includes 1975; weapon substitutions; armour and sensor tables |
| Kasta | kasta-v3-2e-wcr | WCR/centauri kasta support carrier.pdf | 2007 | Imperial laser replacements; armour and sensor tables |
| Nalor | nalor-v3-2e-wcr | WCR/centauri nalor armored cruiser.pdf | 1975 | Particle projector substitutions; armour and sensor tables |
| Optine | optine-v3-2e-wcr | WCR/centauri optine battlecruiser.pdf | 1966, 2005 | 2005 includes 1966; multiple weapon substitutions; armour and sensor tables |
| Valtor | valtor-v3-2e-wcr | WCR/centauri valtor strike cruiser.pdf | 1966 | Particle projector substitutions; armour and sensor tables |
| Aurillia | aurillia-v1-2e-v6 | Variants-6/centauri aurillia cruiser.pdf | 1985, 2010 | 2010 includes 1985; weapon substitutions; armour and sensor tables |
| Centaurum | centaurum-v2-2e-wcr | WCR/centauri centaurum battleship.pdf | 2005 | Multiple imperial/tactical laser and particle projector substitutions |
| Sakar | sakar-v3-2e-wcr | WCR/centauri sakar carrier.pdf | 1980 | Three pairs of particle projector substitutions |
| Talvan | talvan-v2-2e-wcr | WCR/centauri talvan attack cruiser.pdf | 1990, 2006 | 2006 includes 1990; weapon substitutions; armour and sensor tables |

## Repair requirements

- [ ] For each family, compare original PDF geometry, refit instructions and applicable rating tables with every registered ship record; resolve any source inconsistencies before editing art. Earlier/later refit dependencies must be applied in order.
- [ ] Reconstruct each of the 14 historical configurations' dedicated static and live SCS (28 duplicate refit SVGs); correct base artwork as well if its displayed statistics or equipment do not match its own registered configuration. Do not merely add labels or metadata to obtain different hashes.
- [ ] Validate displayed points, service periods, weapon names, mount numbers, arcs, armour and sensor ratings, hit charts, damage cells, and removal of inapplicable refit instructions. Preserve the source positions for unchanged equipment and all registered damage geometry; reconcile source-backed data discrepancies explicitly.
- [ ] Follow AGENTS.md and docs/ship-import-guide.md section 3a. Inspect source font identities and embedding, restore the real bundled typefaces, add per-configuration typography review records only after source comparison, and run the focused historical typography and damage alignment browser checks. Review the rendered screenshots, not merely XML or file hashes.
- [ ] Preserve historical source and acceptance receipts; update asset evidence through the normal repository process when warranted. Do not change First One mechanics or relax existing checks.
- [ ] Run the Centauri asset audit and appropriate focused regression plus consolidated merge gate. Report tested commit and any remaining source/visual limitations. Do not mark ready or merge until the artwork and checks are complete.

No artwork, combat data, or test assertions were modified by this inventory commit. The previously observed duplicate-artwork failure remains open.
