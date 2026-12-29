# Heavy Gunboat work in progress

This branch is not merge-ready. The Heavy Blast Cannon and size-specific ammunition rules have preliminary implementation. The current changes have not passed browser, AI integration, save/restore or full gunboat battle validation. The gunboat remains unregistered and disabled; this branch contains no reviewed source receipt or artwork activation.

Original source SCS SHA-256: 2d1d8a197c02ea6f4c2b9bccbbcb0a75d09b7c5809a9f6ea064185b651abe559. Continue from the user’s Heavy_Gunboat_Stage_2_Source_Review.md and Heavy_Gunboat_Stage_3_Weapon_Reconciliation.md and the saved import bundle. Resolve hit chart 18 overlap, the 2210/2235 interceptor conflict, all schema and system/arc/movement mappings, small craft, historical typography and live artwork. Run the actual importer only after independent review; keep activation and import in the same eventual PR.

Local validation on this worktree: node --test tests/blast-cannons.test.mjs tests/freedom-refit-weapon-rules.test.mjs tests/weapon-catalog.test.mjs tests/fire-orders.test.mjs tests/weapon-resolution.test.mjs passed 28 tests. npm ci --offline failed because a package was not cached; no browser or build validation was performed. These results do not certify the gunboat or a GitHub commit.

The user’s `SOTF2 Errata-2.pdf` correction list also identifies that 18 appears twice on the Heavy Gunboat’s forward and aft hit charts; it supplies no replacement interval. It additionally questions the printed +12 initiative against other Belt Alliance heavy combat vessels. The list’s authority is not established here. Retain the SCS +12 pending stronger evidence and do not represent the overlap as resolved.
