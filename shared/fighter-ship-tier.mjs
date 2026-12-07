import {isStarbase,baseBearingSections} from './starbase-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {scopedDice} from './dice.mjs';
import {vorchanHitToken} from './vorchan-damage.mjs';
import {laterTierShieldChoice} from './advanced-defences.mjs';
import {fighterShipPreview,prepareFighterShipAttack,applyFighterShipGroup} from './fighter-ship-combat.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';

// Snapshot all surviving attackers before applying any ship damage.
export function prepareFighterShipTier({flights,ships,orders,turn,aspects=[],intercepts={},shieldChoices={}},die){
 const attacks=[],skipped=[];
 for(const order of orders){
  const target=ships.find(s=>s.id===order.targetId);
  if(!target)continue;
  const flight=flights.find(f=>f.id===order.attackerId);
  if(!flight||!fighterFlightStatus(flight).activeCount){skipped.push({...order,reason:'No surviving fighters'});continue;}
  const options={turn,weaponId:order.weaponId??'primary',defenderDirection:aspects.find(a=>a.attackerId===flight.id&&a.targetId===target.id)?.direction??null,intercepts,selectedShieldId:laterTierShieldChoice({attacker:flight,target,turn,selectedId:shieldChoices[JSON.stringify(['fighter-flight',flight.id,turn,order.weaponId??'primary'])]})};
  const preview=fighterShipPreview(flight,target,options);
  if(!preview.ready){skipped.push({...order,reason:'Target unavailable or aspect unresolved'});continue;}
  attacks.push({...prepareFighterShipAttack(flight,target,options,die),attackerId:flight.id,defenderId:target.owner_id});
 }
 return {attacks,skipped,attackIndex:0,groupIndex:0};
}
export function advanceFighterShipTier(tier,states,choices={},die=null){
 const next=structuredClone(tier),damage=structuredClone(states),log=[];
 while(next.attackIndex<next.attacks.length){
  const a=next.attacks[next.attackIndex],state=damage[a.targetId];
  if(!state)throw new RangeError('Missing target damage state');
  if(state.shipDestroyed||next.groupIndex>=a.shots.length){next.attackIndex++;next.groupIndex=0;continue;}
  const group=a.shots[next.groupIndex],first=group.volleys[0],hull=hullProfile(state.libraryId);
  if(isStarbase(hull)){
   const eligible=baseBearingSections(hull,a.preview.incoming.relative),key=JSON.stringify([a.attackerId,a.targetId]);
   next.baseSectionChoices??={};const old=next.baseSectionChoices[key];
   if(old&&choices.sideChoice&&old!==choices.sideChoice)throw new RangeError('Fighter flight cannot change the selected base section');
   const section=old??choices.sideChoice??(eligible.length===1?eligible[0]:null);
   if(section===null)return {tier:next,states:damage,log,pending:{requiresChoice:true,choiceType:'hitChart',choices:eligible,actorId:a.defenderId,targetId:a.targetId}};
   if(!eligible.includes(section))throw new RangeError('Fighter flight must hit an eligible base section');
   next.baseSectionChoices[key]=section;choices={...choices,sideChoice:section};
  }
  if(die?.interactive&&first.primaryRoll==null){
   const hit=vorchanHitToken({incoming:a.preview.direction,locationRoll:first.locationRoll,sideChoice:choices.sideChoice,libraryId:state.libraryId,baseBearing:a.preview.incoming.relative});
   if(hit.choiceType==='primaryRoll'||!hit.requiresChoice&&state.sectionsLost?.includes(hit.section)){
    const primary=scopedDice(die,{actorId:a.flight?.owner_id??a.flyer?.owner_id,unitId:a.attackerId,targetId:a.targetId,label:'Primary Hit Location'})(20);
    for(const volley of group.volleys)volley.primaryRoll=primary;
   }
  }
  const r=applyFighterShipGroup(state,a.preview,group,choices);
  if(r.requiresChoice)return {tier:next,states:damage,log,pending:{...r,actorId:a.defenderId,targetId:a.targetId}};
  damage[a.targetId]=r.state;log.push({attackId:a.attackId,targetId:a.targetId,trace:r.trace,...(r.exposures?.length?{exposures:r.exposures.map(e=>({...e,attackId:JSON.stringify([a.attackId,next.groupIndex,e.gun])}))}:{})});next.groupIndex++;choices={};
 }
 return {tier:next,states:damage,log,pending:null};
}
