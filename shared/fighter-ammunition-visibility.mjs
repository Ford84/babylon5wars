// Rules Compendium PDF p59; Kitchen Sink §6.10, PDF p61.
import {hexDistance} from './phases.mjs';
import {DUMMY_MISSILE_ID,dummyMissiles} from './fighter-ammunition.mjs';
export function missileVisibilityRange(flight,observers,playerId){
 let level=0;
 for(const o of observers){
  if(o.owner_id!==playerId||o.withdrawn||o.public_state?.condition?.shipDestroyed||o.private_state?.trial?.condition?.damage?.shipDestroyed)continue;
  const small=['fighter-flight','shuttle','combat-flyer'].includes(o.kind);
  if(small&&(o.status!=='deployed'||o.kind==='fighter-flight'&&!o.fighters?.some(x=>!x.destroyed&&!x.droppedOut)))continue;
  if(!Number.isInteger(o.q)||!Number.isInteger(o.r))continue;
  const distance=hexDistance(flight,o);
  if(distance<=4)return 2;
  if(distance<=(small?12:16))level=1;
 }
 return level;
}
export function fighterAmmunitionView(flight,profile,observers,playerId,{launchPending=false}={}){
 if(flight.owner_id===playerId||!profile?.losesOnDamage)return flight;
 // During simultaneous secret launch declarations, do not leak who spent rounds.
 const level=missileVisibilityRange(flight,observers,playerId);
 const {navigatorGuidanceTarget,navigatorGuidanceTurn,ballisticCommittedTurn,...rest}=flight;
 return {...rest,fighters:flight.fighters.map(x=>{
  const {ammunition,ammoLaunchTurn,ammoLaunched,lastAmmoReloadTurn,missileObservation,...craft}=x;
  if(launchPending||level===0||x.destroyed||x.droppedOut)return craft;
  const real=ammunition?.[profile.id]??0,dummy=dummyMissiles(x);
  return {...craft,missileObservation:{total:real+dummy,...(level===2?{real,dummy}:{})}};
 })};
}
