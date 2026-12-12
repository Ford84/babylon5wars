import {isDerivedPrimordialSource,derivedPrimordialProfileIssues} from './shadow-primordial-derived.mjs';
// Wars of the Ancients, Shadow Patrol Cruiser Version 1: 2E/WA p1.
// Structural source admission only: it does NOT approve public combat or dimensional deployment.
export const SHADOW_PATROL_ID='shadow-patrol-cruiser-v1-2e-wa';
export const SHADOW_PATROL_SHA='ddd2cee843250f9122eec15be5f889624855ccbd0c28e3246f083cac7e2729b1';
export const isShadowPatrolSource=h=>isDerivedPrimordialSource(h,'heavy_combat')||h?.id===SHADOW_PATROL_ID&&h?.faction==='Shadows'&&h?.source?.sha256===SHADOW_PATROL_SHA&&h?.source?.page===1&&h?.source?.revision==='Version 1: 2E/WA';
const kinds={slicer:['weapon',10,5],primary_structure:['structure',32,6],self_repair:['self-repair',4,3],pilot:['pilot',12,6],reactor:['reactor',16,6],diffuser_port:['energy-diffuser',17,5],diffuser_starboard:['energy-diffuser',17,5],sensors:['sensor',16,6],bio_1:['thruster',8,5],bio_2:['thruster',8,5],bio_3:['thruster',8,5],bio_4:['thruster',8,5],bio_5:['thruster',8,5],phasing_drive:['phasing-drive',16,6]};
const rect=r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>=0&&r[2]<=612&&r[3]<=792&&r[2]>r[0]&&r[3]>r[1];
export function shadowPatrolProfileIssues(h){
 if(isDerivedPrimordialSource(h,'heavy_combat'))return derivedPrimordialProfileIssues(h);
 if(!isShadowPatrolSource(h))return ['Not the exact published Patrol Cruiser source'];
 const issues=[],require=(ok,message)=>{if(!ok)issues.push(message);};
 const sh=h.shadow,e=h.shadowEquipment,systems=h.scs?.systems??[],byId=new Map(systems.map(s=>[s.id,s]));
 require(h.class==='heavy_combat'&&h.serviceYear===null&&h.serviceLabel==='Ancient'&&h.engineEfficiency===null&&h.extraPower===0&&h.combatPoints===950&&h.rammingFactor===60&&h.initiativeBonus===8&&h.sensorStrength===12&&h.jumpDelay===8,'Printed ship ratings differ');
 require(h.firstOne?.technology===true&&h.firstOne.driveType==='phasing'&&['advancedArmour','advancedSensors','selfRepair'].every(k=>h.firstOne.capabilities?.[k]===true),'Missing First One capabilities');
 require(sh&&['primaryOnly','bioDrive','integratedPilot','repairRestrictions','phasingDrive'].every(k=>sh[k]===true)&&e?.primaryOnly===true&&e.pilotId==='pilot'&&e.phasingDriveId==='phasing_drive','Missing source Shadow equipment flags');
 require(systems.length===14&&Object.entries(kinds).every(([id,[kind,boxes,armour]])=>{const s=byId.get(id);return s?.kind===kind&&s.boxes===boxes&&s.armour===armour&&s.section==='primary'&&s.verified===true;}),'Physical equipment or tracks differ');
 require(systems.filter(s=>s.kind==='thruster').every(s=>s.iconValue===3)&&byId.get('self_repair')?.repairRate===3&&byId.get('self_repair')?.scenarioRepairLimitPerIntactBox===10&&byId.get('sensors')?.iconValue===12,'Printed system ratings or repair lifetime differ');
 require(byId.get('slicer')?.powerRequired===10&&byId.get('sensors')?.powerRequired===4&&byId.get('phasing_drive')?.powerRequired===4,'Printed power demand differs');
 require(h.hangar?.fighters===0&&h.hangar?.shuttles===0&&h.shuttles===0&&h.fighterComplement?.length===0,'No printed hangar or craft');
 require(h.weapons?.length===1&&h.weapons[0].id==='light-molecular-slicer-beam'&&h.weapons[0].mounts===1&&h.weapons[0].technologyOrigin==='first-one'&&h.weaponMounts?.length===1&&h.weaponMounts[0].id==='slicer'&&h.weaponMounts[0].arc?.start===300&&h.weaponMounts[0].arc?.end===60&&h.weaponMounts[0].arc?.coverageDegrees===120,'Source slicer mount differs');
 require(sh?.diffusers?.length===2&&e?.diffusers?.length===2&&e?.segments?.length===12,'Printed diffuser/segment counts differ');
 for(const side of ['port','starboard']){
  const id='diffuser_'+side,device=sh?.diffusers?.find(d=>d.systemId===id),canonical=e?.diffusers?.find(d=>d.id===id),segments=e?.segments?.filter(t=>t.systemId===id&&t.side===side)??[];
  require(device?.side===side&&device.dischargeRate===10&&canonical?.dischargeRate===10&&byId.get(id)?.dischargeRate===10,'Diffuser rating or side differs: '+side);
  require(device?.tendrils?.length===6&&segments.length===6&&[10,20,15,10,10,15].every((capacity,i)=>{const tid=side+'_tendril_'+(i+1),a=device?.tendrils?.find(t=>t.id===tid),b=segments.find(t=>t.id===tid);return a?.capacity===capacity&&b?.capacity===capacity&&rect(b.recordRect);}), 'Canonical and source tendrils differ: '+side);
 }
 require(new Set((e?.segments??[]).map(t=>JSON.stringify(t.recordRect))).size===12,'Duplicate tendril record geometry');
 return issues;
}
export const reviewedShadowPatrolProfile=h=>shadowPatrolProfileIssues(h).length===0;
