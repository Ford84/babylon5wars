// Non-deployable conversion worksheet. RPG values are not B5 Wars statistics.
export const pestilence = {
  id: 'pestilence-strike-carrier',
  name: 'Pestilence',
  parentHullId: 'raider-strike-carrier-v3-2e-sf',
  status: 'conversion-draft',
  source: {
    publication: "The Lurker's Guide to Freedom Station",
    printedPages: [66, 67],
    pdfPages: [67, 68],
    section: 'Four Horsemen Raiding Fleet',
    entry: 'Pestilence (modified Strike Carrier)'
  },
  rpg: {
    size: 'Huge',
    defence: 10, handling: 4, sensors: 6, armour: 24, stealth: 12,
    stress: 8, targetingComputer: 4,
    features: ['External Docking Ring', 'Fusion Engine', 'Jump Point', 'Targeting Computer'],
    structuralSpaces: { total: 86, cargo: 14, control: 6, crew: 7, engine: 19, hangar: 20, weapons: 20 },
    crew: { officers: 2, pilots: 12, sensorOperators: 10, crewmen: 30, passengersOrPrisoners: 10 },
    craft: { lightShuttles: 10, deltaV2: 12, starfox: 12 }
  },
  // Arc names are RPG arcs. Exact B5 Wars angles and physical locations are unverified.
  armament: {
    forward: { mediumBlast: 1, mediumPulse: 2, lightBlast: 1, particle: 2, interceptor: 1 },
    port: { lightBlast: 1, particle: 2 },
    starboard: { lightBlast: 1, particle: 2 },
    aft: { lightBlast: 2, particle: 3, interceptor: 1 }
  },
  proposedCards: {
    mediumBlast: 'medium-blast-cannon',
    mediumPulse: 'medium-pulse-cannon',
    lightBlast: 'light-blast-cannon',
    particle: 'standard-particle-beam',
    interceptor: 'interceptor-mk-i'
  },
  unresolved: [
    'Light Blast Cannon requires an executable card and ammunition rules.',
    'Confirm B5 Wars interpretation of RPG Mk I Interceptor and particle beam.',
    'Determine physical mount positions, damage boxes, armour and hit-chart changes.',
    'Determine B5 Wars movement, armour, sensors, power, hangar and combat points from a reviewed conversion.',
    'Starfox fighter and ten-shuttle internal capacity require reviewed B5 Wars representation.',
    'RPG lists 19 weapon mounts against 20 weapon spaces; one space is unaccounted for.'
  ],
  selectable: false
};

export function armamentTotals(armament = pestilence.armament) {
  const totals = {};
  for (const arc of Object.values(armament)) {
    for (const [type, count] of Object.entries(arc)) totals[type] = (totals[type] ?? 0) + count;
  }
  return totals;
}
