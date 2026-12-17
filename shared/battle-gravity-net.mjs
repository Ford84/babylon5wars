import {forcedUnitAvailable,forcedStep,offerForcedJump} from './forced-jump-entry.mjs';
import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {stableStarbase} from './starbase-rules.mjs';
import {activeWeaponBehaviourRoute} from './weapon-behaviours.mjs';
// 2E Compendium p.93; Kitchen Sink §8.8.2 and Appendix A p.286.
// Weapon-Based Movement: after normal movement and before combat pivots.
import {hullProfile} from './hull-registry.mjs';
import {liveShip,recordBattleEvent as record} from './battle-state-access.mjs';
import {projectTrial,effectiveCondition} from './ship-condition.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from './small-craft-state.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {checkMountArc,physicalMountArc,facingDirections,lineOfSight,vorchanTargetingPreview,resolveToHit} from './weapon-targeting.mjs';
import {shieldSelectionForAttack} from './advanced-defences.mjs';
import {elintAttackEffects} from './elint.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {rollDice} from './dice.mjs';
import {refreshPods} from './breaching-pod-battle.mjs';
import {gravityNetEligible,gravityNetDistance,gravityNetReachable,gravityNetGroups,gravityNetContest,applyGravityNetPosition} from './gravity-net-rules.mjs';
const require=(ok,message)=>{if(!ok)throw new RangeError(message);};
const trial=x=>x.private_state.trial;
const pos=x=>({q:x.q,r:x.r});
const same=(a,b)=>a.q===b.q&&a.r===b.r;
const idOf=(s,m)=>JSON.stringify([s,m]);
const shotKey=o=>idOf(o.sourceId,o.mountId);
const hullOf=u=>hullProfile(u.public_state?.libraryId??u.private_state?.trial?.libraryId);
const stableOrder=(a,b)=>String(a).localeCompare(String(b));
const obstacles=s=>s.blockingHexes??[];
const linked=(s,id)=>[...(s.tractorLinks??[]),...(s.grappleLinks??[])].some(x=>x.sourceId===id||x.targetId===id);
function defaultUnits(s){
 const rows=[...s.ships.filter(x=>liveShip(x,s.turn)).map(x=>({...x,private_state:{trial:projectTrial(trial(x),s.turn)}})),...(s.operations?[...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)]:[])];
 return rows.map(x=>{
  const hull=hullOf(x),fighter=x.kind==='fighter-flight',shuttle=x.kind==='shuttle';
  const carrier=shuttle?s.ships.find(u=>u.id===x.carrierId):null,carrierHull=carrier?hullOf(carrier):null;
  const special=fighter?fighterFlightData(x.flightType).specialRules:x.stats;
  return {...x,libraryId:x.public_state?.libraryId,hullClass:fighter?'fighter':shuttle?'shuttle':hull?.class,
   graviticDrive:!!(hull?.graviticDrive||special?.graviticDrive||carrierHull?.faction==='Minbari'),
   magnetoGraviticDrive:!!(hull?.magnetoGraviticDrive||special?.magnetoGraviticDrive),
   stable:stableStarbase(hull,x)||hull?.class==='base'&&x.stable!==false||x.stable===true,
   sameHexPrevious:s.approaches?.[x.id]??{}};
 });
}
function defaultPreview(s,source,target,mount,direction,shieldId,units){
 const t=trial(source),e=effectiveCondition(t,s.turn);
 const attackerEW=t.ewAllocation?.offensive?.[target.kind==='shuttle'?target.carrierId+'-shuttle-flight':target.id]??0;
 const targetEW=['fighter-flight','shuttle'].includes(target.kind)?0:trial(target).ewAllocation?.defensive??0;
 const args={shooter:source,target,mountId:mount.id,mode:'Special',turn:s.turn,defenderDirection:direction,selectedShieldId:shieldId,
  sameHexPrevious:source.sameHexPrevious?.[target.id]??null,blockingHexes:obstacles(s),units,verifiedTerrain:true,
  rangePenaltyAdjustment:e.weapons?.[mount.id]?.rangeLoss??0,attackerOffensiveEW:attackerEW,targetDefensiveEW:targetEW,
  otherModifiers:e.fireModifier?[{value:e.fireModifier,verified:true,reason:'Ship condition and manoeuvres'}]:[]};
 const p=vorchanTargetingPreview(args);
 const elint=elintAttackEffects({shooter:source,target,units,initial:s.ewSnapshot??units,disruptions:s.elintDisruptions??[],baseDefence:p.breakdown.baseDefence??0});
 return vorchanTargetingPreview({...args,attackerOffensiveEW:elint.ownOffensive,elintOffensive:elint.offensive,elintDefensive:elint.defensive,disruptedEW:elint.disrupted});
}
export function createGravityNetBattle({units=defaultUnits,hull=hullOf,readiness=weaponReadiness,preview=defaultPreview,aspect=facingDirections,shield=shieldSelectionForAttack,arc=checkMountArc,pathArc=physicalMountArc,los=lineOfSight,afterMove=refreshPods}={}){
 function options(s,owner){
  const all=units(s),out=[];
  for(const source of all.filter(x=>x.owner_id===owner&&!['shuttle','fighter-flight'].includes(x.kind))){
   const h=hull(source);if(!h)continue;
   for(const mount of h.weaponMounts.filter(m=>activeWeaponBehaviourRoute('forced-movement',m.weaponId,'ship'))){
    if(!readiness({trial:trial(source),mountId:mount.id,turn:s.turn,gun:1,mode:'Special'}).ready)continue;
    const targets=all.filter(target=>{
     // Linked bodies require separate mass/link adjudication; do not split them.
     if(!npcAttackAllowed(s,owner,target.owner_id)||!gravityNetEligible(source,target)||target.gravityNetTurn===s.turn||linked(s,target.id)||target.podAttachment)return false;
     const a=arc({shooter:source,target,arc:mount.arc,sameHexPrevious:source.sameHexPrevious?.[target.id]});
     if(!a.allowed||!los({shooter:source,target,blockingHexes:obstacles(s),units:all}).clear)return false;
     const d=aspect(source,target);return !!(d.direction||d.choices?.length);
    }).map(t=>({id:t.id,label:t.label??t.id,ownerId:t.owner_id,q:t.q,r:t.r}));
    if(targets.length)out.push({sourceId:source.id,sourceLabel:source.label??source.id,mountId:mount.id,mountNumber:mount.mountNumber,targets});
   }
  }
  return out.sort((a,b)=>stableOrder(shotKey(a),shotKey(b)));
 }
 function start(s){
  if(s.gravityNet?.turn===s.turn)return false;
  const candidates=[...new Set(s.ships.filter(x=>hull(x)?.weaponMounts.some(m=>activeWeaponBehaviourRoute('forced-movement',m.weaponId,'ship'))).map(x=>x.owner_id))].sort(stableOrder);
  const owners=candidates.filter(id=>options(s,id).length);
  if(!owners.length)return false;
  s.gravityNet={turn:s.turn,stage:'orders',owners,orders:{},hits:[],shots:[],shotIndex:0,aspects:{},shields:{},moves:[],pending:null};
  return true;
 }
 function actors(s){
  const g=s.gravityNet;if(!g||g.turn!==s.turn||g.stage==='done')return [];
  return g.stage==='orders'?g.owners.filter(id=>!Object.hasOwn(g.orders,id)):g.pending?[g.pending.actorId]:[];
 }
 function view(s,id){
  const g=s.gravityNet;
  if(s.phase!=='weapon_movement'||g?.turn!==s.turn)return null;
  const p=g.pending;
  return {stage:g.stage,options:g.stage==='orders'&&actors(s).includes(id)?options(s,id):[],
   pending:p?.actorId===id?{...p,...(p.choices?{choices:p.choices.map(c=>typeof c==='object'&&Object.hasOwn(c,'q')?pos(c):c)}:{})}:null};
 }
 function dice(die,sides,actorId,unitId,targetId,label,formula){
  return rollDice(die,sides,1,{actorId,unitId,targetId,label,formula:formula??'1D'+sides})[0];
 }
 function find(s,id){return [...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[])].find(x=>x.id===id);}
 function advance(s,die){
  const g=s.gravityNet,all=units(s),byId=new Map(all.map(x=>[x.id,x]));
  if(g.stage==='hits'){
   while(g.shotIndex<g.shots.length){
    const o=g.shots[g.shotIndex],source=byId.get(o.sourceId),target=byId.get(o.targetId),mount=hull(source).weaponMounts.find(m=>m.id===o.mountId);
    const pair=idOf(source.id,target.id),d=aspect(source,target);
    if(d.requiresChoice&&!Object.hasOwn(g.aspects,pair)){
     g.pending={kind:'aspect',actorId:target.owner_id,sourceId:source.id,targetId:target.id,key:pair,choices:d.choices};return false;
    }
    const sh=shield({attacker:source,target,turn:s.turn}),sk=shotKey(o);
    if(sh.requiresChoice&&!Object.hasOwn(g.shields,sk)){
     g.pending={kind:'shield',actorId:target.owner_id,sourceId:source.id,targetId:target.id,key:sk,choices:sh.choices.map(c=>c.id)};return false;
    }
    const p=preview(s,source,target,mount,g.aspects[pair],g.shields[sk],all);
    require(p.readyForHitRoll,'Gravity Net targeting: '+p.blockers?.join('; '));
    const roll=dice(die,20,source.owner_id,source.id,target.id,'Gravity Net To Hit','1D20 ≤ '+p.hitOnD20AtOrBelow);
    const result=resolveToHit(p,roll);
    trial(find(s,source.id)).weaponReadiness[mount.id][1].lastFiredTurn=s.turn;
    record(s,'gravity_net_fired',{...o,roll,hit:result.hit,targetNumber:result.targetNumber,breakdown:result.breakdown,damage:0,from:pos(source),to:pos(target)});
    if(result.hit)g.hits.push({...o,hit:true});
    g.shotIndex++;
   }
   g.stage='destinations';g.targets=[...new Set(g.hits.map(x=>x.targetId))].sort(stableOrder);g.targetIndex=0;g.proposals=[];
  }
  if(g.stage==='destinations'){
   while(g.targetIndex<g.targets.length){
    const target=byId.get(g.targets[g.targetIndex]),hits=g.hits.filter(h=>h.targetId===target.id).map(h=>({...h,source:byId.get(h.sourceId)}));
    const groups=gravityNetGroups(target,hits).sort((a,b)=>stableOrder(a.teamId,b.teamId));
    const remaining=groups.find(x=>!g.proposals.some(p=>p.teamId===x.teamId));
    if(remaining){
     const n=remaining.hits.length,source=remaining.hits[0].source;
     const roll=dice(die,6,remaining.teamId,source.id,target.id,'Gravity Net Displacement');
     const distance=gravityNetDistance({roll,hitCount:groups.length===1?n:1,graviticDrive:target.graviticDrive,magnetoGraviticDrive:target.magnetoGraviticDrive});
     const choices=gravityNetReachable({target,hits:remaining.hits,distance,
      contains:p=>boardContains(MAP_PRESETS[s.mapPreset],p),
      clearHex:p=>!obstacles(s).some(h=>same(p,h))&&!all.some(u=>u.id!==target.id&&['enormous','base'].includes(u.hullClass)&&same(u,p)),
      arcAllows:(h,p)=>same(h.source,p)||pathArc({shooter:h.source,target:{...p,id:target.id},arc:hull(h.source).weaponMounts.find(m=>m.id===h.mountId).arc}).allowed,
      visible:(h,p)=>los({shooter:h.source,target:p,blockingHexes:obstacles(s),units:all}).clear});
     g.pending={kind:'destination',actorId:remaining.teamId,targetId:target.id,targetLabel:target.label??target.id,distance,roll,choices};
     record(s,'gravity_net_distance',{targetId:target.id,actorId:remaining.teamId,roll,hitCount:n,combiningBonus:groups.length===1?n-1:0,resisted:!!(target.graviticDrive||target.magnetoGraviticDrive),distance});
     return false;
    }
    let result=gravityNetContest(g.proposals),contenders=g.proposals,round=0;
    while(result.pending||result.tied){
     if(result.tied)contenders=contenders.filter(p=>result.tied.includes(p.teamId));
     require(round++<100,'Gravity Net contest did not break its tie');
     const rolls=Object.fromEntries(contenders.map(p=>[p.teamId,dice(die,20,p.teamId,null,target.id,'Gravity Net Contest '+round)]));
     result=gravityNetContest(contenders,rolls);
     record(s,'gravity_net_contest',{targetId:target.id,proposals:contenders.map(p=>({teamId:p.teamId,destination:p.destination})),rolls,result});
    }
    const chosen=g.proposals.find(p=>result.winner?p.teamId===result.winner:same(p.destination,result.destination));
    g.moves.push({targetId:target.id,from:pos(target),destination:chosen.destination,path:chosen.path});
    g.targetIndex++;g.proposals=[];
   }
   // Freeze all targeting/destination choices on the pre-displacement geometry.
   // Only the resolution of the already chosen paths can pause.
   g.stage='moving';g.moveCursor={index:0,step:0,before:Object.fromEntries(all.map(x=>[x.id,pos(x)])),previous:{}};
  }
  if(g.stage==='moving')return resume(s);
  return false;
 }
 function resume(s){
  const g=s.gravityNet,c=g?.moveCursor;if(g?.stage!=='moving'||!c)return false;
  if(s.forcedJumpPending)return false;
  while(c.index<g.moves.length){
   const m=g.moves[c.index],actual=find(s,m.targetId);
   if(!actual){c.index++;c.step=0;continue;}
   while(c.step<m.path.length&&(!s.operations||forcedUnitAvailable(s,actual))){
    const from=pos(actual),to=m.path[c.step++];Object.assign(actual,to);
    if(actual.private_state?.trial?.movement?.state)Object.assign(actual.private_state.trial.movement.state,to);
    if(actual.movement&&Number.isInteger(actual.movement.q)&&Number.isInteger(actual.movement.r))Object.assign(actual.movement,to);
    c.previous[actual.id]=from;forcedStep(s,actual,from);
    if(offerForcedJump(s,actual,from,{source:'gravity-net',continuation:'gravity-net',remaining:m.path.length-c.step}))return false;
   }
   const destination=pos(actual);Object.assign(actual,applyGravityNetPosition(actual,destination,[destination],s.turn));
   record(s,'gravity_net_moved',{...m,destination,path:m.path.slice(0,c.step),damage:0});
   c.index++;c.step=0;
  }
  const after=units(s);
  for(const a of after)for(const b of after){
   if(a.id===b.id||!same(a,b)||!c.previous[a.id]&&!c.previous[b.id])continue;
   let pa=c.previous[a.id]??c.before[a.id],pb=c.previous[b.id]??c.before[b.id];
   if(!pa||!pb)continue;
   if(same(pa,pb)){pa=c.before[a.id];pb=c.before[b.id];}
   if(!pa||!pb||same(pa,pb))continue;
   s.approaches??={};(s.approaches[a.id]??={})[b.id]={shooter:pa,target:pb};
  }
  delete g.moveCursor;afterMove(s);g.stage='done';g.pending=null;return true;
 }
 function commit(s,actor,command,die){
  const g=s.gravityNet;require(g?.turn===s.turn&&actors(s).includes(actor),'Wait for your Gravity Net action');
  if(g.stage==='orders'){
   require(command.type==='gravity-net-orders'&&Array.isArray(command.orders),'Commit Gravity Net orders or decline');
   const legal=options(s,actor),used=new Set();
   g.orders[actor]=command.orders.map(o=>{
    require(o&&typeof o.sourceId==='string'&&typeof o.mountId==='string'&&typeof o.targetId==='string','Invalid Gravity Net order');
    const option=legal.find(m=>shotKey(m)===shotKey(o));
    require(option?.targets.some(t=>t.id===o.targetId)&&!used.has(shotKey(o)),'Invalid or duplicate Gravity Net target');
    used.add(shotKey(o));return {sourceId:o.sourceId,mountId:o.mountId,targetId:o.targetId};
   });
   s.locks[actor]=true;record(s,'gravity_net_orders_committed',{actorId:actor});
   if(actors(s).length)return false;
   g.shots=Object.values(g.orders).flat().sort((a,b)=>stableOrder(shotKey(a),shotKey(b)));
   record(s,'gravity_net_orders_revealed',{shots:g.shots});g.stage='hits';
  }else{
   const p=g.pending;require(p,'No Gravity Net decision pending');
   if(p.kind==='aspect'||p.kind==='shield'){
    require(command.type==='gravity-net-'+p.kind&&p.choices.includes(command.choice),'Choose a legal Gravity Net defence');
    (p.kind==='aspect'?g.aspects:g.shields)[p.key]=command.choice;
   }else{
    require(command.type==='gravity-net-destination'&&Number.isSafeInteger(command.q)&&Number.isSafeInteger(command.r),'Choose a Gravity Net destination');
    const chosen=p.choices.find(c=>same(c,command));require(chosen,'Destination outside legal Gravity Net movement');
    g.proposals.push({teamId:actor,destination:pos(chosen),path:chosen.path});
   }
   g.pending=null;
  }
  return advance(s,die);
 }
 return {start,actors,view,commit,options,resume};
}
const battle=createGravityNetBattle();
export const startGravityNet=battle.start,gravityNetActors=battle.actors,gravityNetView=battle.view,commitGravityNet=battle.commit,resumeGravityNet=battle.resume;
export function passiveGravityNetCommand(s,owner){
 const g=gravityNetView(s,owner);
 if(g?.stage==='orders')return {type:'gravity-net-orders',orders:[]};
 const p=g?.pending;if(!p)throw new RangeError('No passive Gravity Net action');
 return p.kind==='destination'?{type:'gravity-net-destination',...p.choices[0]}:{type:'gravity-net-'+p.kind,choice:p.choices[0]};
}
