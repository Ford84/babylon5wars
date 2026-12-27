// Explicitly reviewed source-rule IDs. Add an entry only with a reusable engine
// implementation and passing rule tests; a source JSON cannot self-certify.
// Weapon and equipment availability is checked against their own registries.
export const SHIP_MECHANIC_REGISTRY=Object.freeze({
 'compulsory-defensive-ew':{implementation:'shared/compulsory-defensive-ew.mjs; shared/battle-command-ew.mjs; shared/battle-ai-combat.mjs',tests:'tests/compulsory-defensive-ew.test.mjs; tests/tfs-blockade-runner-battle.test.mjs',sourceReference:'Raiders and Privateers pp28,87; four DEW reduced by sensor critical losses.'},
 'side-only-hit-routing':{implementation:'shared/hull-hit-routing.mjs; shared/vorchan-damage.mjs; shared/beam-damage.mjs',tests:'tests/tfs-hull-hit-routing.test.mjs; tests/tfs-blockade-runner-integrated.test.mjs',sourceReference:'Raiders and Privateers p87; no forward/aft hits; end-on routing implementation convention.'},
 'planet-cracker-beam':{implementation:'shared/planet-cracker-beam.mjs; shared/planet-cracker-battle.mjs',tests:'tests/planet-killer-source-evidence.test.mjs',sourceReference:'2E Rules Compendium printed p89/PDF p90; scenario-only beam, separate firing path.'},
 'planet-killer-megabox-damage':{implementation:'shared/planet-killer-source-layout.mjs; shared/starbase-rules.mjs; shared/scs-markers.mjs; shared/self-repair.mjs',tests:'tests/planet-killer-source-evidence.test.mjs',sourceReference:'Vorlon Planet-Killer Version 2: 2E/SF, five structure tracks of 12 ten-point cells each.'},
  'lakrit-assault-shuttle':{implementation:'shared/combat-flyers.mjs; shared/flyer-shuttle.mjs; shared/hangar-bays.mjs; shared/carrier-bay-operations.mjs; shared/carrier-operations.mjs; shared/boarding-battle.mjs; shared/flyer-fire.mjs',tests:'tests/lakrit-assault-shuttle.test.mjs; tests/lakrit-carrier-integration.test.mjs',sourceReference:'Astur and Falenna Version 2: 2E/WCR p1; 2E Rules Compendium PDF pp.120–121,135; Kitchen Sink §8.4.8. Carrier bay, launch/recovery, Marine-loading and firing paths use the individual Lakrit profile. Candidate SCS transcription and acceptance remain separately review-gated.'},
  'enormous-ship-hull':{implementation:'shared/mobile-enormous-hull.mjs; shared/weapon-targeting.mjs; shared/enormous-collision.mjs; shared/enormous-ew.mjs; shared/vorchan-damage.mjs; shared/ballistic-ship-impact.mjs; shared/battle-initialisation.mjs',tests:'tests/mobile-enormous-garut.test.mjs; tests/garut-import-capability.test.mjs',sourceReference:'Garut Survey Ship Version 3: 2E/S8 p1; 2E Rules Compendium PDF pp.43,104,115,145–146. Runtime import is limited to source-fingerprinted 1966 and 2006 Garut profiles and the reviewed Planet-Killer; other enormous hulls need their own review.'},
  'garut-structure-light-particle-hit':{implementation:'shared/mobile-enormous-hull.mjs; shared/source-hit-location.mjs; shared/vorchan-damage.mjs; shared/ballistic-ship-impact.mjs',tests:'tests/mobile-enormous-garut.test.mjs; tests/garut-import-capability.test.mjs',sourceReference:'Garut Survey Ship Version 3: 2E/S8 p1 and 2006 refit p1; Compendium PDF pp.43,104,115. Primary chart roll 9 resolves to primary structure on the 1966 hull and the installed light particle beam on the 2006 refit.'},
  'first-one-advanced-armour':{implementation:'shared/vorlon-power.mjs; shared/vorchan-damage.mjs; shared/flash-damage.mjs; shared/fighter-ship-combat.mjs; shared/deferred-structure-armour.mjs; shared/burst-beam-resolution.mjs; shared/grappling-claw-battle.mjs',tests:'tests/vorlon-destroyer-source-combat.test.mjs; tests/vorlon-armour-stage2d.test.mjs; tests/vorlon-activation-blockers.test.mjs',sourceReference:'Compendium PDF pp232–233. Reviewed Battle Destroyer ship damage paths, including incoming fighter, ballistic and direct fire. Other First Ones craft and new weapons require separate review.'},

  'vorlon-capacitor-power':{implementation:'shared/vorlon-power.mjs; shared/battle-command-power.mjs; shared/battle-movement-phase.mjs; shared/vorlon-combat-bridge.mjs; shared/battle-phase-automatic.mjs; shared/jump-operations.mjs',tests:'tests/vorlon-destroyer-source-combat.test.mjs; tests/vorlon-power-stage2.test.mjs; tests/vorlon-combat-bridge.integration.test.mjs',sourceReference:'Compendium PDF pp234–235; Battle Destroyer Version 2: 2E/SF. Actual complete guided turn verified on b14746a. Explicit standard fleet starting charge convention.'},
  'vorlon-modern-armament':{implementation:'shared/vorlon-power.mjs; shared/vorlon-modern-weapons.mjs; shared/vorlon-combat-bridge.mjs; scripts/ship-capability-report.mjs; src/WeaponActions.jsx',tests:'tests/vorlon-stage1-capabilities.test.mjs',sourceReference:'2E Compendium PDF pp89–90, 232–235; Vorlon Battle Destroyer, Light Cruiser, Destroyer Escort, Transport and Scout Version 2: 2E/SF weapon cards. Single capacitor network and ordinary shuttles only; new weapon types, fighters and bases remain unsupported.'},
  'vorlon-archaic-armament':{implementation:'shared/vorlon-modern-weapons.mjs; shared/vorlon-power.mjs; shared/battle-ai-vorlon.mjs; src/WeaponActions.jsx',tests:'tests/vorlon-stage4-weapons.test.mjs',sourceReference:'Wars of the Ancients original cards; Kitchen Sink 8.6.5.1, 8.6.6.2–3. Heavy Destroyer and Strike Cruiser printed weapon profiles; exact hull source and loadout gate required. Strike Cruiser registration still requires original-SCS importer.'},
 'vorlon-ship-petals':{implementation:'shared/vorlon-ship-petals.mjs; shared/vorlon-power.mjs; shared/battle-self-repair.mjs',tests:'tests/vorlon-stage4-specialists-staged.test.mjs; tests/vorlon-specialist-guided.test.mjs',sourceReference:'Wars of the Ancients printed p56; Strike Cruiser Version 1: 2E/WA p1. Guided adjustment and browser verification at 8db35b6.'},
 'vorlon-fighter-carrier':{implementation:'shared/vorlon-power.mjs; shared/carrier-operations.mjs; shared/fighter-hangar.mjs; src/OperationsActions.jsx',tests:'tests/vorlon-stage3-carriers.test.mjs',sourceReference:'Original Stage 3 SCS p1; Compendium PDF p234. Single printed bay; Heavy Fighter complement, standard launch and recovery; two consecutive hangar steps under limited autonomy.'},
  'vorlon-light-cruiser-lightning-profile':{implementation:'shared/vorlon-modern-weapons.mjs; shared/vorlon-combat-bridge.mjs; shared/vorlon-power.mjs',tests:'tests/vorlon-modern-weapons.test.mjs; tests/vorlon-light-cruiser-profile.test.mjs',sourceReference:'Vorlon Light Cruiser SCS, Version 2: 2E/SF p1; four Lightning Cannon strengths with 1/4/12/24 capacitor costs. Uses the shared power ledger and non-interceptable profile.'},
  'vorlon-lightning-attachment':{implementation:'shared/vorchan-damage.mjs; shared/vorlon-power.mjs',tests:'tests/vorlon-destroyer-source-combat.test.mjs',sourceReference:'Compendium PDF pp89–90; original Battle Destroyer SCS. HCV physical forward and side attachment; no invented side block. Forward loss survival verified; general non-base called shots remain outside current simulator scope.'},
  'vorlon-limited-autonomy':{implementation:'shared/vorlon-power.mjs; shared/ship-condition.mjs; shared/advanced-ship-state.mjs; shared/vorlon-autonomous-shuttles.mjs; shared/carrier-operations.mjs; shared/jump-operations.mjs',tests:'tests/vorlon-destroyer-source-combat.test.mjs; tests/vorlon-activation-blockers.test.mjs',sourceReference:'Compendium PDF pp234–235; Battle Destroyer ordinary shuttle operations only. Two consecutive hangar steps implementation convention; other Vorlon carriers require separate review.'},

  "stationary-platform": {
    "implementation": "shared/orbital-satellite.mjs; shared/battle-phase-commands.mjs; shared/ship-condition.mjs; shared/battle-tractors.mjs; shared/battle-initialisation.mjs",
    "tests": "tests/orbital-satellite.test.mjs; tests/hull-battle-acceptance.test.mjs",
    "sourceReference": "Compendium printed p170 (PDF p127); Kitchen Sink 9.8. Tactical open-space and planetary control; scenario-specific automatic fire policy deferred."
  },
  'worthus-shared-sections':{implementation:'shared/worthus-layout.mjs; shared/starbase-rules.mjs; shared/vorchan-damage.mjs; shared/weapon-targeting.mjs; shared/flash-damage.mjs; shared/advanced-ship-state.mjs; src/ShipSystems.jsx',tests:'tests/worthus-layout.test.mjs',sourceReference:'Original Worthus WCR V2 p1 angled-section note; Compendium PDF pp115–117 and Kitchen Sink §9.4.7. Shared reactor allocation is a documented symmetric zero-surplus implementation convention, not a printed rating.'},
  "base-megabox-damage": {
    "implementation": "shared/starbase-rules.mjs; shared/vorchan-damage.mjs; shared/scs-markers.mjs",
    "tests": "tests/starbase-rules.test.mjs",
    "sourceReference": "2E Rules Compendium PDF p116; original Ja'Dul and Ja'Stat 2E/SF p1. Exact weighted boxes."
  },
  "base-section-arcs": {
    "implementation": "shared/starbase-rules.mjs; shared/weapon-targeting.mjs; shared/guided-combat.mjs; shared/vorchan-tier-adjudicator.mjs; shared/ballistic-ship-impact.mjs; shared/fighter-ship-tier.mjs; shared/flash-damage.mjs",
    "tests": "tests/starbase-rules.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp48,115–117. Physical section choice, piercing, direct and pulse called shots, cross-tier allocation."
  },
  "base-reactor-network": {
    "implementation": "shared/starbase-rules.mjs; shared/advanced-ship-state.mjs; shared/ship-condition.mjs; shared/vorchan-damage.mjs",
    "tests": "tests/starbase-rules.test.mjs",
    "sourceReference": "2E Rules Compendium PDF p117. Zero-surplus section power network, reactor criticals and local destruction, separate sensors."
  },
  "base-stability-rotation": {
    "implementation": "shared/starbase-rules.mjs; shared/battle-initialisation.mjs; shared/battle-initiative.mjs; shared/enormous-collision.mjs; shared/enormous-ew.mjs; shared/weapon-targeting.mjs",
    "tests": "tests/starbase-rules.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp115–117,145–146. Fixed or declared rotation; stable platform; enormous LOS, collisions and proximity."
  },
  "osat-pivot": {
    "implementation": "shared/orbital-satellite.mjs; shared/battle-phase-commands.mjs; shared/ship-condition.mjs; shared/battle-tractors.mjs; shared/battle-initialisation.mjs",
    "tests": "tests/orbital-satellite.test.mjs; tests/hull-battle-acceptance.test.mjs",
    "sourceReference": "Compendium printed p170 (PDF p127); Kitchen Sink 9.8. Tactical open-space and planetary control; scenario-specific automatic fire policy deferred."
  },
  "osat-control": {
    "implementation": "shared/orbital-satellite.mjs; shared/battle-phase-commands.mjs; shared/ship-condition.mjs; shared/battle-tractors.mjs; shared/battle-initialisation.mjs",
    "tests": "tests/orbital-satellite.test.mjs; tests/hull-battle-acceptance.test.mjs",
    "sourceReference": "Compendium printed p170 (PDF p127); Kitchen Sink 9.8. Tactical open-space and planetary control; scenario-specific automatic fire policy deferred."
  },
  "cargo-shuttle-independent-bay": {
  "implementation": "shared/hangar-bays.mjs; shared/carrier-bay-operations.mjs; shared/carrier-operations.mjs; shared/cargo-rules.mjs; shared/battle-cargo.mjs",
  "tests": "tests/narn-tlaca-integration.test.mjs; tests/hangar-bays.test.mjs; tests/cargo-rules.test.mjs",
  "sourceReference": "Raiders II T’Laca 2E/RP2 p.1; 2E Compendium PDF pp.121,135–136. Dedicated cargo slots only; two-box guest cargo recovery in independent ordinary bays remains unsupported."
},
  "class-s-missile-magazines": {
  "implementation": "shared/ballistic-profiles.mjs; shared/ballistic-battle.mjs; shared/ballistic-ship-impact.mjs; shared/missile-magazine.mjs; shared/guided-criticals.mjs; shared/missile-magazine-tracks.mjs",
  "tests": "tests/narn-missile-rack.test.mjs; tests/class-s-missile-rack.test.mjs; tests/narn-dagkur-integration.test.mjs",
  "sourceReference": "2E Compendium PDF pp.102–104; Dag’Kur Version 1: 2E/S9 p.1. Basic missiles only."
},
  "lcv-control": {
    "implementation": "shared/lcv-rules.mjs; shared/ship-condition.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.112–113; Kitchen Sink 9.1.4. Combined Control, sensor damage and one C&C critical on destruction."
  },
  "lcv-drive": {
    "implementation": "shared/lcv-rules.mjs; shared/manoeuvre-thrusters.mjs; shared/vorchan-stage-server.mjs; shared/ship-condition.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.112–113; Kitchen Sink 9.1.4. Combined Drive, all directions, no overthrust."
  },
  "lcv-ew": {
    "implementation": "shared/lcv-rules.mjs; shared/battle-command-ew.mjs; shared/battle-passive.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF p.112; Kitchen Sink 9.1.4. All but two EW points used offensively."
  },
  "lcv-damage": {
    "implementation": "shared/vorchan-damage.mjs; shared/lcv-hit-geometry.mjs; shared/reactor-survival.mjs; shared/breaching-pod-rules.mjs",
    "tests": "tests/minbari-batch1-remaining.test.mjs; tests/narn-lcv-integration.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.112–113; Kitchen Sink 9.1.4. Single chart, weapon facing priority, reactor shutdown; called shots not yet offered globally."
  },
  'multiple-sensor-arrays':{implementation:'shared/sensor-arrays.mjs; shared/ship-condition.mjs; shared/advanced-ship-state.mjs; shared/battle-command-ew.mjs; src/PowerActions.jsx',tests:'tests/multiple-sensors.test.mjs; scripts/verify-earth-stage4-hulls.mjs',sourceReference:'2E Rules Compendium PDF p15 Multiple Sensors; Oracle Gamma p1.'},
  'class-s-missile-magazine':{implementation:'shared/ballistic-battle.mjs; shared/missile-magazine.mjs; shared/guided-criticals.mjs; shared/missile-magazine-tracks.mjs; src/ShipSystems.jsx',tests:'tests/narn-missile-rack.test.mjs; tests/earth-stage3-mechanics.test.mjs; tests/earth-stage3-hulls.test.mjs',sourceReference:'2E Compendium PDF p104; Hermes Beta and Olympus Delta SCS p1 magazine tracks.'},
  'ship-missile-magazines':{implementation:'shared/ship-missile-technology.mjs; shared/ballistic-profiles.mjs; shared/ballistic-battle.mjs; shared/missile-magazine-tracks.mjs; shared/ship-condition.mjs',tests:'tests/ship-missile-technology.test.mjs; tests/earth-importer-integration.test.mjs',sourceReference:'Existing EA Stage 4C implementation; 2E Compendium PDF pp104–107; only executable racks and reviewed printed tracks. Class-LH uses the ordinary natural-20 magazine critical rule; Apollo and Warlock printed cards.'},
  'external-missile-magazines':{implementation:'shared/missile-magazine-tracks.mjs; shared/ballistic-battle.mjs; src/ShipSystems.jsx',tests:'tests/earth-stage12-platforms.test.mjs',sourceReference:'Orion Delta 2E/SF p.1 and Upgraded Orion Epsilon 2E/V4 p.1: each Class-B rack holds 60 missiles; record on a separate sheet.'},
  'port-natural-twenty-command':{implementation:'shared/source-hit-location.mjs; shared/vorchan-damage.mjs; shared/flash-damage.mjs',tests:'tests/earth-stage3-mechanics.test.mjs; tests/earth-stage3-hulls.test.mjs',sourceReference:'Olympus Delta v3 2E/SF p1 port natural 20 hits C&C.'},
  "all-minbari-unit-initiative": {
    "implementation": "shared/fleet-initiative.mjs; shared/battle-command-dispatch.mjs",
    "tests": "tests/minbari-stage9-capital-engine.test.mjs; tests/fleet-initiative.test.mjs",
    "sourceReference": "Drala Fi v1 B5Wars.net/R-1 SCS p1, +1 initiative to all Minbari units in scenario."
  },
  "initial-sustained-charge": {
    "implementation": "shared/advanced-ship-state.mjs",
    "tests": "tests/minbari-stage9-capital-engine.test.mjs; tests/advanced-ship-state.test.mjs",
    "sourceReference": "Neshati v1 B5Wars.net/R-1 SCS p1, initially charged Improved Neutron Lasers."
  },
  'chameleon-sensor-suite':{implementation:'shared/chameleon-sensors.mjs; shared/battle-chameleon.mjs; shared/chameleon-interactive-research.mjs; worker/chameleon-admission.mjs',tests:'tests/dargan-css-integration.test.mjs; tests/dargan-release.test.mjs; scripts/css-final-browser.mjs',sourceReference:'Original Dargan Strike Cruiser 2E/SF p1; Kitchen Sink §§10.6–10.6.2 pp195–196; reviewed private multiplayer scope only.'},
  "printed-absent-system-fallback": {
    "implementation": "shared/vorchan-damage.mjs; shared/flash-damage.mjs",
    "tests": "tests/minbari-stage9-capital-engine.test.mjs",
    "sourceReference": "2E Rules Compendium PDF pp.39,46; original printed hit token preserved; no inferred replacement weapon."
  }
});
export function reviewedShipMechanic(id){const m=SHIP_MECHANIC_REGISTRY[id];return !!(m?.implementation&&m?.tests&&m?.sourceReference);}
