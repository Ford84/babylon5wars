// Kitchen Sink §§10.18.14–10.18.14.1: integrated fighters remain
// linked to their original structure, not conventional hangar occupants.
// Strategic link endurance is scenario-defined; no pulse/hour conversion.
import {check,copy,integer} from './campaign-state.mjs';
import {isShadowFighter,bombAvailability,syncBombStructure,loseBombFighter} from './shadow-fighter-bombs.mjs';
const trial=x=>x.private_state.trial;
const terminal=['destroyed','lost','reabsorbed','disbanded'];
const isActiveFlight=f=>['deployed','escaped'].includes(f.status)&&!f.capturedBy&&!f.tractorHeld;
function lose(d,id){
 const r=loseBombFighter(d.shadowBombs,id);
 d.shadowBombs=r.ledger;d.tracks[r.ledger.structureId].marked=r.marked;
 if(r.carrierDestroyed)d.shipDestroyed=true;
}
export function settleShadowCampaignBombs(b,pulse,winner){
 const results=[],kept=[];
 const linked=(b.fighterFlights??[]).filter(f=>isShadowFighter(f)&&f.fighters.some(x=>x.shadowBombLink));
 for(const ship of b.ships){
  const d=trial(ship).condition.damage,ledger=d.shadowBombs;
  if(!ledger)continue;
  check(d.tracks[ledger.structureId],'Missing Fighter Bomb structure');
  d.shadowBombs=syncBombStructure(ledger,d.tracks[ledger.structureId].marked).ledger;
  const flights=linked.filter(f=>f.carrierId===ship.id),byLink=new Map();
  for(const f of flights)for(const x of f.fighters){check(typeof x.shadowBombLink==='string'&&!byLink.has(x.shadowBombLink),'Duplicate or missing linked fighter');byLink.set(x.shadowBombLink,{f,x});}
  for(const id of byLink.keys())check(d.shadowBombs.links.some(l=>l.id===id),'Unknown integrated fighter link');
  const survivors=new Map();
  for(const l of [...d.shadowBombs.links]){
   if(!['active','severed'].includes(l.status))continue;
   const entry=byLink.get(l.id),f=entry?.f,x=entry?.x;
   const stays=l.status==='active'&&!d.shipDestroyed&&x&&f.owner_id===ship.owner_id&&isActiveFlight(f)&&!x.destroyed&&!x.lost&&!x.droppedOut&&integer(x.damage)&&x.damage<12&&(f.status==='escaped'||winner===ship.owner_id||winner===null);
   if(stays){
    const fighter={...copy(x),campaignDetachedPulse:x.campaignDetachedPulse??pulse};
    check(integer(fighter.campaignDetachedPulse)&&fighter.campaignDetachedPulse<=pulse,'Invalid linked fighter age');
    const xs=survivors.get(f.id)??[];xs.push(fighter);survivors.set(f.id,xs);
    results.push({ownerId:ship.owner_id,craftId:f.id,slot:x.slot,kind:'fighter',disposition:'shadow-linked'});
   }else{
    lose(d,l.id);
    results.push({ownerId:ship.owner_id,craftId:f?.id??l.id,slot:x?.slot??1,kind:'fighter',disposition:'destroyed'});
   }
  }
  // If a loss destroyed the carrier, no remaining integrated fighter survives.
  if(d.shipDestroyed){
   for(const l of [...d.shadowBombs.links])if(['active','severed'].includes(l.status))lose(d,l.id);
   for(const r of results)if(r.disposition==='shadow-linked'&&flights.some(f=>f.id===r.craftId))r.disposition='destroyed';
  }else for(const f of flights)if(survivors.has(f.id))kept.push({...copy(f),fighters:survivors.get(f.id),status:'linked'});
  // All recovered links become reusable on the next tactical turn; preserve
  // spent/lost links and serial, compact only already-reabsorbed links.
  d.shadowBombs.links=d.shadowBombs.links.filter(l=>l.status!=='recovered');
 }
 for(const f of linked)if(!b.ships.some(u=>u.id===f.carrierId&&trial(u).condition.damage.shadowBombs))throw new RangeError('Integrated fighter has no original carrier');
 b.fighterFlights=(b.fighterFlights??[]).filter(f=>!linked.includes(f));
 b.campaignShadowFlights=kept;
 return results;
}
export function validateShadowCampaignCondition(p,u){
 const d=p.condition.damage,l=d.shadowBombs,fs=p.shadowFlights??[];
 check(Array.isArray(fs),'Invalid integrated fighter flight list');
 if(!l){check(fs.length===0,'Integrated fighters require a carrier ledger');return;}
 bombAvailability(l,p.sourceTurn);
 check(d.tracks[l.structureId]?.marked===l.destroyedCells.length,'Integrated fighter structure mismatch');
 const ids=new Set(),flights=new Set();
 for(const f of fs){
  check(isShadowFighter(f)&&f.status==='linked'&&f.carrierId===l.carrierId&&f.owner_id===u.ownerId&&!flights.has(f.id)&&Array.isArray(f.fighters)&&f.fighters.length>0&&f.fighters.length<=6,'Invalid saved integrated flight');
  flights.add(f.id);
  for(const x of f.fighters){check(!ids.has(x.shadowBombLink)&&l.links.some(v=>v.id===x.shadowBombLink&&v.status==='active')&&integer(x.campaignDetachedPulse)&&integer(x.damage)&&x.damage<12&&!x.destroyed&&!x.lost&&!x.droppedOut&&Array.isArray(x.shadowDiffuser?.tendrils)&&x.shadowDiffuser.tendrils.length===2&&x.shadowDiffuser.tendrils.every(n=>integer(n)&&n<=3),'Invalid linked fighter state');ids.add(x.shadowBombLink);}
 }
 check(l.links.filter(v=>v.status==='active').every(v=>ids.has(v.id)),'Missing surviving linked fighter');
}
export function restoreShadowCampaignCondition(b,ship,p){
 const old=p.condition.damage.shadowBombs;if(!old)return;
 const d=trial(ship).condition.damage;
 // Keep loss IDs/structure cells and serial. The next generated fighter
 // uses the new tactical carrier ID; historical link IDs stay stable.
 d.shadowBombs={...copy(old),carrierId:ship.id,links:old.links.filter(l=>l.status!=='recovered').map(l=>({...copy(l),launchedTurn:0}))};
 const fs=(p.shadowFlights??[]).map((f,i)=>({
  schemaVersion:1,flightType:f.flightType,kind:'fighter-flight',id:ship.id+'-integrated-'+(i+1),owner_id:ship.owner_id,carrierId:ship.id,label:f.label??'Shadow Integrated Fighters',status:'deployed',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:ship.speed,initiative:null,thrustUsed:0,jinking:0,launchedTurn:0,lastWeaponTurn:0,weaponHistory:{},movement:null,
  fighters:f.fighters.map(x=>{const n={...copy(x),shadowSevered:false,shadowDiffuser:{...copy(x.shadowDiffuser),dischargedTurn:0}};for(const k of ['lastDamagedTurn','lastWeaponTurn','lastDropoutTurn','recovery','shadowTelepathControl'])delete n[k];return n;})
 }));
 b.fighterFlights.push(...fs);
 bombAvailability(d.shadowBombs,1);
}
export function expireShadowCampaignLinks(u,pulse,limit){
 const p=u.condition,d=p?.condition?.damage;
 if(!d?.shadowBombs||!p.shadowFlights?.length)return {lost:0,destroyed:false};
 check(integer(limit,1),'Integrated fighter link endurance not configured');
 let lost=0;
 for(const f of p.shadowFlights)for(const x of [...f.fighters])if(pulse-x.campaignDetachedPulse>=limit){
  lose(d,x.shadowBombLink);f.fighters=f.fighters.filter(y=>y!==x);lost++;
 }
 if(d.shipDestroyed){for(const l of [...d.shadowBombs.links])if(l.status==='active'){lose(d,l.id);lost++;}p.shadowFlights=[];}
 else p.shadowFlights=p.shadowFlights.filter(f=>f.fighters.length);
 return {lost,destroyed:!!d.shipDestroyed};
}
