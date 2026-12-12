import {isShadowFighter as shadowPolarityFlight} from './shadow-fighter-bombs.mjs';
import {isStarbase,chooseBaseSection} from './starbase-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {scopedDice} from './dice.mjs';
import {vorchanHitToken} from './vorchan-damage.mjs';
import {laterTierShieldChoice} from './advanced-defences.mjs';
import {fighterShipPreview,prepareFighterShipAttack,applyFighterShipGroup} from './fighter-ship-combat.mjs';
import {fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {fighterWeaponReadiness} from './fighter-weapons.mjs';

// Snapshot all surviving attackers before applying any ship damage.
export function prepareFighterShipTier({flights,ships,orders,turn,aspects=[],intercepts={},shieldChoices={},ewContext=null},die){
 const attacks=[],skipped=[],readyFlights=structuredClone(flights);
 for(const order of orders){
  const target=ships.find(s=>s.id===order.targetId);
  if(!target)continue;
  const flight=readyFlights.find(f=>f.id===order.attackerId);
  if(!flight||!fighterFlightStatus(flight).activeCount){skipped.push({...order,reason:'No surviving fighters'});continue;}
  if((order.weaponId?.startsWith('snap-')||shadowPolarityFlight(flight))&&!fighterWeaponReadiness(fighterFlightData(flight.flightType),flight,turn).some(w=>w.id===(order.weaponId??'primary')&&w.ready)){skipped.push({...order,reason:'Missile or launching fighter lost'});continue;}
  const options={turn,ewContext,weaponId:order.weaponId??'primary',defenderDirection:aspects.find(a=>a.attackerId===flight.id&&a.targetId===target.id)?.direction??null,intercepts,selectedShieldId:order.weaponId?.startsWith('snap-')?null:laterTierShieldChoice({attacker:flight,target,turn,selectedId:shieldChoices[JSON.stringify(['fighter-flight',flight.id,turn,order.weaponId??'primary'])]})};
  const preview=fighterShipPreview(flight,target,options);
  if(!preview.ready){skipped.push({...order,reason:'Target unavailable or aspect unresolved'});continue;}
  const attack=prepareFighterShipAttack(flight,target,options,die);
  Object.assign(flight,attack.flight);
  attacks.push({...attack,attackerId:flight.id,defenderId:target.owner_id});
 }
 return {attacks,skipped,turn,attackIndex:0,groupIndex:0};
}
export function advanceFighterShipTier(tier,states,choices={},die=null){
 const next=structuredClone(tier),damage=structuredClone(states),log=[];
 while(next.attackIndex<next.attacks.length){
  const a=next.attacks[next.attackIndex],state=damage[a.targetId];
  if(!state)throw new RangeError('Missing target damage state');
  if(state.shipDestroyed||next.groupIndex>=a.shots.length){next.attackIndex++;next.groupIndex=0;continue;}
  const group=a.shots[next.groupIndex],first=group.volleys[0],hull=hullProfile(state.libraryId);
  if(isStarbase(hull)){
   const selected=chooseBaseSection({hull,bearing:a.preview.incoming.relative,attackerId:a.attackerId,targetId:a.targetId,turn:next.turn??1,ledger:next.baseSectionChoices??{},selection:choices.sideChoice??undefined,allowDifferentBearing:true});
   if(selected.requiresChoice)return {tier:next,states:damage,log,pending:{requiresChoice:true,choiceType:'hitChart',choices:selected.choices,actorId:a.defenderId,targetId:a.targetId}};
   next.baseSectionChoices=selected.ledger;choices={...choices,sideChoice:selected.section};
  }
  if(die?.interactive&&first.primaryRoll==null){
   const hit=vorchanHitToken({incoming:a.preview.direction,locationRoll:first.locationRoll,sideChoice:choices.sideChoice,libraryId:state.libraryId,baseBearing:a.preview.incoming.relative});
   if(hit.choiceType==='primaryRoll'||!hit.requiresChoice&&state.sectionsLost?.includes(hit.section)){
    const primary=scopedDice(die,{actorId:a.flight?.owner_id??a.flyer?.owner_id,unitId:a.attackerId,targetId:a.targetId,label:'Primary Hit Location'})(20);
    for(const volley of group.volleys)volley.primaryRoll=primary;
   }
  }
  if(hull?.shadowEquipment?.primaryOnly===true&&first.shadowReroll==null){
   const hit=vorchanHitToken({incoming:a.preview.direction,locationRoll:first.locationRoll,primaryRoll:first.primaryRoll,sideChoice:choices.sideChoice,libraryId:state.libraryId,baseBearing:a.preview.incoming?.relative});
   if(hit.choiceType==='shadowReroll'){if(!die)throw new RangeError('Shadow Pilot location requires an authoritative dice port');const roll=scopedDice(die,{actorId:a.flight?.owner_id??a.flyer?.owner_id,unitId:a.attackerId,targetId:a.targetId,label:'Shadow Pilot Hit Location'})(20);for(const volley of group.volleys)volley.shadowReroll=roll;}
  }
  const r=applyFighterShipGroup(state,a.preview,group,{...choices,diffuserTurn:next.turn,diffuserAttackerId:a.attackerId});
  if(r.requiresChoice)return {tier:next,states:damage,log,pending:{...r,actorId:a.defenderId,targetId:a.targetId}};
  damage[a.targetId]=r.state;log.push({attackId:a.attackId,targetId:a.targetId,trace:r.trace,...(r.exposures?.length?{exposures:r.exposures.map(e=>({...e,attackId:JSON.stringify([a.attackId,next.groupIndex,e.gun])}))}:{})});next.groupIndex++;choices={};
 }
 return {tier:next,states:damage,log,pending:null};
}
