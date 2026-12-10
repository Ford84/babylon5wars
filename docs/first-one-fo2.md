# FO2 — advanced armour completion (implementation and acceptance record)

Original sources: Second Edition Rules Compendium PDF p232, Advanced Armor; Kitchen Sink §§10.18.1, 10.18.1.1, 10.18.4; §9.7.6 for physical/magnetic grappling claws. Source read directly; original numbered list not recovered. FO2 based on FO1 commit f7a8a537cfe88c2239774bed31cd478d53bdc899. No reviewed SCS or ship record modified.

## FO2.1
- Existing core matrix retained: full plasma, permanent armour minus 2 for matter (zero floor), ceiling half for otherwise armour-ignoring EM, +2 ballistic once, no younger/hybrid erosion, ordinary rules for First One weapons.
- Fix piercing-missile category and propagate actual weapon origin from server-owned salvo/card to ballistic ship/craft resolution. Beam adapter resolves weapon origin from source card if missing (e.g. Pulse). Deferred molecular effects now respect explicit origin; historical noncanonical advanced-race aliases retained.
- Environmental armour bypass remains a distinct terrain mechanism; not a weapon-origin exemption.
- Existing ordinary shuttle profiles lack a reviewed advanced armour declaration; do not inherit carrier technology.

## FO2.2
- Burst Beam and EP Gun secondary effects consult the actual card. EP choice, replay and end-turn application preserve First One origin. Shock Cannon younger/hybrid damage retains explicit origin in recursive standard damage; suppress only its secondary conversion. Existing super-heavy automatic-dropout immunity retained. HARM stays ballistic; no unsupported electromagnetic classification.
- Deferred molecular armour reduction respects explicit origin. Ordinary adaptive armour is separate and erosion targets permanent armour only.

## FO2.3
- Breaching-pod options already checked advanced armour; commit now repeats the restriction. Existing grappling claw checks retained (physical/magnetic equipment is treated as a docking attachment); no change to crash landing, tractors or gravitic shifters. Independent hangar grapple is salvage equipment, not automatically equivalent to an offensive docking clamp.

## FO2.4
- Optional hardened flag at shared ship/fighter damage boundary; full plasma, doubled Flash permanent and assigned adaptive protection, minimum half permanent armour for normally bypassed armour and repeat raking subvolleys. Interpretation: minimum rather than reducing better ordinary protection; Flash takes precedence over plasma/half protection; ordinary adaptive allocation stays separate. No new hull activation or default race grant. Existing source-reviewed advanced-armour capability must also be declared for optional hulls; special hardened/First One Shock Cannon conversion and all combinations on actual hardened source hulls still require individual acceptance before enabling.
- Existing adaptive preassignment and lifetime allocations retained. No source-backed hull with hardened armour activated by this work.

## Acceptance
New focused matrix, actual Destroyer damage/beam/piercing tests and existing related regressions are required via the Consolidated merge gate. Local full checkout unavailable (DNS); CI results must be observed. The optional hardened-specialist combination and unsupported reviewed shuttle/attachment variants are not claimed complete. Shadow development should use the shared policies rather than copying them; no new Shadow hulls or racial abilities introduced.
