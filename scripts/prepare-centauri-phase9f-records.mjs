// Source-only builder. Deliberately never touches the ship registry or grants review receipts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateShipSchema} from './ship-import-schema.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';

const tokens={"Retro Thrust":"retro_thrust","Main Thrust":"main_thrust","Weapon #1":"weapon_1","Weapon #2 and #3":"weapon_2_3","Forward Structure":"forward_structure","Aft Structure":"aft_structure","Primary Structure":"primary_structure","PRIMARY Hit":"primary","Port/Stb Thrust":"side_thrust","Sensors":"sensors","Engine":"engine","Cargo":"cargo","Hangar":"hangar","Forward Hangar":"hangar","Reactor":"reactor","C & C":"command","Particle Weapon":"particle_weapon","Tac Laser/Lt Part Cannon":"tac_laser_or_lt_particle_cannon","Port/Stb Structure":"side_structure","Jump Engine":"jump_drive","Plasma Weapon":"plasma_weapon","Fwd Particle Weapon":"forward_particle_weapon","Fwd/Aft Thrust":"forward_aft_thrust"};
const need=(ok,message)=>{if(!ok)throw Error(message)};
const sort=rs=>rs.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
const round=x=>Math.round(x*1000)/1000;
const bounds=rs=>[Math.min(...rs.map(r=>r[0])),Math.min(...rs.map(r=>r[1])),Math.max(...rs.map(r=>r[2])),Math.max(...rs.map(r=>r[3]))];
const mountId=n=>'w_'+String(n).padStart(2,'0');
const rule=(id,description,sourceReference)=>({id,kind:'mechanic',description,sourceReference});
const ratio=([numerator,denominator])=>({numerator,denominator});
export function buildDraft(e,alt=false){
 const s=e.source;
 need(e.status==='disabled-evidence-not-importable'&&['cestus','dux','liuli'].includes(s.key),'Not Phase 9F original evidence');
 const id='centauri-privateer-'+s.key+'-v1-2e-v6'+(alt?'-raider':'');
 const systems=[],mounts=[],moves=[];
 function track(sid,kind,section,armour,rs,extra={}){
  rs=sort(rs); const rows=[];
  for(const rect of rs){if(!rows.length||Math.abs(rows.at(-1)[0][1]-rect[1])>.04)rows.push([]);rows.at(-1).push(rect);}
  systems.push({id:sid,kind,section,armour,boxes:rs.length,rows:rows.map(r=>r.length),verified:true,damageBoxes:rs.map((rect,i)=>({id:sid+':'+(i+1),rect})),...extra});
 }
 const retained=alt?e.retainedRaiderCells:e.activePrivateerCells;
 for(const [sid,x] of Object.entries(e.baseSystems)){
  if(x.kind==='weapon')continue;
  const [rating,power]=x.printedRating,extra={};
  if(['thruster','sensor','engine','hangar'].includes(x.kind))extra.iconValue=rating;
  if(x.kind==='sensor'){extra.sensorStrength=rating;extra.powerRequired=power;}
  if(x.kind==='thruster')extra.thrustSection=sid==='port_thrust'?'port':sid==='starboard_thrust'?'starboard':x.diagramRegion;
  if(x.kind==='cargo')extra.transferRate=rating;
  if(x.kind==='jump-engine')extra.powerRequired=power;
  track(sid,x.kind,x.diagramRegion,x.armour,retained[sid],extra);
 }
 const weapons=alt?e.replacementPanelCells:Object.entries(e.baseSystems).filter(([,x])=>x.kind==='weapon').map(([sid,x])=>({retiredMounts:[Number(sid.slice(2))],weaponId:x.printedRating[0],armour:x.armour,panelCells:retained[sid]}));
 weapons.sort((a,b)=>a.retiredMounts[0]-b.retiredMounts[0]);
 for(const [i,w] of weapons.entries()){
  const sid=mountId(i+1),section=e.baseSystems[mountId(w.retiredMounts[0])].diagramRegion;let rs=w.panelCells;
  if(alt){const a=bounds(rs),b=bounds(w.retiredMounts.flatMap(n=>e.baseSystems[mountId(n)].sourceCells));const dx=round((b[0]+b[2]-a[0]-a[2])/2),dy=round((b[1]+b[3]-a[1]-a[3])/2);moves.push({mount:i+1,retired:w.retiredMounts,sourceCells:rs,dx,dy});rs=rs.map(([x,y,X,Y])=>[round(x+dx),round(y+dy),round(X+dx),round(Y+dy)]);}
  const arc=e.mountArcs[alt?'raider':'privateer'][i];need(arc.mountNumber===i+1,'Arc sequence mismatch');
  track(sid,'weapon',section,w.armour,rs,{weaponCardId:w.weaponId,mountNumber:i+1});
  mounts.push({id:sid,mountNumber:i+1,weaponId:w.weaponId,section,armour:w.armour,damageBoxes:rs.length,arc:{start:arc.start,end:arc.end,coverageDegrees:arc.coverageDegrees,verified:true,source:'Original V6 p1 filled wedge sequence '+arc.sourcePathSequence+'; source endpoints and shaded sweep verified; draft artwork placement unreviewed'}});
 }
 const total=systems.reduce((n,x)=>n+x.boxes,0);need(total===(alt?s.expected.variantHull:s.expected.baseHull),id+' cell total');
 const shuttles=e.shuttleCells.map((rs,i)=>rs.map((rect,j)=>({id:'shuttle_'+(i+1)+':'+(j+1),rect})));
 const all=[...systems.flatMap(x=>x.damageBoxes),...shuttles.flat()];need(shuttles.flat().length===s.expected.shuttles,id+' shuttle count');
 for(const [i,{rect:a}] of all.entries())for(const {rect:b} of all.slice(0,i))need(!(Math.min(a[2],b[2])-Math.max(a[0],b[0])>.02&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>.02),id+' overlapping cells');
 const hitCharts={};
 for(const [side,chart] of Object.entries(s.charts)){
  const mapped=chart.map(([lo,hi,t])=>{need(tokens[t],t);return [lo,hi,tokens[t]]});
  if(side==='side'){hitCharts.port=mapped;hitCharts.starboard=mapped;}else hitCharts[side]=mapped;
 }
 const hitLocationOverrides={};
 for(const [side,chart] of Object.entries(hitCharts)){
  const out=hitLocationOverrides[side]={};
  for(const [,,t] of chart){if(t==='primary')continue;let pick;
   if(t==='weapon_1')pick=x=>x.id==='w_01';
   else if(t==='weapon_2_3')pick=x=>['w_02','w_03'].includes(x.id);
   else if(t==='forward_particle_weapon')pick=x=>x.kind==='weapon'&&x.section==='forward';
   else if(t==='forward_aft_thrust')pick=x=>x.kind==='thruster'&&['forward','aft'].includes(x.thrustSection);
   else if(['retro_thrust','main_thrust','side_thrust'].includes(t))pick=x=>x.kind==='thruster'&&x.section===side;
   else if(t==='particle_weapon')pick=x=>x.kind==='weapon'&&x.section===side&&['particle-projector','light-particle-beam'].includes(x.weaponCardId);
   else if(t==='tac_laser_or_lt_particle_cannon')pick=x=>x.kind==='weapon'&&x.section===side&&['tactical-laser','light-particle-cannon'].includes(x.weaponCardId);
   else if(t==='plasma_weapon')pick=x=>x.kind==='weapon'&&x.section===side&&['light-plasma-cannon','medium-plasma-cannon'].includes(x.weaponCardId);
   else if(t==='side_structure')pick=x=>x.id===side+'_structure';
   else if(t==='jump_drive')pick=x=>x.kind==='jump-engine';
   else pick=x=>x.id===t;
   out[t]=systems.filter(pick).map(x=>x.id);need(out[t].length,id+' '+side+' '+t);
  }
 }
 const counts={};for(const m of mounts)counts[m.weaponId]=(counts[m.weaponId]??0)+1;
 const record={schemaVersion:2,id,name:alt?s.variant.name:s.name,faction:alt?'Raiders':'Centauri Republic',class:s.class==='Capital Ship'?'capital':'heavy_combat',dataRevision:1,source:{publication:'Agents of Gaming — Variants-6 (Historical Repair Team 2005)',revision:'Version 1: 2E/V6',page:1,archiveMember:s.archiveMember,sha256:s.sha256,classification:'expanded-candidate-unverified'},serviceYear:alt?s.variant.serviceYear:s.serviceYear,combatPoints:alt?s.variant.combatPoints:s.combatPoints,rammingFactor:s.rammingFactor,jumpDelay:s.jumpDelay,initiativeBonus:s.initiativeBonus,extraPower:s.extraPower,sensorStrength:systems.find(x=>x.kind==='sensor').sensorStrength,engineEfficiency:{power:s.engineEfficiency[0],thrust:s.engineEfficiency[1]},accelerationCost:s.accelerationCost,pivotCost:s.pivotCost,rollCost:s.rollCost,turnCost:s.turnCost,turnDelay:s.turnDelay,turnCostRatio:ratio(s.turnCostRatio),turnDelayRatio:ratio(s.turnDelayRatio),defence:s.defence,shuttles:s.shuttles,hangarRate:systems.find(x=>x.kind==='hangar').iconValue,hangar:{fighters:s.fighters,shuttles:s.shuttles,shuttleThrust:s.shuttleStats.thrust,shuttleArmour:s.shuttleStats.armour,shuttleDefence:s.shuttleStats.defence,shuttleDamageBoxes:s.shuttleStats.boxes},fighterComplement:[],weapons:Object.entries(counts).map(([id,mounts])=>({id,mounts})),weaponMounts:mounts,hitCharts,hitLocationOverrides,scs:{sections:['forward','port','starboard','primary','aft'].filter(section=>systems.some(x=>x.section===section)),systems},smallCraftDamageTracks:{ordinaryShuttles:shuttles},damageDiagram:{totalBoxes:total,sourceSha256:s.sha256,status:'source-vector-partition-draft',verifiedIndividualBoxes:true,verifiedArmour:true,smallCraftBoxes:s.expected.shuttles},scsImage:'/images/'+id+'-v1-schematic.svg',modelDeferred:true,selectable:false,automaticCombatReady:false};
 if(s.key==='dux'&&!alt){record.limitedDeploymentPercent=10;record.limitedDeploymentFamily=id;record.specialNotes=['Restricted Deployment (10%).'];}
 if(s.key==='liuli')record.sourceMechanics=[rule('liuli-special-hull-arrangement','No Fwd/Aft Hits; narrative missing; retain actual charts only.','Original V6 p1 special notes')];
 if(alt)(record.sourceMechanics??=[]).push(rule('raider-service-eligibility','Raider conversion service admission is not verified.','Original V6 p1 Raider conversion panel'));
 if(s.key==='dux'&&alt)record.sourceMechanics.push(rule('raider-dux-deployment','Applicability of printed parent 10% restriction remains unverified.','Original V6 p1 special notes and conversion panel'));
 const schema=validateShipSchema(record);need(schema.valid,JSON.stringify(schema.issues));
 const capability=shipCapabilityReport(record);
 return {record,placement:{status:'draft-only',sourceSha256:s.sha256,moves,artworkReviewRequired:true,registrationAllowed:false},capability};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [input,output]=process.argv.slice(2);need(input&&output,'Usage: node scripts/prepare-centauri-phase9f-records.mjs <source-evidence-directory> <new-draft-directory>');
 const manifest=JSON.parse(readFileSync(new URL('../docs/centauri-phase9f-source.json',import.meta.url),'utf8'));
 mkdirSync(output,{recursive:false});
 for(const s of manifest.ships){
  const e=JSON.parse(readFileSync(join(input,s.key,'source-evidence.json'),'utf8'));need(JSON.stringify(e.source)===JSON.stringify(s),'Evidence manifest mismatch: '+s.key);
  for(const alt of [false,true]){const d=buildDraft(e,alt),dir=join(output,d.record.id);mkdirSync(dir);for(const [f,data] of [['ship.json',d.record],['draft-placement.json',d.placement],['capability-report.json',d.capability]])writeFileSync(join(dir,f),JSON.stringify(data,null,2)+'\n');console.log(d.record.id,d.capability.counts);}
 }
}
