import {megaboxMarkers} from './megabox-markers.mjs';
import {sectionalRecoverySupply} from './campaign-readiness.mjs';
import {isWorthusSource,baseSystemInSection,baseSystemLost,worthusAttachment,worthusMountArc,validateWorthusLayout,worthusPowerPlan,worthusCellPolygon} from './worthus-layout.mjs';
export {baseSystemInSection,baseSystemLost,baseOverflowSection,worthusCellPolygon} from './worthus-layout.mjs';
import {isShadowOutpost,outpostStructureCells} from './shadow-outpost.mjs';
import {planetCrackerSystem} from './planet-cracker-beam.mjs';
import {planetKillerMegaboxIds} from './planet-killer-source-layout.mjs';
// B5W 2E Rules Compendium PDF pp115–117; Kitchen Sink §§9.4.1–9.4.8.
// Base rules are selected by reviewed physical section data, never faction or size.
const data=(h,id)=>h?.sourceMechanics?.find(m=>m.id===id)?.printedData;
const fail=m=>{throw new RangeError(m)};
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const mod=n=>((n%360)+360)%360;
export const isStarbase=h=>!!data(h,'base-section-arcs')?.sections;
export const baseSections=h=>Object.keys(data(h,'base-section-arcs')?.sections??{});
// The printed Epsilon power shortage is a global figure, not a published
// seven-section rating. Preserve it in a disabled source record without
// making up a distribution or permitting an executable power network.
export function baseHasUnallocatedPrintedShortage(h){
 const note=data(h,'base-global-power-shortage');
 return isStarbase(h)&&h.id==='earth-orion-upgraded-v3-2e-v4'&&h.source?.sha256==='2b15ccbab213187fc778829d5ceb0dadc5016cc4d3ff69472d1111b52c73e471'&&h.extraPower===-18&&h.powerShortage===18&&note?.powerShortage===18&&note.sectionSupply===null;
}
// Rules Compendium, Bases / Rotation: Babylon 5 cannot rotate. Select on
// exact reviewed source rather than name, class or a user-configured label.
const fixedBaseSources=new Set(['6ecd2897558d5f030d58ba76e514f2905ff5865f25f230480aefe08e24a5d805','fa3d57668f82be6e0840edcb6bebcacb10a04c440329a6aca84afa5170dd9875']);
export const baseRotationOptions=h=>!isStarbase(h)?[]:h.id==='civilian-freedom-station-2258'?['clockwise']:fixedBaseSources.has(h.source?.sha256)?['fixed']:['fixed','clockwise','anticlockwise'];
export const defaultBaseRotation=h=>baseRotationOptions(h)[0]??'fixed';
const systems=h=>h?.scs?.systems??[];
const sectionData=h=>data(h,'base-section-arcs')?.sections??{};
const megas=(h,s)=>isShadowOutpost(h)?outpostStructureCells(h,s):isStarbase(h)?data(h,'base-megabox-damage')?.megaboxIdsBySystem?.[s.id]??[]:planetKillerMegaboxIds(h,s);
export function damageCellCapacity(h,s,box){
 const legacy=megas(h,s).includes(box.id);
 const explicit=isStarbase(h)&&data(h,'base-megabox-damage')?.explicitCellValues===true;
 const value=legacy?10:(explicit?(box.value??1):1);
 if(!integer(value,1))fail('Invalid damage cell capacity');
 return value;
}
export function systemDamageCapacity(h,s){
 if(!s)return 0;
 return s.boxes+(s.damageBoxes??[]).reduce((n,b)=>n+damageCellCapacity(h,s,b)-1,0);
}
// Mark complete ten-point cells first, ordinary boxes next; use an explicit
// partial megabox when the remaining ordinary cells cannot represent the total.
export function weightedDamageMarkers(h,s,marked){
 if(!integer(marked)||marked>systemDamageCapacity(h,s))fail('Invalid damage total');
 const cells=s.damageBoxes.map(b=>({...b,value:damageCellCapacity(h,s,b)}));
 const result=megaboxMarkers(cells,marked),out=[];
 const add=(b,n,capacity)=>{if(n){const polygon=worthusCellPolygon(h,b);out.push({...b,...(polygon?{polygon}:{}),systemId:s.id,markedDamagePoints:n,damageCapacity:capacity});}};
 for(const i of result.marked)add(s.damageBoxes[i],cells[i].value,cells[i].value);
 let remaining=result.remaining;
 for(const [i,b] of s.damageBoxes.entries())if(remaining&&!result.marked.includes(i)){const capacity=cells[i].value,n=Math.min(capacity,remaining);add(b,n,capacity);remaining-=n;}
 if(remaining)fail('Damage exceeds source cells');return out;
}
export function validateStarbaseLayout(h){
 if(!isStarbase(h)||h.class!=='enormous')fail('Reviewed enormous base layout required');
 const sections=baseSections(h),s=systems(h),meta=data(h,'base-megabox-damage'),reactors=data(h,'base-reactor-network')?.reactors;
 if(sections.length<3||!sections.includes('primary')||!['stationary-platform','base-stability-rotation','base-reactor-network','base-megabox-damage'].every(id=>h.sourceMechanics?.some(m=>m.id===id))||!Array.isArray(reactors)||!meta||meta.megaboxValue!==10)fail('Incomplete source base mechanics');
 if(isWorthusSource(h))validateWorthusLayout(h);
 if(s.some(x=>!sections.includes(x.section)&&!worthusAttachment(h,x)||['engine','drive','thruster'].includes(x.kind)))fail('Unreviewed base system or mobile drive');
 for(const sec of sections){
  const a=sectionData(h)[sec],st=s.filter(x=>x.kind==='structure'&&x.section===sec),rs=s.filter(x=>x.kind==='reactor'&&x.section===sec);
  if(![a.arcStart,a.arcEnd].every(x=>Number.isFinite(x)&&x>=0&&x<=360)||a.arcStart===a.arcEnd||!integer(a.armour)||st.length!==1||rs.length!==1||st[0].id!==sec+'_structure'||!reactors.includes(rs[0].id))fail('Invalid physical section '+sec);
  if(!Array.isArray(h.hitCharts?.[sec])||!h.hitLocationOverrides?.[sec])fail('Missing printed hit chart '+sec);
  for(const row of h.hitCharts[sec]){if(row[2]==='primary'&&sec!=='primary')continue;const ids=h.hitLocationOverrides[sec][row[2]];if(!Array.isArray(ids)||!ids.length||ids.some(id=>!s.some(x=>x.id===id&&baseSystemInSection(h,x,sec))))fail('Invalid physical hit chart '+sec+': '+row[2]);}
  if(s.some(x=>baseSystemInSection(h,x,sec)&&x.armour!==(x.kind==='shield'?0:a.armour)))fail('Section armour mismatch '+sec);
 }
 if(reactors.length!==sections.length||new Set(reactors).size!==reactors.length)fail('Invalid reactor list');
 for(const [id,ids] of Object.entries(meta.megaboxIdsBySystem??{})){
  const st=s.find(x=>x.id===id&&x.kind==='structure');
  if(!st||!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(k=>!st.damageBoxes.some(b=>b.id===k)))fail('Invalid megabox source IDs');
 }
 if(s.reduce((n,x)=>n+x.boxes,0)!==meta.physicalBoxes||s.reduce((n,x)=>n+systemDamageCapacity(h,x),0)!==meta.damagePoints)fail('Source cell totals differ');
 for(const m of h.weaponMounts??[]){
  const a=worthusMountArc(h,m)??sectionData(h)[m.section],width=a&&((a.arcEnd-a.arcStart===360)?360:mod(a.arcEnd-a.arcStart));
  if(!a||!m.arc?.verified||m.arc.start!==a.arcStart||m.arc.end!==a.arcEnd||m.arc.coverageDegrees!==width)fail('Mount arc differs from its base section');
 }
 return true;
}
export function baseBearingSections(h,bearing){
 if(!isStarbase(h)||!Number.isFinite(bearing))fail('Verified incoming bearing required');
 const eligible=baseSections(h).filter(sec=>sec!=='primary').filter(sec=>{
  const {arcStart,arcEnd}=sectionData(h)[sec],width=arcEnd-arcStart===360?360:mod(arcEnd-arcStart);
  return mod(bearing-arcStart)<=width+1e-8||mod(arcStart-bearing)<1e-8;
 });return eligible.length?eligible:['primary'];
}
// Same attacking unit, target and turn share ONE normal section choice.
// Callers must use a fresh ledger for each turn, not each weapon/tier.
export function chooseBaseSection({hull,bearing,attackerId,targetId,turn,ledger={},selection,allowDifferentBearing=false}){
 if(!attackerId||!targetId||!integer(turn,1))fail('Invalid section choice identity');
 const choices=baseBearingSections(hull,bearing),root=JSON.stringify([turn,attackerId,targetId]);
 // Ballistic launch and current attacker bearings can differ. Retain the
 // previous selection whenever physically possible. Only a genuinely
 // incompatible incoming arc permits a separate legal contact group.
 const key=allowDifferentBearing&&ledger[root]!==undefined&&!choices.includes(ledger[root])?JSON.stringify([turn,attackerId,targetId,[...choices].sort()]):root,old=ledger[key];
 if(old!==undefined){if(!choices.includes(old)||selection!==undefined&&selection!==old)fail('All normal fire from one attacker uses the same base section');return {section:old,choices,ledger};}
 if(selection===undefined&&choices.length>1)return {requiresChoice:true,choices,ledger};
 const section=selection??choices[0];if(!choices.includes(section))fail('Section does not face the incoming shot');
 return {section,choices,ledger:{...ledger,[key]:section}};
}
export function baseOppositeSections(h,section){
 const sides=baseSections(h).filter(s=>s!=='primary'),centre=s=>{const a=sectionData(h)[s];return mod(a.arcStart+mod(a.arcEnd-a.arcStart)/2);};
 if(!sides.includes(section))fail('Piercing requires a physical facing side');
 const opposite=mod(centre(section)+180),ordered=sides.filter(s=>s!==section).map(s=>({s,a:centre(s)})).sort((a,b)=>a.a-b.a);
 const exact=ordered.find(x=>Math.min(mod(x.a-opposite),mod(opposite-x.a))<1e-8);
 if(exact)return [exact.s];
 const before=[...ordered].reverse().find(x=>x.a<opposite)??ordered.at(-1),after=ordered.find(x=>x.a>opposite)??ordered[0];
 return [...new Set([before.s,after.s])];
}
export function basePiercingSections(h,section,oppositeChoice){
 const choices=baseOppositeSections(h,section);
 if(oppositeChoice===undefined&&choices.length>1)return {requiresChoice:true,choices};
 const opposite=oppositeChoice??choices[0];if(!choices.includes(opposite))fail('Invalid opposite section');
 return {sections:[section,'primary',opposite]};
}
export function basePrimaryWeaponInArc(h,bearing,systemId){
 const system=systems(h).find(s=>s.id===systemId&&s.section==='primary'&&s.kind==='weapon');
 const arc=h.weaponMounts?.find(m=>m.id===systemId)?.arc;
 if(!system||!arc?.verified||!Number.isFinite(bearing))return false;
 return arc.coverageDegrees===360||mod(bearing-arc.start)<=arc.coverageDegrees+1e-8||mod(arc.start-bearing)<1e-8;
}
export function baseCalledShot(h,bearing,section,systemId=null){
 if(section==='primary'&&systemId!==null&&!basePrimaryWeaponInArc(h,bearing,systemId))fail('Called primary weapon must face incoming fire');
 if(!baseBearingSections(h,bearing).includes(section)&&!(section==='primary'&&systemId!==null&&basePrimaryWeaponInArc(h,bearing,systemId)))fail('Called section does not face incoming fire');
 if(systemId!==null&&!systems(h).some(s=>s.id===systemId&&baseSystemInSection(h,s,section)))fail('Called system is not in selected section');
 return {section,systemId,hitModifier:systemId===null?-8:-16};
}
export function baseDestroyedSections(h,damage){
 return baseSections(h).filter(sec=>sec!=='primary'&&systems(h).some(s=>s.section===sec&&s.kind==='structure'&&(damage.tracks[s.id]?.marked??0)>=systemDamageCapacity(h,s)));
}
// Reactors destroy their own section only. The primary structure is the
// sole base-destruction condition; primary reactor explosion destroys it.
export function destroyBaseSection(h,damage,section){
 if(!baseSections(h).includes(section))fail('Unknown base section');
 const next=structuredClone(damage);
 const lost=[...new Set([...(next.sectionsLost??[]),section])];
 for(const s of systems(h).filter(s=>baseSystemInSection(h,s,section)&&baseSystemLost(h,s,lost))){
  if(!next.tracks[s.id])fail('Missing physical damage track');
  next.tracks[s.id].marked=systemDamageCapacity(h,s);
 }
 next.destroyedSections=baseDestroyedSections(h,next);
 next.sectionsLost=[...new Set([...(next.sectionsLost??[]),...(section==='primary'?[]:[section])])];
 next.shipDestroyed=!!next.shipDestroyed||section==='primary';return next;
}
export function reconcileBaseReactorDestruction(h,damage){
 if(!isStarbase(h))return damage;
 let next=damage;
 for(const s of systems(h).filter(s=>s.kind==='reactor'))if((next.tracks[s.id]?.marked??0)>=s.boxes)next=destroyBaseSection(h,next,s.section);
 return next;
}
export function baseReactorCritical({hull,systemId,roll,marked,modifier=0,previous={}}){
 const s=systems(hull).find(x=>x.id===systemId&&x.kind==='reactor');
 if(!isStarbase(hull)||!s||!integer(roll,1)||roll>20||!integer(marked)||marked>s.boxes||!Number.isInteger(modifier))fail('Invalid base reactor critical');
 const damageModifier=hull.class==='enormous'?Math.floor(marked/2):marked,total=roll+damageModifier+modifier;
 const loss=total<11?0:total<15?2:total<19?4:total<27?8:10;
 return {section:s.section,total,damageModifier,powerLoss:(previous.powerLoss??0)+loss,isolated:!!previous.isolated||roll===20,containmentBreach:!!previous.containmentBreach||total>=27,loss};
}
// Installed normal demand defines each zero-surplus source reactor's nominal
// supply. Any future base with printed extra power must supply an explicit
// section-level allocation; no invented division of a global rating.
export function basePowerNetwork({hull,systemPower,damage,reactors={},deactivated=[],extraDemand={},extraSupply={},surpriseTurn=null,shutdownReactors=[]}){
 validateStarbaseLayout(hull);
 if(!Array.isArray(shutdownReactors)||new Set(shutdownReactors).size!==shutdownReactors.length||shutdownReactors.some(id=>!systems(hull).some(s=>s.kind==='reactor'&&s.id===id)))fail('Invalid section reactor shutdown');
 if(shutdownReactors.length&&isWorthusSource(hull))fail('Independent shutdown unsupported for shared reactors');
 if(isWorthusSource(hull))return worthusPowerPlan({hull,systemPower,damage,reactors,deactivated,extraDemand,extraSupply,surpriseTurn});
 if(baseHasUnallocatedPrintedShortage(hull))fail('Printed section power allocation is unresolved; this base is development only');
 const sections=baseSections(hull);
 if(!Object.values(systemPower).every(n=>integer(n))||Object.keys(systemPower).some(id=>!systems(hull).some(s=>s.id===id)))fail('Invalid installed system power');
 if([...Object.keys(extraDemand),...Object.keys(extraSupply)].some(sec=>!sections.includes(sec))||![...Object.values(extraDemand),...Object.values(extraSupply)].every(n=>integer(n)))fail('Invalid section power allocation');
 if(Object.values(extraSupply).reduce((n,v)=>n+v,0)!==hull.extraPower)fail('Printed extra power requires explicit per-section allocation');
 const rows=sections.map(section=>{
  const list=systems(hull).filter(s=>s.section===section),r=list.find(s=>s.kind==='reactor'),e=reactors[r.id]??{},dead=list.some(s=>s.id===r.id&&(damage.tracks[s.id]?.marked??0)>=s.boxes);
  const intact=s=>(damage.tracks[s.id]?.marked??0)<systemDamageCapacity(hull,s),normal=list.reduce((n,s)=>n+(systemPower[s.id]??0),0);
  const demand=list.reduce((n,s)=>n+(intact(s)&&!deactivated.includes(s.id)?systemPower[s.id]??0:0),0)+(extraDemand[section]??0);
  const offline=shutdownReactors.includes(r.id);
  const supply=dead||offline?0:sectionalRecoverySupply(normal+(extraSupply[section]??0),e.powerLoss??0,surpriseTurn);
  const isolated=dead||offline||!!e.isolated||!!e.containmentBreach||!!e.powerLoss;
  return {section,reactorId:r.id,normal,supply,demand,isolated,destroyed:dead,balance:supply-demand};
 });
 const transferable=rows.filter(r=>!r.isolated),pool=transferable.reduce((n,r)=>n+r.balance,0);
 const shortage=rows.filter(r=>r.isolated).reduce((n,r)=>n+Math.max(0,-r.balance),0)+Math.max(0,-pool);
 return {sections:rows,pooledBalance:pool,shortage,valid:shortage===0};
}
export function validateBaseDeployment(h,speed,rotation=defaultBaseRotation(h)){
 if(!isStarbase(h))return;
 if(speed!==0||!baseRotationOptions(h).includes(rotation))fail('Base requires speed zero and a source-permitted scenario rotation direction');
}
export function rotateStarbase(h,ship,turn){
 if(!isStarbase(h))fail('Expected base');
 const rotation=ship.baseRotation??defaultBaseRotation(h);validateBaseDeployment(h,ship.speed,rotation);
 if(!integer(turn,1)||!integer(ship.facing)||ship.facing>5)fail('Invalid base orientation');
 if(ship.baseRotatedTurn===turn||rotation==='fixed')return {...ship};
 return {...ship,facing:(ship.facing+(rotation==='clockwise'?1:5))%6,baseRotatedTurn:turn};
}
export const stableStarbase=(h,unit)=>isStarbase(h)&&unit?.stable!==false;
export function baseBallisticLaunchRange(h,unit,profile){return stableStarbase(h,unit)?profile.maximumTravelRange:profile.maximumLaunchRange;}

