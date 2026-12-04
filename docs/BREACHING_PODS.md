# Breaching pods — verified equipment and lifecycle

Sources: supplied official Second Edition Rules Compendium (2000), PDF pp. 31, 122–125; Kitchen Sink §§9.7.1–9.7.5; official Centauri Decurion Assault Cruiser SCS, Version 2: 2E/SF (2000), Ships of the Fleet, p. 1.

## Equipment registry
`shared/breaching-pod-catalog.mjs` owns race-specific profiles, indexed by explicit faction aliases and stable craft IDs. The Decurion sheet prints the generic Centauri Breaching Pod: 40 CP, thrust 9, armour 2, defence 9/8 (forward/aft and port/starboard), offence 0, initiative +9, no weapons. Each of its two tracks contains 16 boxes (one above five rows of three). Standard shuttle turn cost and delay are each 1/3 speed (Compendium PDF p. 31). Source SHA-256: ccb96841df9ea585abb4b17b8656792f772efd5579e8a34c46f581e71ed58a25. The standalone Scion name/card is not independently verified; use the generic name printed on the source.

Only verified profiles are offered for purchase; unsupported factions fail closed. Adding a future race requires its own reviewed statistics, aliases and any hull-specific bay rules. The White Star's Combat Flyer bays are not silently converted. Existing serialized `centauri-breaching-pod-test` craft remain valid with their original 10-box track, thrust 6 and armour 3; no active battle damage, stats or Marine states are rewritten. New purchases use `centauri-breaching-pod` and a snapshot of the verified profile.

## Purchasing and hangars
Additional Marines cost 10 CP each, limit ceil(current catalogue ship CP/100); refit prices remain provisional. Two contingents per pod, one loaded and one reserve. Normal shuttle replacements +10 CP; fighter/assault replacements no surcharge. The explicit assault designation doubles the class limit, not inherent Marine counts; slot availability and fixed Sentri complements still constrain purchases. Reload one full turn aboard original carrier and launch following turn (conservative sequencing).

The City-font simulator SCS supplement shows individual 6.75-point damage boxes, red crosses, replacement slots and the actual saved profile. Original carrier tracks are preserved and applicable replacement slots marked grey with P. This is not an official standalone Scion SCS; existing shuttle model remains a visual substitute.

## Battle and collateral
Attachment, next-turn delivery, withdrawal, reload and Marine missions use shared rules (see MARINE_MISSIONS.md). Host cannot fire directly at its own attached pod. Conventional standard/raking fire, ballistic salvos, supported fighter/flyer fire and pulse stacks use independent automatic hits on the friendly host, even if the pod is missed. Ballistic salvos can be aborted in Weapon Orders. No extra gun expenditure; normal location/armour and damage choices remain. Host hits use the occupied section (simulator interpretation where rules do not specify an incoming chart). Ballistic overlapping shields use strongest available coverage, and each torpedo generates independent damage. Mixed pulse stacks create one automatic host event per distinct host with base pulse-count and no attack margin (documented interpretation). Piercing and Sustained remain gated against pods.

## Verification
`breaching-pod-catalog.test.mjs`, `boarding-eligibility.test.mjs`, `breaching-pod-lifecycle.test.mjs`, `boarding-scs.test.mjs`, `pod-collateral.test.mjs` and `scripts/breaching-pod-browser-smoke.mjs` cover the equipment, legacy saves, limits, battle paths and damage tracks. The browser smoke test checks 32 boxes for two verified pods. Full browser boarding battle acceptance remains stage 5; no unverified race profile is enabled.

Stage 5 candidate: `scripts/churio-boarding-browser-acceptance.mjs` drives the real local Worker with two authenticated browser clients, full House Churio preset and verified pods. The boarding path uses rendered controls and contextual manual dice; routine orders use the real authenticated API. Selected outcomes are reproducible using a local-only entropy queue. Browser CI is required before marking acceptance complete. Dedicated pod 3D artwork is a separate asset integration; this test uses the 2D board.
