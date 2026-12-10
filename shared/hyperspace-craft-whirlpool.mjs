// §12.5.9 Table 14: flight members roll individually. Keep actual airframes
// and slot IDs; use the existing partial-flight root/rejoin mechanism.
import {whirlpoolSingularity} from './hyperspace-hazards.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {eligibleFighterSlots,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {shuttleBoxes,applyShuttleVolleys,shuttleDamageState,applyShuttleDamageState} from './flyer-shuttle.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {scopedDice} from './dice.mjs';
const same=(a,b)=>a.q===b.q&&a.r===b.r,mod=n=>(n%6+6)%6;
const side=(facing,dir)=>{const r=mod(dir-facing);return r===0?'forward':r===3?'aft':r<=2?'port':'starboard';};
const record=(s,type,p)=>s.journal.push({turn:s.turn,phase:s.phase,type,...p});
export function resolveCraftWhirlpool(s,unit,from,die){
 const w=s.scenario?.hyperspaceWhirlpool;if(!w||!same(unit,w.centre)||unit.status!=='deployed')return null;
 const h=terrainUnitProfile(unit),flight=unit.kind==='fighter-flight';
 const direction=side(unit.facing,Array.from({length:6},(_,d)=>d).find(d=>same(advanceHex(from,d),w.centre))??movementHeading(unit));
 const template=structuredClone(unit),slots=flight?eligibleFighterSlots(unit):[null],groups=new Map(),events=[];
 for(const slot of slots){
  const fragment=structuredClone(template);
  if(flight)fragment.fighters=fragment.fighters.filter(x=>x.slot===slot);
  const member=flight?fragment.fighters[0]:null,quality=Number.isSafeInteger(member?.pilotQuality)&&member.pilotQuality>=0&&member.pilotQuality<=2?member.pilotQuality:0;
  const port=scopedDice(die,{actorId:unit.owner_id,unitId:unit.id,label:slot===null?'Hyperspace Whirlpool · Shuttle':'Hyperspace Whirlpool · Fighter '+slot});
  const roll=port(20),effect=whirlpoolSingularity({roll,size:flight?'light_fighter':'shuttle',speed:Math.abs(unit.speed),profile:h,pilotQuality:quality});
  const damageTrace=[];
  if(effect.outcome==='destroyed'){
   if(flight)Object.assign(member,{damage:h.structureBoxes,destroyed:true,pilot:'killed'});
   else {fragment.damage=shuttleBoxes(fragment);fragment.status='destroyed';}
  }else{
   // Fighters/shuttles have a single damage track (§5.5.4). For the extra
   // Primary hit, use a second standard volley at contact-side armour.
   for(const amount of [effect.sideDamage,effect.primaryDamage])if(amount){
    if(flight&&eligibleFighterSlots(fragment).length){const r=resolveFighterVolleys(fragment,{slot,direction,volleys:[amount],turn:s.turn,weaponOrigin:'younger-race'});Object.assign(fragment,r.flight);damageTrace.push(...r.results);}
    else if(!flight&&fragment.status==='deployed'){const r=applyShuttleVolleys(fragment,shuttleDamageState(fragment),{damage:amount});applyShuttleDamageState(fragment,r.state,s.turn);damageTrace.push(...r.trace);}
   }
   const surviving=flight?eligibleFighterSlots(fragment).length>0:fragment.status==='deployed';
   if(surviving){
    if(effect.outcome==='ride-edge')Object.assign(fragment,from);
    else if(effect.outcome==='expelled'){fragment.status='escaped';fragment.whirlpoolExpelled=true;}
    else if(effect.outcome==='flung'){
     const heading=port(6)-1,facing=port(6)-1,range=port(6)+1;
     let dest={...w.centre};for(let i=0;i<range;i++)dest=advanceHex(dest,heading);
     Object.assign(fragment,dest,{facing,motionFacing:heading,speed:Math.abs(fragment.speed)});
     if(fragment.movement)Object.assign(fragment.movement,{remaining:0,started:true,extendedTurn:null});
     if(!boardContains(MAP_PRESETS[s.mapPreset],fragment))fragment.status='escaped';
    }
   }else fragment.status='destroyed';
  }
  if(flight&&fragment.fighters.every(f=>f.destroyed))fragment.status='destroyed';
  if(fragment.status!=='deployed'&&fragment.movement)fragment.movement.remaining=0;
  const k=JSON.stringify([fragment.status,fragment.q,fragment.r,fragment.facing,fragment.motionFacing,fragment.speed,fragment.movement?.remaining,!!fragment.whirlpoolExpelled]);
  const existing=groups.get(k);
  if(existing&&flight)existing.fighters.push(...fragment.fighters);else groups.set(k,fragment);
  events.push({slot,roll,...effect,direction,damageTrace,to:{q:fragment.q,r:fragment.r},status:fragment.status});
 }
 if(!events.length)return null;
 if(!flight){Object.assign(unit,[...groups.values()][0]);}
 else{
  // Keep inactive airframes with the first fragment, not in a fresh active
  // unit. Original ID stays with an active fragment if one survives.
  const parts=[...groups.values()].sort((a,b)=>Number(b.status==='deployed')-Number(a.status==='deployed'));
  parts[0].fighters.push(...template.fighters.filter(f=>!slots.includes(f.slot)));
  const root=template.partialFlightRoot??template.id,ids=[];
  for(let i=0;i<parts.length;i++){
   const p=parts[i];p.fighters.sort((a,b)=>a.slot-b.slot);
   if(parts.length>1)p.partialFlightRoot=root;
   if(i===0){Object.assign(unit,p);continue;}
   let n=1,id;do{id=template.id+'-whirlpool-'+s.turn+'-'+n++;}while(s.fighterFlights.some(x=>x.id===id));
   p.id=id;p.label=template.label+' · Fragment '+i;s.fighterFlights.push(p);ids.push(id);
   if(s.unitLocks?.[template.id]){s.unitLocks[id]=true;}
  }
  if(ids.length&&s.unitMoveOrder){const index=s.unitMoveOrder.indexOf(template.id);if(index>=0)s.unitMoveOrder.splice(index+1,0,...ids);}
 }
 record(s,'hyperspace_whirlpool_craft',{shipId:unit.id,hazardId:w.id,members:events});
 return events;
}
