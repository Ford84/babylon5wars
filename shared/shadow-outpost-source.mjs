// Ships of the Fleet Version 2: 2E/SF, original PDF p1, 612 × 792 pt.
// Transcribed original vector cell rectangles and inspected the original sheet.
// This is a source-layout candidate, not a registered ship or a point valuation.
import {OUTPOST,isShadowOutpost,OUTPOST_ID,outpostScenarioValuation} from './shadow-outpost.mjs';
const round=n=>Math.round(n*1000)/1000;
const cell=(id,x,y,w=6.75,h=w,value=1)=>({id,rect:[x,y,x+w,y+h].map(round),...(value!==1?{value}:{})});
const grid=(id,x,y,rows,offsets=[],first=1)=>rows.flatMap((n,j)=>Array.from({length:n},(_,i)=>cell(id+':'+first++,x+(offsets[j]??0)+i*6.75,y+j*6.75)));
const block=(id,kind,armour,rows,damageBoxes,extra={})=>({id,kind,section:'primary',armour,boxes:damageBoxes.length,rows,verified:true,damageBoxes,...extra});
const rectangular=(id,kind,armour,x,y,cols,rows,extra={})=>block(id,kind,armour,Array(rows).fill(cols),grid(id,x,y,Array(rows).fill(cols)),extra);
const arc=(start,end)=>({start,end,coverageDegrees:180,verified:true,source:'Original p1 shaded half-circle sector, radial bearings measured relative to page up'});
const slicers=[
 ['slicer_1',299.25,280,3,5,270,90],
 ['slicer_2',164.25,451.675,5,3,180,0],
 ['slicer_3',426.447,449.425,5,3,0,180],
 ['slicer_4',299.25,579.25,3,5,90,270]
];
const hangars=[
 ['hangar_forward_port',189,401.5,240,60],
 ['hangar_forward_starboard',364.469,329.5,300,120],
 ['hangar_aft_port',233.969,577.138,120,300],
 ['hangar_aft_starboard',425.219,509.638,60,240]
];
const diffusers=[
 ['diffuser_port_forward','port',209.25,325,[[258.75,147.25,20],[227.25,190,15],[202.5,223.75,40],[177.75,282.25,30],[135,284.5,25],[87.75,286.75,20],[47.25,331.75,30]]],
 ['diffuser_starboard_forward','starboard',429.75,383.5,[[400.5,187.75,30],[463.5,235,20],[501.75,266.5,25],[536.625,286.75,30],[555.75,334,40],[560.5,374.5,15],[540,421.75,20]]],
 ['diffuser_port_aft','port',150.291,538.771,[[50.625,455.5,20],[29.25,498.25,15],[36,532,40],[54,574.75,30],[70.875,613,25],[119.25,633.25,20],[172.125,678.25,30]]],
 ['diffuser_starboard_aft','starboard',393.75,565.75,[[535.5,561.25,30],[478.125,619.75,20],[451.8,656.463,25],[433.8,696.963,30],[389.25,714.25,40],[344.25,718.75,15],[296.333,684.979,20]]]
];
export function buildOutpostSourceLayout(){
 const structure='primary_structure',small=grid(structure,261,374.5,Array(5).fill(14)),large=Array.from({length:7},(_,i)=>cell(structure+':'+(71+i),261+i*13.5,361,13.5,13.5,10));
 const systems=[block(structure,'structure',6,[7,14,14,14,14,14],[...large,...small])];
 for(const [id,x,y,c,r,start,end] of slicers)systems.push(rectangular(id,'weapon',5,x,y,c,r,{weaponCardId:'molecular-slicer-beam',powerRequired:12,arc:arc(start,end)}));
 for(const [id,x,y,start,end] of hangars)systems.push(block(id,'hangar',5,[4,2],grid(id,x,y,[4,2],[0,6.75]),{iconValue:6,arc:arc(start,end)}));
 const segments=[],devices=[];
 for(const [id,side,x,y,tendrils] of diffusers){
  systems.push(block(id,'energy-diffuser',6,[3,5,5,5,3],grid(id,x,y,[3,5,5,5,3],[6.75,0,0,0,6.75]),{dischargeRate:20}));
  const ts=tendrils.map(([a,b,capacity],i)=>({id:id+'_tendril_'+(i+1),capacity}));
  devices.push({systemId:id,side,dischargeRate:20,tendrils:ts});
  tendrils.forEach(([a,b,capacity],i)=>segments.push({...ts[i],systemId:id,side,recordRect:[a,b,a+33.75,b+13.5].map(round)}));
 }
 // Small source gaps in three rotated thruster grids and the two sensor grids
 // are retained rather than regularising the original positions.
 const split=(id,kind,armour,rows,parts,extra)=>block(id,kind,armour,rows,parts.flatMap(([x,y,r],i)=>grid(id,x,y,r,[],1+parts.slice(0,i).reduce((n,p)=>n+p[2].reduce((a,b)=>a+b,0),0))),extra);
 systems.push(split('bio_thruster_1','thruster',5,[4,4,4],[[362.25,242.239,[4]],[362.25,249.03,[4,4]]],{iconValue:5}));
 systems.push(split('bio_thruster_2','thruster',5,[3,3,3,3],[[86.098,392.349,[1,1,1,1]],[92.89,392.349,[2,2,2,2]]],{iconValue:5}));
 systems.push(split('bio_thruster_3','thruster',5,[3,3,3,3],[[504.86,510.14,[2,2,2,2]],[518.401,510.14,[1,1,1,1]]],{iconValue:5}));
 systems.push(split('bio_thruster_4','thruster',5,[4,4,4],[[245.5,664.75,[4,4]],[245.5,678.292,[4]]],{iconValue:5}));
 systems.push(rectangular('pilot','pilot',6,286.875,425.125,6,5));
 systems.push(rectangular('reactor','reactor',6,292.5,498.25,5,6));
 for(const [side,x] of [['port',231.75],['starboard',357.75]]){
  systems.push(rectangular('self_repair_'+side,'self-repair',6,x,442,4,4,{repairRate:8,scenarioRepairLimitPerIntactBox:10}));
  systems.push(split('sensors_'+side,'sensor',6,[4,4,4,4,4],[[x,504.334,[4,4,4,4]],[x+.042,531.334,[4]]],{iconValue:14,powerRequired:4}));
 }
 const weaponMounts=slicers.map(([id,x,y,c,r,start,end],i)=>({id,mountNumber:i+1,weaponId:'molecular-slicer-beam',section:'primary',armour:5,damageBoxes:15,arc:arc(start,end)}));
 const hitLocationOverrides={primary:{primary_structure:[structure],energy_diffuser:devices.map(d=>d.systemId),bio_thruster:systems.filter(s=>s.kind==='thruster').map(s=>s.id),self_repair:systems.filter(s=>s.kind==='self-repair').map(s=>s.id),slicer:weaponMounts.map(m=>m.id),hangar:hangars.map(h=>h[0]),sensors:systems.filter(s=>s.kind==='sensor').map(s=>s.id),reactor:['reactor'],pilot:['pilot']}};
 return {id:OUTPOST_ID,name:OUTPOST.name,faction:'Shadows',class:'enormous',schemaVersion:2,dataRevision:1,serviceLabel:'Ancient',serviceYear:null,combatPoints:null,scenarioOnly:true,source:{...OUTPOST.source,printedPointValue:'N/A'},initiativeBonus:2,rammingFactor:250,defence:{...OUTPOST.defence},sensorStrength:28,pivotCost:5,accelerationCost:0,turnCost:Array(12).fill(0),turnDelay:Array(12).fill(0),rollCost:null,jumpDelay:null,engineEfficiency:null,extraPower:0,hangar:{fighters:24,shuttles:0},hangarRate:0,shuttles:0,fighterComplement:[],firstOne:{technology:true,capabilities:{advancedArmour:true,advancedSensors:true,selfRepair:true}},shadow:{primaryOnly:true,bioDrive:true,integratedPilot:true,repairRestrictions:true,phasingDrive:false,fighterBomb:true,regenerationOutpost:true,diffusers:devices},shadowEquipment:{primaryOnly:true,pilotId:'pilot',diffusers:devices.map(d=>({id:d.systemId,dischargeRate:d.dischargeRate})),segments},weapons:[{id:'molecular-slicer-beam',mounts:4,technologyOrigin:'first-one'}],weaponMounts,scs:{sections:['primary'],systems},hitCharts:{primary:OUTPOST.primaryChart.map(([a,b,t])=>[a,b,t==='structure'?'primary_structure':t==='primary'?'shadow_reroll':t])},hitLocationOverrides,damageDiagram:{totalBoxes:425,damagePoints:488,structurePoints:140,status:'source-vector-geometry-reviewed',verifiedIndividualBoxes:true,verifiedArmour:true,sourceSha256:OUTPOST.source.sha256},scsImage:'/images/shadow-regeneration-outpost-v2-2e-sf-v1-schematic.svg',mapToken:'shadow-regeneration-outpost',sourceMechanics:[{id:'multiple-sensor-arrays',kind:'mechanic',description:'Two separate printed sensor arrays, each rating 14',sourceReference:'Ships of the Fleet v2:2E/SF p1; Compendium Multiple Sensors'}],specialNotes:['Advanced Sensors','Advanced Armor','Bio-Drive System','Point Value N/A — explicit host scenario valuation required; stationary only','Four Fighter Bomb bays; six purchased essence per bay, shared weighted primary structure','Turn, acceleration, roll and jump unavailable; stationary pivot costs five thrust'],selectable:false,automaticCombatReady:false};
}

// Exact approved source record comparison. No synthetic hull can obtain the
// Outpost exception by copying just its source digest or a faction label.
const stable=v=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
export function reviewedShadowOutpostProfile(h){
 if(!isShadowOutpost(h))return false;
 const expected=buildOutpostSourceLayout(),valuation=outpostScenarioValuation(h.id);
 if(h.id!==OUTPOST_ID&&valuation===null||h.combatPoints!==valuation)return false;
 const weaponInstallations=w=>(w??[]).map(x=>({id:x.id,mounts:x.mounts,technologyOrigin:x.technologyOrigin}));
 return Object.keys(expected).filter(k=>!['id','combatPoints','selectable','automaticCombatReady','weapons','mapToken'].includes(k)).every(k=>JSON.stringify(stable(h[k]))===JSON.stringify(stable(expected[k])))&&JSON.stringify(weaponInstallations(h.weapons))===JSON.stringify(weaponInstallations(expected.weapons));
}
