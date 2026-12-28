// B5W 2E Compendium PDF pp.135-136; Kitchen Sink p.179 §§10.1.1-2.
// Explicit SCS bays are independent. Legacy ships use their existing single-bay path.
import {damagedHangarRate,hangarOperationTurns} from './hangar-duration.mjs';
import {crewQuality,crewHangarRate} from './crew-rules.mjs';
export const FIGHTER_INSTALLATION_TYPES=Object.freeze(['internal','external-standard','external-double-v']);
const types=['fighters','shuttles','assaultShuttles','breachingPods','cargoFlyers'];
const int=n=>Number.isSafeInteger(n)&&n>=0;
const fail=m=>{throw new RangeError(m);};
export const hasIndependentBays=h=>Array.isArray(h?.hangar?.bays)&&h.hangar.bays.length>0;
export function validateHangarBays(h){
 if(h?.hangar?.bays===undefined)return [];
 const issues=[],bad=(path,message)=>issues.push({path,message}),bays=h.hangar.bays;
 if(!Array.isArray(bays)||!bays.length){bad('hangar.bays','Expected nonempty bay list');return issues;}
 const systems=(h.scs?.systems??[]).filter(s=>s.kind==='hangar'),ids=new Set();
 for(const [i,b] of bays.entries()){
  const p='hangar.bays.'+i,s=systems.find(s=>s.id===b?.systemId);
  if(!b||!s||ids.has(b.systemId)){bad(p,'Missing, duplicate or unknown physical hangar system');continue;}
  ids.add(b.systemId);
  if(!int(b.capacity)||b.capacity<1||b.capacity!==s.boxes||b.section!==s.section)bad(p,'Capacity or section differs from physical SCS');
  if(!int(b.launchRate)||b.launchRate<1||s.iconValue!=null&&s.iconValue!==b.launchRate)bad(p,'Invalid printed launch rate');
  if(types.some(k=>!int(b[k]??0))||types.reduce((n,k)=>n+(b[k]??0),0)!==b.capacity)bad(p,'Typed complement does not equal physical boxes');
  if(b.fighterInstallation!==undefined&&!FIGHTER_INSTALLATION_TYPES.includes(b.fighterInstallation))bad(p+'.fighterInstallation','Unknown fighter installation');
  if(b.allowedFighterClass!==undefined&&(typeof b.allowedFighterClass!=='string'||!b.allowedFighterClass.trim()))bad(p+'.allowedFighterClass','Expected nonempty fighter class');
  if(b.shuttleOnly!==undefined&&typeof b.shuttleOnly!=='boolean')bad(p+'.shuttleOnly','Expected boolean');
  if(b.shuttleOnly===true&&(b.shuttles!==b.capacity||types.filter(k=>k!=='shuttles').some(k=>(b[k]??0)!==0)))bad(p,'Shuttle-only bay must contain only ordinary/armed shuttle spaces');
  if(b.externalShuttleTracks!==undefined&&(!int(b.externalShuttleTracks)||b.externalShuttleTracks>(b.shuttles??0)))bad(p+'.externalShuttleTracks','External track count exceeds shuttle spaces');
  if(b.allowedFighterClass&&Array.isArray(b.allowedFighterClasses)&&!b.allowedFighterClasses.includes(b.allowedFighterClass))bad(p+'.allowedFighterClass','Conflicts with allowed fighter classes');
  if(b.fighterRestriction!=null&&!/^\d+ (?:Medium Fighters|Med\. Fighters|Fighters \(Rutarian-Capable\))$/.test(b.fighterRestriction)&&!b.allowedFighterClass&&!Array.isArray(b.allowedFighterClasses)&&!Array.isArray(b.allowedFighterIds))bad(p,'Unmapped printed fighter restriction');
 }
 if(ids.size!==systems.length)bad('hangar.bays','Every physical hangar needs one bay descriptor');
 for(const k of types)if(bays.reduce((n,b)=>n+(b?.[k]??0),0)!==(h.hangar[k]??0))bad('hangar.'+k,'Aggregate does not match independent bays');
 if(bays.reduce((n,b)=>n+(b?.launchRate??0),0)!==h.hangarRate)bad('hangarRate','Aggregate rate does not match independent bays');
 return issues;
}
export function hangarBayDefinitions(h){
 if(hasIndependentBays(h))return h.hangar.bays;
 const s=h?.scs?.systems?.find(s=>s.kind==='hangar');if(!s)return [];
 return [{systemId:s.id,section:s.section,capacity:s.boxes,launchRate:h.hangarRate??2,...Object.fromEntries(types.map(k=>[k,h.hangar?.[k]??0])),legacy:true}];
}
export function hangarBayCriticals(h,e,id){
 return hasIndependentBays(h)?{slow:e?.hangarBays?.[id]?.slow??0,collapse:e?.hangarBays?.[id]?.collapse??0}:{slow:e?.hangarSlow??0,collapse:e?.hangarCollapse??0};
}
export function hangarBayStates(h,trial,{destroyedSystems=[],inactiveSystems=[],powerOff=false,blocked=false,complementByBay={}}={}){
 return hangarBayDefinitions(h).map(b=>{
  const id=b.systemId,track=trial.condition?.damage?.tracks?.[id],critical=hangarBayCriticals(h,trial.condition?.effects,id);
  const marked=track?.marked??0,capacity=destroyedSystems.includes(id)||critical.collapse>=3?0:Math.max(0,b.capacity-marked);
  const rate=damagedHangarRate(b.launchRate,critical.collapse),quality=crewQuality(h);
  const effectiveRate=quality==='standard'?rate:crewHangarRate(rate,complementByBay[id]??b.capacity,quality);
  const reasons=[];
  if(!capacity)reasons.push('Hangar Destroyed');
  if(powerOff||trial.jump?.maintaining||trial.powerAllocation?.deactivated?.includes(id)||inactiveSystems.includes(id))reasons.push('Hangar Unpowered');
  if(blocked)reasons.push('Carrier Unavailable Or Pivoted / Rolled');
  if(!effectiveRate)reasons.push('Launch / Recovery Rate Reduced To Zero');
  const railDestroyed=trial.condition?.effects?.hangarBays?.[id]?.railDestroyed===true;
  return {...b,...(railDestroyed?{fighters:0,railDestroyed}:{}),printedCapacity:b.capacity,capacity,marked,slow:critical.slow,collapse:critical.collapse,rate:reasons.length?0:effectiveRate,available:!reasons.length,reasons,
   pilotTurns:hangarOperationTurns(2,quality,critical.slow,b.fighterInstallation?.startsWith('external-')),serviceTurns:hangarOperationTurns(1,quality,critical.slow,b.fighterInstallation?.startsWith('external-'))};
 });
}
// Typed spaces stay typed; empty fighter spaces may accept ordinary shuttles.
// Conversion of fighter/assault spaces is a paid fleet-setup option, not an implicit conversion.
export function bayAcceptsFighter(h,b,f){
 if(!(b.fighters>0)||!f)return false;
 if(b.fighterInstallation==='external-standard'&&!['raider-delta-v-v2-2e-rpp','raider-delta-v-beam-v2-2e-rpp'].includes(f.id)&&!b.allowedFighterIds?.includes(f.id))return false;
 if(b.fighterInstallation==='external-double-v'&&f.id!=='raider-double-v-v1-2e-rpp')return false;
 if(b.fighterInstallation==='internal'&&['raider-delta-v-v2-2e-rpp','raider-delta-v-beam-v2-2e-rpp'].includes(f.id))return false;
 if(b.allowedFighterIds&&!b.allowedFighterIds.includes(f.id))return false;
 if(b.allowedFighterClass&&b.allowedFighterClass!==f.class)return false;
 if(b.allowedFighterClasses&&!b.allowedFighterClasses.includes(f.class))return false;
 if(/Medium Fighters|Med\. Fighters/.test(b.fighterRestriction??'')&&!['light fighter','medium fighter'].includes(f.class))return false;
 // The Balvarix marks only its main bay as Rutarian-capable. Preserve that distinction.
 if(f.id==='centauri-rutarian-v2-2e-sf'&&h.hangar?.bays?.some(x=>/Rutarian-Capable/.test(x.fighterRestriction??''))&&!/Rutarian-Capable/.test(b.fighterRestriction??''))return false;
 return true;
}
function permitted(h,b,c,k){
 // Ordinary captured fighters are prisoners, not an operational complement.
 if(c.kind==='prisoner')return ['fighters','shuttles','assaultShuttles'].includes(k)&&!(b.externalShuttleTracks&&k==='shuttles');
 // A printed shuttle-only bay is not a fighter, assault, cargo or pod bay.
 if(b.shuttleOnly===true)return k==='shuttles'&&['shuttle','standardArmedShuttle'].includes(c.kind);
 if(c.kind==='standardArmedShuttle')return k==='shuttles';
 if(c.kind==='cargoFlyer')return k==='cargoFlyers'&&(!c.craftType||c.craftType===h.hangar?.cargoFlyerProfile);
 if(c.kind==='fighter')return k==='fighters'&&bayAcceptsFighter(h,b,{id:c.flightType,class:c.fighterClass});
 if(c.kind==='assaultShuttle')return k==='assaultShuttles';
 if(c.kind==='pod')return k==='breachingPods'||k===(c.podSlot==='assault'?'assaultShuttles':c.podSlot);
 if(c.kind==='shuttle')return k==='shuttles'||k==='fighters'&&!b.fighterInstallation?.startsWith('external-');
 return false;
}
// Match each craft to one printed compatible slot; damage removes free boxes first.
// A physical loss choice is still required if occupancy exceeds intact capacity.
export function bayFits(h,b,craft,{ignoreDamage=false}={}){
 if(craft.length>(ignoreDamage?(b.printedCapacity??b.capacity):b.capacity))return false;
 const slots=types.flatMap(k=>Array.from({length:b[k]??0},()=>k)),match=new Array(slots.length).fill(-1);
 function place(i,seen){
  for(let j=0;j<slots.length;j++)if(!seen.has(j)&&permitted(h,b,craft[i],slots[j])){
   seen.add(j);if(match[j]<0||place(match[j],seen)){match[j]=i;return true;}
  }
  return false;
 }
 return craft.every((_,i)=>place(i,new Set()));
}
// Assign only unassigned groups. Existing assignments are immutable during allocation.
// One flight group stays in one bay, including partial flights.
export function allocateHangarGroups(h,bays,groups){
 const ids=new Set(),byBay=Object.fromEntries(bays.map(b=>[b.systemId,[]])),assigned={};
 for(const g of groups){
  if(!g?.id||ids.has(g.id)||!Array.isArray(g.craft)||!g.craft.length)fail('Invalid hangar group');ids.add(g.id);
  if(g.bayId){if(!byBay[g.bayId])fail('Unknown assigned hangar bay');byBay[g.bayId].push(...g.craft);assigned[g.id]=g.bayId;}
 }
 for(const b of bays)if(!bayFits(h,b,byBay[b.systemId],{ignoreDamage:true}))fail('Existing craft do not fit their assigned bay');
 const pending=groups.filter(g=>!g.bayId).map(g=>({...g,choices:bays.filter(b=>bayFits(h,b,g.craft))})).sort((a,b)=>a.choices.length-b.choices.length||b.craft.length-a.craft.length||a.id.localeCompare(b.id));
 function search(i){
  if(i===pending.length)return true;
  const g=pending[i];
  for(const b of g.choices){const id=b.systemId,old=byBay[id];if(!bayFits(h,b,[...old,...g.craft]))continue;
   byBay[id]=[...old,...g.craft];assigned[g.id]=id;if(search(i+1))return true;byBay[id]=old;delete assigned[g.id];}
  return false;
 }
 if(!search(0))fail('Craft complement cannot be allocated to compatible hangar bays');
 return assigned;
}
export function describeHangarBays(bays,occupants){
 const valid=new Set(bays.map(b=>b.systemId));
 if(occupants.some(c=>!valid.has(c.bayId))||new Set(occupants.map(c=>c.id)).size!==occupants.length)fail('Invalid occupant bay assignment');
 return bays.map(b=>{const craft=occupants.filter(c=>c.bayId===b.systemId);return {...b,occupants:craft,occupied:craft.length,lossRequired:Math.max(0,craft.length-b.capacity)};});
}
// No mutation. Every loss, departure and recovery is charged to a physical bay.
// Incoming craft have an explicit destination; the caller validates map geometry/ownership.
export function planHangarTransaction(h,bays,occupants,{loss=[],launch=[],recover=[]}={}){
 const state=describeHangarBays(bays,occupants),byId=new Map(occupants.map(c=>[c.id,c]));
 for(const list of [loss,launch])if(!Array.isArray(list)||new Set(list).size!==list.length||list.some(id=>!byId.has(id)))fail('Invalid hangar occupant selection');
 if(launch.some(id=>loss.includes(id)))fail('Lost craft cannot launch');
 if(!Array.isArray(recover)||new Set(recover.map(c=>c.id)).size!==recover.length||recover.some(c=>byId.has(c.id)||!state.some(b=>b.systemId===c.bayId)))fail('Invalid recovery destination');
 return state.map(b=>{
  const id=b.systemId,lost=b.occupants.filter(c=>loss.includes(c.id)),out=b.occupants.filter(c=>launch.includes(c.id)),incoming=recover.filter(c=>c.bayId===id);
  if(lost.length!==b.lossRequired)fail('Select '+b.lossRequired+' losses in '+id);
  if(out.length+incoming.length&&(!b.available||out.length+incoming.length>b.rate))fail('Launch / recovery rate exceeded in '+id);
  const final=[...b.occupants.filter(c=>!loss.includes(c.id)&&!launch.includes(c.id)),...incoming];
  if(!bayFits(h,b,final))fail('Insufficient compatible intact spaces in '+id);
  return {systemId:id,used:out.length+incoming.length,lost:lost.map(c=>c.id),launched:out.map(c=>c.id),recovered:incoming.map(c=>c.id),remaining:final};
 });
}

