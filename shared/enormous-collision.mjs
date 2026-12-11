import {phaseCanRam} from './shadow-phasing.mjs';
// Compendium PDF pp115,144–146; Kitchen Sink 9.3 and 10.4.2–10.4.6.
// Compulsory enormous-unit collisions are separate from optional deliberate
// ramming. Record every entered hex, then resolve before weapons fire.
import {hullProfile} from './hull-registry.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {advanceHex} from './movement-rules.mjs';
import {isStarbase,baseBearingSections,systemDamageCapacity} from './starbase-rules.mjs';
import {projectTrial} from './ship-condition.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
import {shuttleBoxes,applyShuttleDamageState} from './flyer-shuttle.mjs';
import {applyVorchanStandardVolley,vorchanHitToken} from './vorchan-damage.mjs';
import {scopedDice} from './dice.mjs';
const fail=m=>{throw new RangeError(m)};
const trial=u=>u?.private_state?.trial;
const hull=u=>hullProfile(trial(u)?.libraryId??u?.public_state?.libraryId);
const huge=u=>hull(u)?.class==='enormous';
const fighter=u=>u?.kind==='fighter-flight';
const craft=u=>fighter(u)||['shuttle','combat-flyer'].includes(u?.kind);
const same=(a,b)=>a&&b&&a.q===b.q&&a.r===b.r;
const live=u=>u&&!u.withdrawn&&(trial(u)?!trial(u).condition?.damage?.shipDestroyed:u.status==='deployed');
const units=s=>[...s.ships,...activeSmallCraft(s)];
const get=(s,id)=>[...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[])].find(u=>u.id===id);
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const geo=u=>({id:u.id,label:u.label??u.id,owner_id:u.owner_id,q:u.q,r:u.r,facing:u.facing,speed:u.speed??0,kind:u.kind??'ship',jinking:u.jinking??0,public_state:{libraryId:hull(u)?.id,rolled:!!(trial(u)?.movement?.state?.rolled??u.public_state?.rolled)}});
const speed=u=>Math.abs(u.speed??0);
const tier=u=>huge(u)?4:hull(u)?.class==='capital'?3:craft(u)?0:1;
export function collisionAttemptModifier(attacker,target){
 const n=speed(target);
 return (tier(target)===3&&tier(attacker)<3&&!craft(attacker)?2:0)+(craft(attacker)&&!craft(target)?4:0)+(huge(attacker)?6:0)+(huge(target)?6:0)+(n===0?5:n===1?3:n<=3?2:n<=5?1:-Math.ceil((n-5)/5))-(tier(attacker)===3&&tier(target)<3&&!craft(target)?2:0)-(attacker.jinking??0)-(target.jinking??0);
}
export function collisionRammingFactor(u,slot=null){
 if(fighter(u)){const f=u.fighters.find(x=>x.slot===slot),d=fighterFlightData(u.flightType);if(!f||!Number.isSafeInteger(d?.rammingFactor))fail('Missing printed fighter ramming factor');return Math.max(0,d.rammingFactor-f.damage);}
 if(craft(u)){const cap=shuttleBoxes(u),armour=u.stats?.armour??0;return Math.max(0,cap+armour-(u.damage??0));}
 const h=hull(u),d=trial(u)?.condition?.damage;
 if(!h||!Number.isSafeInteger(h.rammingFactor))fail('Missing printed ship ramming factor');
 const blocks=h.scs.systems.filter(x=>x.kind==='structure'),lost=blocks.filter(x=>(d?.tracks?.[x.id]?.marked??0)>=systemDamageCapacity(h,x)).length;
 return Math.round(h.rammingFactor*(blocks.length-lost)/blocks.length);
}
export function collisionDamage(roll,modifier,factorA,factorB){
 if(!Number.isInteger(roll)||roll<1||roll>20||!Number.isInteger(modifier)||![factorA,factorB].every(n=>Number.isSafeInteger(n)&&n>=0))fail('Invalid ramming result');
 const total=roll+modifier,p=total<=6?.25:total<=12?.5:total<=16?.75:1;
 return {roll,modifier,total,fraction:p,attackerDamage:Math.ceil(factorB*p),targetDamage:Math.ceil(factorA*p)};
}
export function noteEnormousEntry(s,before,after,occupants=units(s)){
 if(same(before,after))return;
 if(s.collisionEntryTurn!==s.turn){s.collisionEntryTurn=s.turn;s.collisionEntries=[];}
 // An enormous unit moving through a smaller one only causes a check if
 // the smaller unit did not subsequently leave that contact hex.
 for(const e of s.collisionEntries)if(e.deferred&&e.b.id===after.id&&same(e.b,before))e.cancelled=true;
 if(!live(after))return;
 for(const other of occupants){
  if(other.id===after.id||!live(other)||!same(after,other)||!huge(after)&&!huge(other)||!phaseCanRam(after,other,s.turn))continue;
  const a=geo(after),b=geo(other);
  const prior=geo(before),frontFirst=same(advanceHex(prior,a.facing),a);
  const order=s.unitMoveOrder??[],ai=order.indexOf(a.id),bi=order.indexOf(b.id);
  const initiative=ai>=0&&(bi<0||ai>bi);
  const headToHead=frontFirst&&same(advanceHex(b,b.facing),prior);
  const e={id:JSON.stringify(['enormous-collision',s.turn,s.collisionEntries.length,a.id,b.id]),a,b,prior,frontFirst,initiative,headToHead,automatic:huge(after)&&huge(other),deferred:huge(after)&&!huge(other)};
  s.collisionEntries.push(e);record(s,'enormous_collision_contact',{id:e.id,attackerId:a.id,targetId:b.id,hex:{q:a.q,r:a.r},deferred:e.deferred,automatic:e.automatic});
 }
}
// The geometry remains the actual contact, even if a smaller ship moved
// through the hex and has since completed movement elsewhere.
function requests(event,a,b,turn,journal){
 let i=0;
 const ask=(stage,owner,choices=[],details={})=>{
  const pending={id:event.id,stage,actorId:owner,choices,attackerLabel:event.a.label,targetLabel:event.b.label,...details};
  const e=journal[i++];if(!e)throw {collisionPending:pending};
  if(e.stage!==stage||e.actorId!==owner||choices.length&&!choices.includes(e.value)||!choices.length&&(!Number.isInteger(e.value)||e.value<1||e.value>20))fail('Invalid collision replay decision');
  return e.value;
 };
 const slots=u=>fighter(u)?fighterFlightStatus(u).activeSlots:[null];
 const aSlots=slots(a),bSlots=slots(b),trace=[];
 let ad=trial(a)?structuredClone(trial(a).condition.damage):null,bd=trial(b)?structuredClone(trial(b).condition.damage):null;
 const killedA=[],killedB=[];
 const shape=(u,g)=>({...g,public_state:{...g.public_state,libraryId:hull(u)?.id}});
 const ag=shape(a,event.prior),bg=shape(b,event.b);
 const damageShip=(u,state,sourceGeom,targetGeom,amount)=>{
  if(!amount||state.shipDestroyed)return state;
  const h=hull(u),aspect=facingDirections(sourceGeom,targetGeom);
  const incoming=aspect.requiresChoice?ask('aspect',u.owner_id,aspect.choices,{recipient:u.label}):aspect.direction;
  let section=null;
  if(isStarbase(h)){const choices=baseBearingSections(h,aspect.relative);section=choices.length===1?choices[0]:ask('section',u.owner_id,choices,{recipient:u.label});}
  else if(!h.hitCharts[incoming]&&h.hitCharts.forward&&h.hitCharts.aft&&['port','starboard'].includes(incoming)){
   const relative=aspect.relative;section=Math.abs(relative-90)>1e-8&&Math.abs(relative-270)>1e-8?(relative<90||relative>270?'forward':'aft'):ask('section',u.owner_id,['forward','aft'],{recipient:u.label});
  }
  const armourPaid=[];
  for(let offset=0;offset<amount&&!state.shipDestroyed;offset+=10){
   const n=Math.min(10,amount-offset),locationRoll=ask('location',u.owner_id,[],{recipient:u.label,amount:n});
   let primaryRoll=null;
   const hit=vorchanHitToken({incoming,locationRoll,sideChoice:section,libraryId:h.id,baseBearing:aspect.relative});
   if(hit.choiceType==='primaryRoll'||!hit.requiresChoice&&state.sectionsLost?.includes(hit.section))primaryRoll=ask('primary',u.owner_id,[],{recipient:u.label,amount:n});
   const args={state,attacker:sourceGeom,target:targetGeom,incoming,locationRoll,primaryRoll,sideChoice:section,damage:n,armourPaid};
   let result=applyVorchanStandardVolley(args);
   if(result.requiresChoice&&result.choiceType==='system')result=applyVorchanStandardVolley({...args,systemChoice:ask('system',u.owner_id,result.choices,{recipient:u.label,amount:n})});
   if(result.requiresChoice)fail('Unresolved collision location '+result.choiceType);
   state=result.state;armourPaid.push(...result.trace.map(x=>x.systemId));trace.push(...result.trace.map(x=>({...x,targetId:u.id,collision:true})));
  }
  return state;
 };
 const attemptModifier=collisionAttemptModifier({...a,...event.a},{...b,...event.b});
 const factor=(u,state,slot)=>collisionRammingFactor(state?{...u,private_state:{trial:{...trial(u),condition:{...trial(u).condition,damage:state}}}}:u,slot);
 try{
  // One ship can collide with a flight, but each fighter checks separately.
  for(const as of aSlots)for(const bs of bSlots){
   if(ad?.shipDestroyed||bd?.shipDestroyed)break;
   const roll=event.automatic?null:ask('attempt',a.owner_id,[],{fighterSlot:as??bs,modifier:attemptModifier,threshold:13});
   if(roll!==null&&roll+attemptModifier<13){trace.push({attackerId:a.id,targetId:b.id,fighterSlot:as??bs,roll,modifier:attemptModifier,hit:false});continue;}
   const result=collisionDamage(ask('severity',a.owner_id,[],{fighterSlot:as??bs}),Number(event.frontFirst&&event.initiative)+Number(event.headToHead)+Number(craft(a)),factor(a,ad,as),factor(b,bd,bs));
   trace.push({attackerId:a.id,targetId:b.id,fighterSlot:as??bs,attemptRoll:roll,automatic:event.automatic,hit:true,...result});
   // Both damage amounts are calculated before either recipient is damaged.
   if(ad)ad=damageShip(a,ad,bg,ag,result.attackerDamage);else killedA.push(as);
   if(bd)bd=damageShip(b,bd,ag,bg,result.targetDamage);else killedB.push(bs);
  }
 }catch(e){if(e?.collisionPending)return {complete:false,pending:e.collisionPending,trace};throw e;}
 if(i!==journal.length)fail('Unused collision decisions');
 return {complete:true,ad,bd,killedA,killedB,trace};
}
export function startEnormousCollisions(s){
 if(s.collisionResolvedTurn===s.turn)return false;
 if(!s.collisionQueue)s.collisionQueue=(s.collisionEntryTurn===s.turn?s.collisionEntries??[]:[]).filter(e=>!e.cancelled).map(e=>({...e,journal:[]}));
 while(s.collisionQueue.length){
  const e=s.collisionQueue[0],a=get(s,e.a.id),b=get(s,e.b.id);
  if(!a||!b||trial(a)?.condition.damage.shipDestroyed||trial(b)?.condition.damage.shipDestroyed||fighter(a)&&!fighterFlightStatus(a).activeCount||fighter(b)&&!fighterFlightStatus(b).activeCount||craft(a)&&!fighter(a)&&a.damage>=shuttleBoxes(a)||craft(b)&&!fighter(b)&&b.damage>=shuttleBoxes(b)){s.collisionQueue.shift();continue;}
  const result=requests(e,a,b,s.turn,e.journal);
  if(!result.complete){s.collisionPending=result.pending;return true;}
  const apply=(u,d,dead)=>{
   if(d){trial(u).condition.damage=d;u.private_state.trial=projectTrial(trial(u),s.turn);}
   else if(fighter(u)){const boxes=fighterFlightData(u.flightType).structureBoxes;for(const f of u.fighters)if(dead.includes(f.slot)){f.damage=boxes;f.destroyed=true;f.lastDamagedTurn=s.turn;}if(fighterFlightStatus(u).eliminated)u.status='destroyed';}
   else if(dead.length)applyShuttleDamageState(u,{shipDestroyed:true,shuttleDamage:shuttleBoxes(u)},s.turn);
  };
  apply(a,result.ad,result.killedA);apply(b,result.bd,result.killedB);
  record(s,'enormous_collision_resolved',{id:e.id,attackerId:a.id,targetId:b.id,trace:result.trace});s.collisionQueue.shift();
 }
 s.collisionPending=null;s.collisionQueue=null;s.collisionResolvedTurn=s.turn;return false;
}
export function advanceEnormousCollision(s,playerId,command,die){
 const p=s.collisionPending;
 if(!p||command.type!=='collision-action'||command.id!==p.id||command.stage!==p.stage||p.actorId!==playerId)fail('Resolve current compulsory collision');
 const value=p.choices.length?command.value:scopedDice(die,{actorId:playerId,attackId:p.id,label:'Collision '+p.stage,unitId:s.collisionQueue[0].a.id,targetId:s.collisionQueue[0].b.id})(20);
 if(p.choices.length&&!p.choices.includes(value))fail('Choose an eligible collision location');
 s.collisionQueue[0].journal.push({stage:p.stage,actorId:playerId,value});
 return !startEnormousCollisions(s);
}
