// Explicitly approved simulator adjudication, 15 December 2026.
// NOT printed on the original SCS and not an official Agents of Gaming erratum.
export const MASS_DRIVER_ADJUDICATION=Object.freeze({
 id:'mass-driver-adjudication-2026-12-15',
 approval:'Project owner approved forward 120-degree Tavor arcs, armour 2 and 18 boxes per retrofit module, Primus underside mounts 6/8, adapted retrofit hit charts.',
 sourceReference:'Rules Compendium PDF p91; Tavor v3 2E/WCR p1',
 moduleArmour:2,moduleBoxes:18,primusUndersideMountNumbers:Object.freeze([6,8]),
 arc:Object.freeze({start:300,end:60,coverageDegrees:120,orientation:'forward',verified:true,source:'Simulator adjudication approved 2026-12-15; not a printed arc wedge'})
});
export function approvedMassDriverArc(){return {...MASS_DRIVER_ADJUDICATION.arc};}
