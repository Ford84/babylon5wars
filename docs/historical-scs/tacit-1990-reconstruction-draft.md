# Tacit 1990 first reconstruction draft (not approved)

Original: Wars of the Centauri Republic, Version 3: 2E/WCR, page 1, SHA-256 ebf9b287c69108e1aaf4b6e0e118832a9fc5dd3418be1eacca9fe3acb4f5cbca. Reopened the supplied original PDF using PyMuPDF 1.26.7, inspected rendered sheet and positioned text and vector paths, compared the registered base and refit records from 6d2c4e5430693193df077f5be41c963698d22baa.

* 1820 base: 300 points, 5 mounts, 293 registered ship/shuttle cells. 1990 refit: 325 points, 7 mounts, 281 registered ship/shuttle cells.
* The printed replacement panel retains 6 two-cell light particle beam mounts (2–7) at its original lower-right coordinates, matching registered refit geometry. The four retired six-cell particle projectors must be removed. No registered coordinates or gameplay data have been changed.
* Source armour table specifies tactical laser 2→3, side thrust 2→3, aft structure 3→4, main thrust 2→3. Seven blank armour circles are populated from the 1990 column. Other ratings remain unchanged.
* The PDF printed Turn Cost row repeats the Turn Delay sequence, while the formula specifies 1/2 speed and the registered cost row follows that formula. Preserve game data; resolve the artwork correction during final source review.
* Independently extracted original vector squares and projected retained cells using the recipe locally: **281/281 registered target cells matched, 24 retired cells absent, 0 unassigned vector squares** (0.35 pt tolerance, rounded source coordinates). Local preview rendered with Inkscape; fonts were substituted because the actual bundled fonts are not available in the container. The preview is not approved artwork and the precise title/spacing, card/panel layout, clipped-region seams, static fallback and browser damage alignment still require review.
* The first local static export exposed text in referenced SVG defs; expanding source groups and removing only whitespace-only residual text addresses this failure path. The integrated CLI and actual-font outline export have not yet been executed against this PDF.
* No final assets or approval receipts have been written. The 1820 base must also be reviewed for the blank armour circles, alternate panel and movement chart. Do not merge on the basis of this draft.

Recipe: `recipes/centauri-tacit-v3-2e-wcr-1990.json`. This is a source-backed draft, not final artwork. Keep all registered asset audits and typography gates.
