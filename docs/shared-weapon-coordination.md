# Stage 2 — shared weapon coordination

Scope: existing fleet mechanics, not new League technology or faction registration. Primary authority: original Second Edition Rules Compendium, one-based PDF pages.

| Subject | Rule source | Current code / verification |
| --- | --- | --- |
| Fire order and simultaneous fire | pp.9–10, 35–36 | Ballistic, ship, fighter-v-fighter, fighter-v-ship; guided-combat snapshots preserve mutual return fire; fighter exchange snapshots preserve same-tier attacks. Existing guided-combat, fighter-combat and ballistic-integration regressions retained. |
| Linked weapons | pp.47, 54, 56–57 | One hit location per linked group, each volley pays armour independently. Destroyed ship system passes later linked volley to structure; destroyed fighter absorbs wasted later linked volleys. Existing fighter-ship-combat and centauri-combat-data implement these distinctions. Added direct linked fighter damage regression. |
| Independently fired twin/quad weapons | pp.71–72 | Individual physical gun identity in fire-orders and weapon resolution. Twin barrels can target separately or split offensive/defensive roles. Guided-combat and fire-orders tests retained. |
| Alternate weapon modes | pp.77–78 | Laser/pulse uses one mode per mount, readiness is based on next mode; heavy sustained cooldown remains mandatory. weapon-mode-profile, weapon-readiness and advanced-fire-resolution retain installed identity and existing arming history. Added mode projection regression. |
| Combined Vorlon fire | pp.89–90 | Existing planVorlonFire enforces prong exclusivity, geometry, energy and critical selection; discharge boosts and four-shot ceiling. Light Discharge Gun separate/combined shot slots in fighter-weapons and assault-specific options. No new statistics. Existing vorlon-modern-weapons tests selected. |
| Defensive timing and degradation | pp.49, 55, 57 | Ship guns degrade by successive positions; fighter flight interception has one-point reduction except a single fighter; ballistic and defensive fighter groups do not degrade. Existing policy retained, including deterministic gun-ID order where mixed ratings lack an explicit source ordering rule. |
| Earlier-tier damage | p.49 defensive-fire timing example | Corrected stale ship snapshot reuse in both later fighter tiers. Rebuild current source, target and flight strength; cancel lost guns/prongs and unusable mounts without retargeting; remove destroyed/dropout fighter defensive groups after ballistic damage and before later fighter tiers. Preserve same-tier simultaneous snapshot and committed orders. |

## Verification and limits

New focused test file: tests/shared-weapon-coordination.test.mjs. Routed through central domain and specialist planners; no new workflow. Local repository checkout unavailable (DNS); integrated execution and browser verification pending consolidated merge gate. Existing tests listed are source-inspected, not claimed executed here.

Mixed-rating degradation order is not explicitly specified in the reviewed source; current deterministic gun identity ordering has been preserved rather than inventing a player-selected or strongest-first rule. Generic unlinked multi-gun fighter attacks are not fully implemented: the ordinary fighter paths group by weapon and require linked groups for multiple volleys. Existing reviewed linked and separately selectable shot-slot weapons are not replaced; future unlinked multi-gun catalogue admission requires independent hit rolls, per-gun defence and independent allocation. The Gaim Particle Concentrator's special cross-ship combined shot (PDF p71) is out of scope for this existing-faction programme. Advanced modern reservations are still committed before attack dice, preserving existing power-history timing. Stage 1 PR #340 is independent and must be reconciled if its overlapping documentation or planner changes land first.

This is a bounded shared-coordination audit and corrective patch, not comprehensive acceptance of every registered hull or weapon mode; faction-specific audit follows in Stage 3.
