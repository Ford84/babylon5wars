// Permanent source identity; activation remains subject to the import review gate.
import mapping from './tfs-blockade-runner-mapping.mjs';
export default {
 schemaVersion:2,importContractVersion:2,id:'tfs-blockade-runner-v1-2e-rpp',name:'Blockade Runner',faction:'Tirrith Free State',class:'heavy_combat',dataRevision:1,
 source:{publication:'Agents of Gaming — Raiders and Privateers',page:87,sha256:'5f03cc4e848d25d5b46acb89ebcf3c79194ec930315857b50b402e6536e44635',revision:'2E/RPP',classification:'official-aog',printedClass:'Heavy Combat Vessel',reviewNotes:['Printed page 87 (PDF page 88); full publication SHA-256 recorded; visual review identifies remaining artwork corrections.']},
 serviceYear:2249,combatPoints:320,rammingFactor:110,jumpDelay:null,initiativeBonus:6,extraPower:0,sensorStrength:8,
 engineEfficiency:{power:2,thrust:1},accelerationCost:2,pivotCost:[2,2],rollCost:[2,2],
 turnCost:Array.from({length:12},(_,i)=>Math.ceil((i+1)/2)),turnDelay:Array.from({length:12},(_,i)=>Math.ceil((i+1)/3)),
 turnCostRatio:{numerator:1,denominator:2},turnDelayRatio:{numerator:1,denominator:3},
 defence:{forward:13,aft:13,port:12,starboard:12},shuttles:1,hangarRate:1,hangar:{fighters:0,shuttles:1,shuttleThrust:4,shuttleArmour:0,shuttleDefence:[8,9],shuttleDamageBoxes:9},fighterComplement:[],
 weapons:[{id:'standard-particle-beam',mounts:4}],weaponMounts:mapping.weaponMounts.map(({svgTrack,svgCells,arc:{sourceDiagram,...arc},...m})=>({...m,arc})),
 scs:{...mapping.scs,systems:mapping.scs.systems.map(({svgTrack,...s})=>({...s,verified:true,...(s.kind==='cargo'?{transferRate:1}: {})}))},hitCharts:mapping.hitCharts,hitLocationOverrides:mapping.hitLocationOverrides,hitRouting:mapping.hitRouting,compulsoryDefensiveEW:mapping.compulsoryDefensiveEW,
 scsImage:'/images/tfs-blockade-runner-v1-schematic.svg',
 smallCraftDamageTracks:{ordinaryShuttles:[Array.from({length:9},(_,i)=>({id:'shuttle_1:'+(i+1),rect:[690+12*i,387,702+12*i,399].map((v,j)=>Math.round(v*(j%2?792/1400:612/1087)*1000)/1000)}))]},
 damageDiagram:{status:'reconstructed-pending-production-review',totalBoxes:277,smallCraftBoxes:9,verifiedIndividualBoxes:true,verifiedArmour:true},
 sourceMechanics:[{id:'compulsory-defensive-ew',kind:'mechanic',description:'Compulsory defensive EW; critical reduction subject to final source review',sourceReference:'Raiders and Privateers pp27–28,87'},{id:'side-only-hit-routing',kind:'mechanic',description:'No forward or aft hit charts',sourceReference:'Raiders and Privateers p87'}],
 selectable:false,automaticCombatReady:false,completeForAutomaticCombat:false,modelDeferred:true,
 verification:{valid:false,issues:['Production SCS visual corrections, independent arc and EW review pending'],warnings:[],systemCount:17,damageBoxCount:277,mountCount:4,sourceReviewed:false,readyForCombat:false}
};
