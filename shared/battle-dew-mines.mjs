// Kitchen Sink §9.9.8 (printed p176). Server-only activation research.
// No weapon damage is applied by this module. The conventional fire tier
// must consume the queued attack before DEW combat can be admitted.
import {mineMovementEnd} from './mine-attack-lifecycle.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {observeBattleMineMovement} from './battle-minefield.mjs';
const small=u=>['fighter-flight','shuttle','combat-flyer'].includes(u?.kind);
const trial=u=>u?.private_state?.trial;
const live=(u,turn)=>!!u&&!u.withdrawn&&!u.escaped&&!u.terrainLanded&&(small(u)?u.status==='deployed'&&(u.kind!=='fighter-flight'||fighterFlightStatus(u).activeCount>0):!!trial(u)&&!effectiveCondition(trial(u),turn).shipDestroyed);
function targetClass(u){
 if(small(u))return 'fighter';
 const h=hullProfile(trial(u)?.libraryId);
 if(!h)return null;
 return ['capital','heavy_combat','enormous','base'].includes(h.class)||h.stationaryBase?'capital':'medium';
}
// Called at the authoritative movement-completion boundary, before the unit
// lock is applied. Passing through a mine's range never queues a DEW shot.
export function recordDewMovementEnd(s,u){
 const f=s.minefield;
 if(!f?.dewActivationResearch||s.phase!=='movement'||!live(u,s.turn))return [];
 if(f.dewMovementTurn!==s.turn){f.dewMovementTurn=s.turn;f.dewCompleted=[];}
 if(f.dewCompleted.includes(u.id))return [];
 const cls=targetClass(u);if(!cls)return [];
 f.dewCompleted.push(u.id);
 const target={id:u.id,side:u.owner_id,q:u.q,r:u.r,targetClass:cls,isFlight:u.kind==='fighter-flight'};
 const events=[];
 for(const m of f.mines){
  if(m.kind!=='dew')continue;
  const hit=mineMovementEnd(m,target,s.turn);if(!hit)continue;
  Object.assign(m,hit.mine,{pending:{...hit.event,targetClass:cls}});
  // Activation reveals the location to the opposing side but not the preset
  // target ranges, mine card, exact signature or internal fire instructions.
  const seen=f.seen[u.owner_id]??={};seen[m.id]??={firstSeenTurn:s.turn};
  const event={turn:s.turn,phase:s.phase,type:'dew_mine_activated',mineId:m.id,q:m.q,r:m.r,visibleTo:[m.side,u.owner_id]};
  s.journal.push(event);events.push(event);
 }
 // The active signature changes immediately. Re-evaluate live detection
 // pulses at present positions, without granting any additional EW.
 if(events.length)for(const v of [...s.ships,...activeSmallCraft(s)])if(live(v,s.turn))observeBattleMineMovement(s,v,[{q:v.q,r:v.r}]);
 return events;
}
// Activation-only experiments deliberately never pretend that a shot fired.
// Drop unresolved research intents at turn closure; keep activation/signature.
// In full DEW combat, the conventional tier will settle these instead.
export function closeDewActivationResearchTurn(s){
 const f=s.minefield;if(!f?.dewActivationResearch)return;
 for(const m of f.mines)if(m.kind==='dew'&&m.pending?.turn<=s.turn)delete m.pending;
 if(f.dewShipCombatResearch){delete s.dewTier;delete s.dewPending;}
 delete f.dewCompleted;delete f.dewMovementTurn;
}
