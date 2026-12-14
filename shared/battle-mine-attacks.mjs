// Research-only explosive mine combat. Original mine data is server-owned.
// Proximity damage uses the guided canonical ballistic damage adapter without
// an attack roll or interceptors. Captors enter the actual ballistic tier.
import {mineEntryTrigger,settleProximity} from './mine-attack-lifecycle.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {shuttleDamageState,applyShuttleDamageState} from './flyer-shuttle.mjs';
import {stampFighterDamage} from './fighter-combat.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {shieldSelectionForAttack,jammerBlocksLink,applyExposure} from './advanced-defences.mjs';
import {advanceBallisticShipAttack} from './ballistic-ship-impact.mjs';
import {advanceBallisticCraftAttack} from './ballistic-craft-impact.mjs';
const trial=u=>u?.private_state?.trial;
const craft=u=>['fighter-flight','shuttle','combat-flyer'].includes(u?.kind);
const live=(u,t)=>u&&!u.withdrawn&&!u.escaped&&(craft(u)?u.status==='deployed'&&(u.kind!=='fighter-flight'||fighterFlightStatus(u).activeCount>0):!effectiveCondition(trial(u),t).shipDestroyed);
const get=(s,id)=>[...s.ships,...(s.fighterFlights??[]),...(s.shuttles??[])].find(u=>u.id===id);
const fail=m=>{throw new RangeError(m)};
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
function targetClass(u){if(craft(u))return 'fighter';const h=hullProfile(trial(u)?.libraryId);return ['capital','heavy_combat','enormous','base'].includes(h?.class)||h?.stationaryBase?'capital':'medium';}
function sourceFor(m){return {id:'mine:'+m.id,owner_id:m.side,label:m.name+' Mine',kind:'mine',q:m.q,r:m.r,facing:0,ewAllocation:{offensive:{},defensive:0}};}
function salvoFor(s,m,u,from){
 const source=sourceFor(m);
 return {id:JSON.stringify(['mine',s.turn,m.id]),turn:s.turn,sourceId:source.id,ownerId:m.side,mountId:'mine',targetId:u.id,targetKind:u.kind??'ship',mode:'normal',count:1,origin:{q:m.q,r:m.r},targetAtLaunch:{q:u.q,r:u.r},...(u.q===m.q&&u.r===m.r?{launchApproach:{shooter:{q:m.q,r:m.r},target:{q:from.q,r:from.r}}}:{}),weaponId:'mine-'+m.cardId,mineCardId:m.cardId,mineId:m.id,technologyOrigin:'younger-race',sourceSnapshot:source,name:m.name+' Mine'};
}
function reveal(s,m,u,type){const f=s.minefield;const side=f.seen[u.owner_id]??={};side[m.id]??={firstSeenTurn:s.turn};record(s,type,{mineId:m.id,unitId:u.id,q:m.q,r:m.r,visibleTo:[m.side,u.owner_id]});}
function pending(s,a,kind,choices){s.minePending={actorId:a.targetSide,id:a.salvo.id,targetId:a.salvo.targetId,choiceType:kind,choices:[...choices]};return false;}
function finishDamage(s,m,u,a,die){
 const src={...a.salvo.sourceSnapshot,sameHexPrevious:a.salvo.launchApproach?{[u.id]:a.salvo.launchApproach}:{}};
 const aspect=facingDirections(src,u);
 const direction=aspect.requiresChoice?a.direction:aspect.direction;
 if(!direction){if(!aspect.choices?.length)fail('Mine bearing needs a recorded entered hex');return pending(s,a,'direction',aspect.choices);}
 if(aspect.requiresChoice&&!aspect.choices.includes(direction))fail('Invalid mine direction');
 const shield=shieldSelectionForAttack({attacker:src,target:u,turn:s.turn,range:Math.max(Math.abs(src.q-u.q),Math.abs(src.r-u.r),Math.abs(src.q+src.r-u.q-u.r)),selectedId:a.shieldId});
 if(shield.requiresChoice)return pending(s,a,'shield',shield.choices.map(x=>x.id));
 if(!a.attack)a.attack={salvo:a.salvo,preview:{origin:src,incoming:aspect,direction,shield:shield.shield,defenderId:u.owner_id,turn:s.turn,targetGeometry:{id:u.id,q:u.q,r:u.r,facing:u.facing,public_state:{rolled:trial(u)?.movement?.state?.rolled??false}}},result:{roll:null,hits:1},volleys:[],...(craft(u)?{craft:true}:{})};
 const state=craft(u)?u.kind==='fighter-flight'?u:shuttleDamageState(u):trial(u).condition.damage;
 const options={die,choices:{0:a.choices??{}},turn:s.turn,source:src,adaptiveArmour:trial(u)?.advancedSystems?.adaptiveArmour??null,baseSectionLedger:s.baseSectionChoices??{}};
 const r=craft(u)?advanceBallisticCraftAttack(a.attack,u,state,options):advanceBallisticShipAttack(a.attack,state,options);
 a.attack=r.attack;
 if(!r.complete)return pending(s,a,r.pending.choiceType,r.pending.choices);
 if(craft(u)){if(u.kind==='fighter-flight')Object.assign(u,stampFighterDamage(u,r.state,s.turn));else applyShuttleDamageState(u,r.state,s.turn);}
 else{const t=trial(u);t.condition.damage=r.state;for(const e of r.exposures??[])applyExposure(t,{...e,turn:s.turn});u.private_state.trial=projectTrial(t,s.turn);}
 if(r.baseSectionLedger)s.baseSectionChoices=r.baseSectionLedger;
 Object.assign(m,settleProximity(m,{targetId:u.id,turn:s.turn,damageApplied:true}));delete m.pending;
 record(s,'proximity_mine_damage',{mineId:m.id,targetId:u.id,damage:m.damage,trace:r.trace,visibleTo:[m.side,u.owner_id]});
 delete s.minePending;delete s.mineEntry.attack;
 if(!live(u,s.turn)){s.unitLocks??={};s.unitLocks[u.id]=true;if(trial(u)?.movement?.state)trial(u).movement.state.remaining=0;}
 return true;
}
// Settle the current entered hex before any future movement can occur.
// Pending dice/defender decisions are persisted and never reveal later mines.
function advance(s,die){
 const e=s.mineEntry;if(!e)return true;
 const u=get(s,e.targetId),f=s.minefield;
 if(!u)fail('Mine movement target no longer exists');
 if(e.attack){const m=f.mines.find(x=>x.id===e.attack.salvo.mineId);if(!m||!finishDamage(s,m,u,e.attack,die))return false;}
 while(live(u,s.turn)&&e.index<f.mines.length){
  const m=f.mines[e.index++],p={id:u.id,side:u.owner_id,q:u.q,r:u.r,targetClass:targetClass(u),isFlight:u.kind==='fighter-flight'};
  const hit=mineEntryTrigger(m,p,s.turn,{lockOn:m.kind!=='captor'||!jammerBlocksLink(sourceFor(m),u,s.turn)});
  if(!hit)continue;
  Object.assign(m,hit.mine);const salvo=salvoFor(s,m,u,e.from);
  if(m.kind==='captor'){
   // A launched mine is no longer a stationary mine target. Its single
   // salvo stays in flight even if its original hex is subsequently cleared.
   m.launched=true;(s.ballisticSalvos??=[]).push(salvo);reveal(s,m,u,'captor_mine_launched');continue;
  }
  reveal(s,m,u,'proximity_mine_triggered');
  e.attack={salvo,targetSide:u.owner_id,choices:{}};
  if(!finishDamage(s,m,u,e.attack,die))return false;
 }
 delete s.mineEntry;delete s.minePending;return true;
}
export function triggerBattleMineEntry(s,u,from,die){
 if(!s.minefield?.combatResearch||!live(u,s.turn)||from.q===u.q&&from.r===u.r)return true;
 if(s.mineEntry||s.minePending)fail('Resolve the current mine strike before movement');
 s.mineEntry={targetId:u.id,from:{q:from.q,r:from.r},index:0};return advance(s,die);
}
export function chooseMineDamage(s,playerId,command,die){
 const p=s.minePending,a=s.mineEntry?.attack;
 if(!p||!a||p.actorId!==playerId||command.type!=='mine-choice'||command.id!==p.id||!p.choices.includes(command.value))fail('Choose the current mine damage decision');
 if(p.choiceType==='direction')a.direction=command.value;
 else if(p.choiceType==='shield')a.shieldId=command.value;
 else if(p.choiceType==='fighterSlot')a.choices.fighterSlot=command.value;
 else if(p.choiceType==='hitChart')a.choices.sideChoice=command.value;
 else if(p.choiceType==='system')a.choices.systemChoice=command.value;
 else if(p.choiceType==='diffuser')(a.choices.diffuserJournal??=[]).push(command.value);
 else fail('Unsupported mine damage choice');
 delete s.minePending;return advance(s,die);
}
export function minePendingView(s,viewer){const p=s.minePending;if(!p)return null;return p.actorId===viewer?{...p,targetLabel:get(s,p.targetId)?.label}:{waiting:true};}