// Fleet-setup conversion only (Compendium, Hangars; Kitchen Sink 9.6.2 / 10.1.1).
// Positive counts trade fighter boxes for assault shuttle boxes; negative counts reverse that trade.
// Physical capacity, system IDs and launch rates never change. The source hull is immutable.
export function configureCarrierHangar(h,selection={}){
 if(!selection||typeof selection!=='object'||Array.isArray(selection)||Object.values(selection).some(n=>!Number.isSafeInteger(n)))fail('Invalid hangar conversions');
 const entries=Object.entries(selection).filter(([,n])=>n!==0);
 if(!entries.length)return {hull:h,points:0};
 // Lakrit is a source-specific craft, not the generic Centauri Larisi profile.
 // The carrier conversion rules do not define a way to trade its dedicated
 // Lakrit spaces, so reject any conversion rather than silently relabelling it.
 if(h.assaultShuttleComplement?.id==='centauri-lakrit-assault-shuttle')fail('Lakrit carrier hangar conversions are not supported');
 const tfs=h.faction==='Tirrith Free State'||h.faction==='tirrith-free-state'||h.id==='civilian-freedom-station-2258';
 if(!hasIndependentBays(h)||(!tfs&&!['Centauri Republic','Earth Alliance'].includes(h.faction))||h.fixedFighterComplement)fail('Hangar conversion not supported for this hull');
 const source=h.hangar.bays;
 if(Object.keys(selection).some(id=>!source.some(b=>b.systemId===id)))fail('Unknown hangar conversion bay');
 const configured=source.map(b=>{
  const n=selection[b.systemId]??0;
  if(n>(b.fighters??0)||-n>(b.assaultShuttles??0))fail('Hangar conversion exceeds printed slots');
  if(tfs&&n&&b.fighterInstallation!=='internal')fail('TFS assault conversions require internal fighter spaces');
  if(n&&b.shuttleOnly)fail('Shuttle-only bay cannot convert');
  if(n>0&&(b.allowedFighterIds?.length||b.allowedFighterClass&&b.allowedFighterClass!=='medium fighter'||b.allowedFighterClasses&&!b.allowedFighterClasses.includes('medium fighter')))fail('Assault shuttles require medium-capable fighter boxes');
  if(!n)return {...b};
  const result={...b,fighters:(b.fighters??0)-n,assaultShuttles:(b.assaultShuttles??0)+n};
  // Converted assault boxes admit medium or smaller fighters. Mixed/named restrictions are preserved.
  if(n<0&&!b.fighters&&!b.fighterRestriction&&!b.allowedFighterIds&&!b.allowedFighterClass&&!b.allowedFighterClasses)result.allowedFighterClasses=['light fighter','medium fighter'];
  return result;
 });
 const hangar={...h.hangar,bays:configured,fighters:configured.reduce((n,b)=>n+(b.fighters??0),0),assaultShuttles:configured.reduce((n,b)=>n+(b.assaultShuttles??0),0)};
 // Larisi statistics come from the existing reviewed Centauri armed-shuttle profile.
 const assaultShuttleComplement=hangar.assaultShuttles||h.assaultShuttleComplement?{...h.assaultShuttleComplement,id:tfs?'drazi-troshanthi-assault-shuttle':h.faction==='Earth Alliance'?'earth-hades-assault-shuttle':'larisi',capacity:hangar.assaultShuttles,combatPointsEach:30,damageBoxesEach:tfs||h.faction==='Earth Alliance'?10:9}:undefined;
 return {hull:{...h,hangar,...(assaultShuttleComplement?{assaultShuttleComplement}:{})},points:5*entries.reduce((n,[,v])=>n+Math.abs(v),0)};
}
export const configuredCarrierHull=(h,selection)=>configureCarrierHangar(h,selection??{}).hull;

// A scenario may restrict the complement of an individual carrier without
// changing the general catalogue or the physical rail capacities.
export function carrierHullForTrial(h,trial={}){
 const hull=configuredCarrierHull(h,trial.hangarConversions);
 if(!trial.tirrithDeltaVOnly||h?.id!=='raider-strike-carrier-v3-2e-sf')return hull;
 const id='raider-delta-v-v2-2e-rpp';
 return {...hull,hangar:{...hull.hangar,allowedFighterIds:[id],bays:hull.hangar.bays.map(b=>
  b.fighterInstallation?.startsWith('external-')?{...b,allowedFighterIds:[id]}:b)}};
}
