// Official AoG Compendium PDF pp104,109. Proximity weapons do not leak their
// hex before the detonation roll, cannot use ordinary target interception,
// and apply the same Flash location procedure separately to each recipient.
import ENERGY_MINE from './weapons/energy-mine.mjs';
import {advanceEnergyMine,energyMinePublicView,energyMineDamagePlan} from './narn-mine-rules.mjs';
import {replayFlashAttack} from './flash-damage.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {shuttleDamageState,applyShuttleDamageState} from './flyer-shuttle.mjs';
import {stampFighterDamage} from './fighter-combat.mjs';
import {applyExposure} from './advanced-defences.mjs';
import {scopedDice} from './dice.mjs';
import {filterAfterBallistics} from './ballistic-ship-tier.mjs';
import {advanceHex} from './movement-rules.mjs';
// The default landscape map has two upper neighbours. Use NW as its
// top reference (facing 0); the remaining directions proceed clockwise.
export const ENERGY_SCATTER_DIRECTIONS=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze(advanceHex({q:0,r:0},i))));
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const fail=m=>{throw new RangeError(m);};
const trial=u=>u.private_state?.trial;
const craft=u=>['shuttle','combat-flyer'].includes(u.kind);
const alive=(u,turn)=>!u.withdrawn&&!u.destroyed&&(trial(u)?!effectiveCondition(trial(u),turn).shipDestroyed:u.status==='deployed');
function setPending(s,m,stage,actorId,extra={}){
 s.energyMinePending={id:m.id,stage,actorId,choices:[],...extra};
}
export function resolveEnergyMineTier(s,units){
 if(s.energyMinePending)return false;
 if(s.energyMineResolvedTurn===s.turn)return true;
 const mine=(s.ballisticSalvos??[]).find(x=>x.proximity&&x.turn===s.turn&&!x.resolved&&!x.cancelled);
 if(!mine){s.energyMineResolvedTurn=s.turn;return true;}
 // Reveal before requesting the D20; not during launch, EW or movement.
 mine.revealed=true;setPending(s,mine,mine.stage,mine.ownerId);
 record(s,'energy_mine_target_revealed',{mine:energyMinePublicView(mine)});return false;
}
function initialiseArea(s,mine,units){
 const snapshot=units.filter(u=>alive(u,s.turn)||u.id===mine.sourceId);
 const eligible=snapshot.filter(u=>alive(u,s.turn)).map(u=>({...u,enormous:!!trial(u)&&hullProfile(trial(u).libraryId)?.class==='enormous'}));
 const areaPlan=energyMineDamagePlan(mine,eligible);
 s.energyMineTier={mineId:mine.id,units:structuredClone(snapshot),areaPlan,baseSectionInitial:structuredClone(s.baseSectionChoices??{}),states:Object.fromEntries(snapshot.map(u=>[u.id,structuredClone(u.kind==='fighter-flight'?u:craft(u)?shuttleDamageState(u):trial(u).condition.damage)])),journal:[],trace:[]};
}
function finishArea(s,mine){
 const t=s.energyMineTier;
 if(!t.areaPlan.length){setPending(s,mine,'result',mine.ownerId,{trace:[],recipients:[]});return;}
 const result=replayFlashAttack({units:t.units,states:t.states,attack:{id:mine.id,shipId:mine.sourceId,targetId:t.areaPlan[0].targetId,mountId:mine.mountId},weapon:ENERGY_MINE,turn:s.turn,journal:t.journal,areaPlan:t.areaPlan,baseSectionLedger:t.baseSectionInitial??{}});
 t.trace=result.trace;
 if(!result.complete){const p=result.pending;setPending(s,mine,p.type==='location'?'location':'choice',p.actorId,{...p,kind:p.type,id:mine.id,recipients:t.areaPlan,trace:t.trace});return;}
 s.baseSectionChoices=result.baseSectionLedger;
 for(const ship of s.ships){const d=result.states[ship.id];if(!d)continue;const x=trial(ship);x.condition.damage=d;for(const e of result.exposures.filter(e=>e.targetId===ship.id))applyExposure(x,{...e,turn:s.turn});ship.private_state.trial=projectTrial(x,s.turn);}
 for(const x of s.fighterFlights??[])if(result.states[x.id])Object.assign(x,stampFighterDamage(x,result.states[x.id],s.turn));
 for(const x of s.shuttles??[])if(result.states[x.id])applyShuttleDamageState(x,result.states[x.id],s.turn);
 if(s.declarations&&s.defences)filterAfterBallistics(s);
 record(s,'energy_mine_damage_resolved',{mineId:mine.id,recipients:t.areaPlan,trace:t.trace});
 setPending(s,mine,'result',mine.ownerId,{trace:t.trace,recipients:t.areaPlan});
}
export function advanceEnergyMineAttack(s,playerId,command,die,units){
 const p=s.energyMinePending;
 if(!p||p.actorId!==playerId||command.type!=='energy-mine-action'||command.id!==p.id||command.stage!==p.stage)fail('This Energy Mine prompt has changed');
 const index=s.ballisticSalvos.findIndex(x=>x.id===p.id&&x.proximity),m=s.ballisticSalvos[index];if(!m)fail('Missing Energy Mine');
 if(p.stage==='result'){m.resolved=true;record(s,'ballistic_salvo_disposition',{salvoId:m.id,sourceId:m.sourceId,disposition:'area_effect_resolved',count:m.count});s.energyMinePending=null;s.energyMineTier=null;return resolveEnergyMineTier(s,units);}
 if(['hit','scatter','distance'].includes(p.stage)){
  const mine=advanceEnergyMine(m,scopedDice(die,{actorId:m.ownerId,unitId:m.sourceId,attackId:m.id,label:'Energy Mine '+p.stage}),ENERGY_SCATTER_DIRECTIONS);
  s.ballisticSalvos[index]=mine;record(s,'energy_mine_roll',{mine:energyMinePublicView(mine)});
  if(mine.stage!=='complete'){setPending(s,mine,mine.stage,mine.ownerId);return false;}
  initialiseArea(s,mine,units);finishArea(s,mine);return false;
 }
 if(p.stage==='choice'&&!p.choices.includes(command.value))fail('Choose an eligible Energy Mine option');
 if(!['location','choice'].includes(p.stage))fail('Invalid Energy Mine decision');
 const value=p.stage==='location'?scopedDice(die,{actorId:m.ownerId,unitId:m.sourceId,targetId:p.targetId,attackId:m.id,label:'Energy Mine Flash Location'})(20):command.value;
 s.energyMineTier.journal.push({type:p.kind,targetId:p.targetId,value});finishArea(s,m);return false;
}
export function energyMineBattleView(s){
 const p=s.energyMinePending;
 if(!p)return null;
 const m=s.ballisticSalvos.find(x=>x.id===p.id);
 return {...p,mine:energyMinePublicView(m)};
}
