import {scopedDice} from './dice.mjs';
// One detected meteor at a time. No damage die is rolled until the owner
// chooses the reserved guns (including none). Pending state is replay-safe.
import {resolveMeteorSwarm,terrainEntries} from './terrain-hazards.mjs';
import {availableMeteorGuns,applyMeteorDefenceToStrike} from './terrain-meteor-defence.mjs';
import {applyTerrainShipDamage,applyTerrainSmallCraftDamage} from './terrain-hazard-damage.mjs';
import {eligibleFighterSlots} from './centauri-combat-data.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {officerModifiers,officerState} from './officer-rules.mjs';
import {movementHeading} from './movement-rules.mjs';
import {inDarkMatter} from './dark-matter-battle.mjs';
const small=u=>['fighter-flight','shuttle'].includes(u.kind);
const destroyed=u=>small(u)?u.status!=='deployed':u.private_state.trial.condition.damage.shipDestroyed;
const key=g=>g.mountId+':'+g.gun;
const record=(s,type,details)=>s.journal.push({type,turn:s.turn,phase:s.phase,...details});
function visibility(s,u){return inDarkMatter(s,u)||u.private_state?.trial?.chameleon?{visibleTo:[u.owner_id]}:{};}
// A meteor-filled hex gives one check, even if scenario zones overlap.
// Use the largest scenario modifier for that hex. In mixed terrain, other
// effects resolve first; then the meteor decision, then solid surface contact.
export function meteorTerrainEntries(hazards,path){
 const all=terrainEntries(hazards,path),out=[],meteors=new Map(),byId=new Map(hazards.map(h=>[h.id,h]));
 for(const entry of all){
  if(entry.hazardType!=='meteor-swarm'){out.push(entry);continue;}
  const previous=meteors.get(entry.step);
  if(!previous||(byId.get(entry.hazardId)?.classModifier??0)>(byId.get(previous.hazardId)?.classModifier??0))meteors.set(entry.step,entry);
 }
 return [...out,...meteors.values()].sort((a,b)=>a.step-b.step||Number(a.hazardType==='meteor-swarm')-Number(b.hazardType==='meteor-swarm'));
}
function guns(s,u){return small(u)?[]:availableMeteorGuns(u,terrainUnitProfile(u),s.turn);}
function finish(s,u,p){
 record(s,'terrain_hazard_resolved',{shipId:u.id,...p.entry,...(p.slot!==undefined?{fighterSlot:p.slot}:{}),roll:p.roll,...p.meteor,damage:p.results.reduce((n,x)=>n+x.damage,0),hits:p.results,...visibility(s,u)});
 if(s.meteorPending===p)delete s.meteorPending;
}
function hit(s,u,p,selected,die){
 const damageRoll=scopedDice(die,{actorId:u.owner_id,unitId:u.id,label:'Meteor Strike Damage'+(p.slot!==undefined?' · Fighter '+p.slot:''),formula:'1D10 + '+p.speed,...(visibility(s,u).visibleTo?{privateTo:u.owner_id}:{})})(10),rawDamage=p.speed+damageRoll;
 const defence=small(u)?{damage:rawDamage,interceptRating:0,gunIds:[]}:applyMeteorDefenceToStrike(u.private_state.trial,s.turn,rawDamage,selected);
 const damage=defence.damage;
 const result=small(u)?applyTerrainSmallCraftDamage({unit:u,damage,direction:p.incoming,die,turn:s.turn,slot:p.slot??null}):applyTerrainShipDamage({ship:u,damage,incoming:p.incoming,die});
 if(p.slot!==undefined&&result.trace?.some(x=>x.structureDamage>0)){const fighter=u.fighters.find(f=>f.slot===p.slot);if(fighter)fighter.lastDamagedTurn=s.turn;}
 const strike={damageRoll,rawDamage,damage,interceptRating:defence.interceptRating,defensiveGuns:defence.gunIds,...result};
 p.results.push(strike);
 record(s,'terrain_meteor_strike',{shipId:u.id,q:p.entry.q,r:p.entry.r,heading:p.heading,...(p.slot!==undefined?{fighterSlot:p.slot}:{}),damageRoll,rawDamage,damage,interceptRating:defence.interceptRating,intercepted:defence.gunIds.length>0,defensiveGunCount:defence.gunIds.length,...visibility(s,u)});
}
function advance(s,u,p,die){
 while(p.results.length<p.meteor.hits&&!destroyed(u)){
  if(guns(s,u).length){
   s.meteorSerial=(s.meteorSerial??0)+1;p.id='meteor-'+s.turn+'-'+s.meteorSerial;
   s.meteorPending=p;return false;
  }
  hit(s,u,p,[],die);
 }
 finish(s,u,p);return true;
}
export function startMeteorExposure(s,u,entry,hazard,die){
 const profile=terrainUnitProfile(u),t=u.private_state?.trial,speed=Math.abs(u.speed),heading=movementHeading({facing:u.facing,motionFacing:t?.movement?.state?.motionFacing??u.motionFacing,speed:u.speed});
 const relative=((heading-u.facing)%6+6)%6,incoming=relative===0?'forward':relative===3?'aft':relative<=2?'port':'starboard';
 const size=small(u)?(u.kind==='fighter-flight'?'fighter':'shuttle'):['heavy_combat','capital','enormous'].includes(profile.class)?profile.class:'medium';
 const expertHelmsman=!small(u)&&officerModifiers(profile,officerState(t,profile)).helmsman;
 // A flight is a movement counter, but each active fighter is an individual
 // unit for meteor exposure. Check the actual slot, never a random recipient.
 // No unverified expert-pilot roster is manufactured from client orders.
 const slots=u.kind==='fighter-flight'?eligibleFighterSlots(u).sort((a,b)=>a-b):[undefined];
 for(const slot of slots){
  if(slot!==undefined&&!eligibleFighterSlots(u).includes(slot))continue;
  const roll=scopedDice(die,{actorId:u.owner_id,unitId:u.id,label:'Meteor Swarm Check'+(slot!==undefined?' · Fighter '+slot:''),...(visibility(s,u).visibleTo?{privateTo:u.owner_id}:{})})(20);
  const meteor=resolveMeteorSwarm({roll,size,speed,profile,otherModifiers:hazard.classModifier??0,expertHelmsman});
  const p={actorId:u.owner_id,shipId:u.id,entry:{...entry},speed,heading,incoming,roll,meteor,results:[],turn:s.turn,...(slot!==undefined?{slot}:{})};
  if(!advance(s,u,p,die))return false;
 }
 return true;
}
export function meteorPendingView(s,viewerId){
 const p=s.meteorPending;if(!p)return null;
 if(viewerId!==p.actorId)return {waiting:true};
 const u=s.ships.find(x=>x.id===p.shipId);if(!u)return null;
 return {id:p.id,shipId:p.shipId,shipLabel:u.label,q:p.entry.q,r:p.entry.r,roll:p.roll,adjustedRoll:p.meteor.adjustedRoll,speed:p.speed,strike:p.results.length+1,total:p.meteor.hits,guns:guns(s,u).map(g=>({id:key(g),mountId:g.mountId,gun:g.gun,intercept:g.intercept}))};
}
export function resolveMeteorInterception(s,playerId,command,die){
 const p=s.meteorPending,u=s.ships.find(x=>x.id===p?.shipId);
 if(s.phase!=='movement'||!p||p.turn!==s.turn||p.actorId!==playerId||u?.owner_id!==playerId||command.type!=='meteor-intercept'||command.id!==p.id||!Array.isArray(command.guns)||new Set(command.guns).size!==command.guns.length)throw RangeError('Resolve the current meteor strike');
 const allowed=new Set(guns(s,u).map(key));
 if(command.guns.some(id=>!allowed.has(id)))throw RangeError('Choose only available reserved meteor guns');
 hit(s,u,p,command.guns,die);
 const complete=advance(s,u,p,die);
 return {ship:u,complete};
}
