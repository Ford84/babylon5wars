// AoG Compendium PDF pp74–75,104,109. Server-side phase primitives.
// No client dice or weapon statistics. Do not expose committed hexes in public views.
import ENERGY_MINE from './weapons/energy-mine.mjs';
import PULSAR_MINE from './weapons/pulsar-mine.mjs';
import {ballisticDistance} from './ballistic-weapons.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const hex=h=>h&&Number.isSafeInteger(h.q)&&Number.isSafeInteger(h.r);
const coord=h=>({q:h.q,r:h.r});
export function commitEnergyMine({source,mountId,turn,target,ready,geometry,maximumRange=ENERGY_MINE.maximumRange,damageLoss=0}){
 check(source?.id&&source.owner_id&&hex(source)&&hex(target)&&typeof mountId==='string'&&mountId&&int(turn,1,Number.MAX_SAFE_INTEGER),'Invalid mine identity or hex');
 check(int(maximumRange,1,ENERGY_MINE.maximumRange)&&int(damageLoss,0,Number.MAX_SAFE_INTEGER),'Invalid mine critical state');
 const range=ballisticDistance(source,target);
 check(ready===true&&range>=ENERGY_MINE.minimumRange&&range<=maximumRange,'Energy mine unavailable or outside range');
 check(geometry?.arcAllowed===true&&geometry?.losClear===true&&geometry?.onBoard===true,'Mine launch geometry not verified');
 return {id:JSON.stringify(['energy-mine',turn,source.id,mountId]),turn,sourceId:source.id,ownerId:source.owner_id,mountId,origin:coord(source),target:coord(target),revealed:false,stage:'hit',weaponId:ENERGY_MINE.id,proximity:true,count:1,name:ENERGY_MINE.name,damageLoss,maximumRange,launchFacing:source.facing??0};
}
export function energyMinePublicView(mine){
 return {weaponId:ENERGY_MINE.id,proximity:true,name:ENERGY_MINE.name,count:1,cancelled:!!mine.cancelled,resolved:!!mine.resolved,id:mine.id,turn:mine.turn,sourceId:mine.sourceId,ownerId:mine.ownerId,mountId:mine.mountId,origin:coord(mine.origin),revealed:mine.revealed,stage:mine.stage,...(mine.revealed?{target:coord(mine.target),hitRoll:mine.hitRoll,...(mine.scatterRoll!==undefined?{scatterRoll:mine.scatterRoll}:{}),...(mine.scatterDistance!==undefined?{scatterDistance:mine.scatterDistance}:{}),...(mine.impact!==undefined?{impact:mine.impact}: {})}: {})};
}
// The supplied die is the server's authoritative/manual dice port. Resolve one
// step per invocation and persist it before proceeding; no reroll after impact.
export function advanceEnergyMine(mine,die,directions){
 check(mine.stage!=='complete','Mine already resolved');
 const m=structuredClone(mine),roll=(s)=>{const n=die(s);check(int(n,1,s),'Invalid mine die');return n;};
 if(m.stage==='hit'){m.revealed=true;m.hitRoll=roll(20);if(m.hitRoll<=ENERGY_MINE.baseHitNumber){m.impact={kind:'hit',hex:coord(m.target)};m.stage='complete';}else m.stage='scatter';}
 else if(m.stage==='scatter'){m.scatterRoll=roll(10);if(m.scatterRoll>=7){m.impact={kind:'fizzle',hex:null};m.stage='complete';}else m.stage='distance';}
 else if(m.stage==='distance'){
  check(Array.isArray(directions)&&directions.length===6&&new Set(directions.map(x=>x.q+','+x.r)).size===6&&directions.every(x=>ballisticDistance({q:0,r:0},x)===1),'Require six map-top clockwise directions');
  m.scatterDistance=roll(5);const distance=Math.min(m.scatterDistance,ballisticDistance(m.origin,m.target)),d=directions[m.scatterRoll-1];
  m.impact={kind:'scatter',hex:{q:m.target.q+d.q*distance,r:m.target.r+d.r*distance},distance,direction:m.scatterRoll};m.stage='complete';
 }else throw new RangeError('Invalid mine stage');
 return m;
}
export function energyMineDamagePlan(mine,units){
 check(mine.stage==='complete','Resolve mine before damage');if(!mine.impact.hex)return [];
 return units.filter(u=>hex(u)&&!u.destroyed&&!u.withdrawn&&!['destroyed','escaped','aboard','lost'].includes(u.status)&&ballisticDistance(u,mine.impact.hex)<=1).map(u=>{
  const distance=ballisticDistance(u,mine.impact.hex),damage=Math.round(Math.max(0,(distance?ENERGY_MINE.adjacentDamage:ENERGY_MINE.centreDamage)-(mine.damageLoss??0))/(u.enormous?2:1));
  return {targetId:u.id,damage,mode:'Flash',collateral:false,eachFighter:u.kind==='fighter-flight',directionFrom:coord(distance?mine.impact.hex:mine.origin)};
 });
}
// One per-mount ledger. Caller supplies surviving individual slot IDs and
// the verified defensive aspect from the actual craft movement step.
export function pulsarOpportunity({source,target,mountId,turn,ledger,activeSlots,stage,powered,rangeLoss=0,damageLoss=0}){
 check(int(turn,1,Number.MAX_SAFE_INTEGER)&&source?.owner_id&&target?.owner_id&&mountId,'Invalid pulsar opportunity');
 check(int(rangeLoss,0,Number.MAX_SAFE_INTEGER)&&int(damageLoss,0,Number.MAX_SAFE_INTEGER),'Invalid Pulsar Mine critical state');
 let maximumRange=PULSAR_MINE.maximumRange;for(let i=0;i<rangeLoss;i++)maximumRange=Math.round(maximumRange*.8);
 const old=ledger?.turn===turn?ledger:{turn,engaged:0,attacked:[]};
 check(int(old.engaged,0,PULSAR_MINE.maxTargetsPerTurn)&&Array.isArray(old.attacked),'Invalid pulsar ledger');
 if(stage!=='craft-movement'||!powered||source.owner_id===target.owner_id||!['fighter-flight','shuttle','combat-flyer'].includes(target.kind)||target.status!=='deployed'||old.attacked.includes(target.id)||ballisticDistance(source,target)>maximumRange||old.engaged===18)return null;
 const slots=target.kind==='fighter-flight'?activeSlots:['craft'];
 check(Array.isArray(slots)&&slots.length<=6&&new Set(slots).size===slots.length,'Invalid active slots');
 if(!slots.length)return null;
 const count=Math.min(slots.length,18-old.engaged);
 return {turn,mountId,sourceId:source.id,actorId:source.owner_id,targetId:target.id,defenderId:target.owner_id,slots:[...slots],count,requiresDefenderSelection:count<slots.length,ledger:structuredClone(old),kind:target.kind,damageLoss};
}
export function resolvePulsarOpportunity({opportunity:o,selectedSlots,defence,die}){
 check(o&&Array.isArray(selectedSlots)&&selectedSlots.length===o.count&&new Set(selectedSlots).size===selectedSlots.length&&selectedSlots.every(x=>o.slots.includes(x))&&int(defence,0,100),'Invalid pulsar allocation');
 const roll=die(20);check(int(roll,1,20),'Invalid pulsar roll');
 const targetNumber=defence+PULSAR_MINE.fireControl[2],margin=targetNumber-roll;
 const sixths=margin>=7?6:margin>=5?5:margin>=3?4:margin>=0?3:margin>=-2?2:margin>=-4?1:0;
 const hits=o.kind==='fighter-flight'?Math.floor(o.count*sixths/6+.5):margin>=0?1:0;
 return {roll,targetNumber,margin,hits,damagePerHit:Math.max(0,PULSAR_MINE.fixedDamage-(o.damageLoss??0)),eligibleHitSlots:[...selectedSlots],ledger:{turn:o.turn,engaged:o.ledger.engaged+o.count,attacked:[...o.ledger.attacked,o.targetId]}};
}