// Extra power is consumed in the actual section owning the system.
export function baseSectionPowerDemand(hull,{ewPower=0,doubleMountPower={},tractorReserve={}}={}){
 const out={primary:ewPower};for(const [id,power] of [...Object.entries(doubleMountPower),...Object.entries(tractorReserve)]){const s=systems(hull).find(s=>s.id===id);if(!s||!integer(power))fail('Unknown section power consumer');out[s.section]=(out[s.section]??0)+power;}return out;
}
export function baseSensorStrength(hull,trial,destroyed=[],deactivated=[]){return systems(hull).filter(s=>s.kind==='sensor'&&!destroyed.includes(s.id)&&!deactivated.includes(s.id)).reduce((n,s)=>n+Math.max(0,(s.sensorStrength??s.iconValue??0)-(trial.condition?.effects?.baseSensorLoss?.[s.id]??0)),0);}

// A destroyed called side system reverts to random location in that side.
// Compendium PDF pp48,112,236: ordinary called shots may only hit exposed
// systems, primary weapons bearing on the attacker, or side thrusters on
// HCV/medium hulls. LCVs allow only weapons. Shadow systems are prohibited.
// Geometry is checked at declaration; this predicate also protects replay.
// Compendium printed p89: Lightning Cannons may be called from forward or
// the mounting side. Require a physical, source-reviewed Cannon track and
// explicit dual attachment; do not infer exposure from its firing arc.
export function lightningCalledAspects(h,s){
 if(h?.faction!=='Vorlon Empire'||s?.kind!=='weapon')return null;
 const m=h.weaponMounts?.find(m=>m.id===s.id);
 if(m?.weaponId!=='lightning-cannon'||m.arc?.verified!==true||m.section!==s.section||s.section!=='forward')return null;
 const a=m.attachedSections;
 if(!Array.isArray(a)||a.length!==2||!a.includes('forward')||!(a.includes('port')||a.includes('starboard')))return null;
 return [...a];
}
export function ordinaryCalledSystemEligible(h,s){
 if(!h||!s||s.kind==='structure'||isStarbase(h))return false;
 if(h.impulseDrive?.verified===true&&h.impulseDrive.thrusterIds.includes(s.id))return false;
 if(planetCrackerSystem(h,s.id))return false; // Compendium printed p89: no called shots at the beam.
 if(/^shadow(?:s)?-/i.test(h.id??'')||/shadow/i.test(h.faction??''))return false;
 // Preserve existing special Aegis exception. Nonstandard First One hulls
 // are left to their own reviewed rules instead of inferring exposed systems.
 if(s.kind==='aegis-sensor-pod'||lightningCalledAspects(h,s))return true;
 if(h.firstOne?.technology||h.firstOneTechnology||h.powerModel==='capacitor')return false;
 const lcv=['light_combat','light-combat-vessel','light_combat_vessel','lcv'].includes(h.class);
 if(lcv)return s.kind==='weapon';
 if(!['medium','heavy_combat','capital','enormous','osat','orbital_satellite'].includes(h.class))return false;
 if(s.section!=='primary')return ['forward','aft','port','starboard'].includes(s.section);
 if(s.kind==='weapon')return true;
 return s.kind==='thruster'&&['medium','heavy_combat'].includes(h.class)&&['port','starboard'].includes(ordinaryCalledSideThruster(s));
}
export function ordinaryCalledSideThruster(s){
 const side=s.thrustSection??s.section;
 if(side==='port'||side==='starboard')return side;
 return s.id==='port_thrust'?'port':s.id==='starboard_thrust'?'starboard':null;
}
// A primary weapon is an exception to the facing-side requirement, not a
// licence to target internal primary equipment after that weapon is lost.
export function baseCalledSystemLocation(hull,damage,calledShot,allowSurpriseStructure=false){
 if(!hull||!calledShot?.systemId)return null;
 const s=systems(hull).find(x=>x.id===calledShot.systemId&&baseSystemInSection(hull,x,calledShot.section));
 if(!s||s.kind==='structure'&&!allowSurpriseStructure||(!isStarbase(hull)&&s.kind!=='structure'&&!ordinaryCalledSystemEligible(hull,s))||(damage.tracks[s.id]?.marked??0)>=systemDamageCapacity(hull,s))return null;
 // The declaration uses the real SCS track section even for a side attack.
 // A lost forward block alone does not destroy a dual-attached Cannon.
 const lightning=lightningCalledAspects(hull,s);
 if(lightning?lightning.every(sec=>damage.sectionsLost?.includes(sec)):damage.sectionsLost?.includes(calledShot.section))return null;
 return {section:calledShot.section,token:s.id,systemId:s.id,candidates:[s.id],requiresChoice:false};
}

export function baseCalledSection(hull,damage,calledShot){
 if(!isStarbase(hull)||!calledShot)return null;
 if(calledShot.section==='primary'&&calledShot.systemId&&!baseCalledSystemLocation(hull,damage,calledShot))return null;
 return calledShot.section;
}
