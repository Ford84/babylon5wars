# Legacy SCS template audit — 5 December 2026

The original shared/scs.mjs validator and scs_templates table describe version 1 Centauri-only database definitions. The current automated battle path creates ships from getBuiltinShip/hullProfile and stored libraryId/dataRevision. The template read path remains only in legacy detail views. New fleet records do not use template_id.

A read-only production D1 aggregate query on 5 December returned 0 scs_templates rows and 0 ships with a non-null template_id. No production data was altered. New POST /api/scs/templates requests now return 410 with guidance to use the v2 bundle importer. Authenticated GET/list routes and the table, original migration and pure validator are retained for backward compatibility. The SQLite API regression proves existing template data remains readable and no new row is created. Do not drop the table or remove old saved-state reading without a separate migration review.
