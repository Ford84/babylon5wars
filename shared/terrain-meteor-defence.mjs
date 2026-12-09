import {advanceHex,movementHeading} from './movement-rules.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {checkMountArc} from './weapon-targeting.mjs';

const fail=m=>{throw new RangeError(m)};
const defensiveMode=card=>card?.modeProfiles?(card.modes?.includes('Defensive')?'Defensive':card.modes?.[0]):null;
export function reserveMeteorDefence({ship,hull,trial,turn,orders=[]}){
 if(!ship||!hull||!trial||!Number.isInteger(turn)||!Array.isArray(orders)||orders.length>100)fail('Invalid meteor defence reservation');
 if(trial.terrainMeteorDefence?.turn===turn)fail('Meteor defence is already committed');
 const heading=movementHeading({facing:ship.facing,motionFacing:trial.movement?.state?.motionFacing??ship.facing,speed:ship.speed});
 const target={...advanceHex(ship,heading),facing:0},seen=new Set(),guns=[];
 for(const order of orders){
  const mount=hull.weaponMounts.find(m=>m.id===order?.mountId),card=mount&&hull.weapons.find(w=>w.id===mount.weaponId),mode=order?.mode??defensiveMode(card),weapon=card&&weaponForMode(card,mode),count=card?independentGunCount(card):0;
  if(!mount||!Number.isInteger(order.gun)||order.gun<1||order.gun>count||!weapon||!Number.isInteger(weapon.intercept)||weapon.intercept>=0)fail('Select an eligible defensive weapon for meteor protection');
  const key=mount.id+':'+order.gun;if(seen.has(key))fail('A defensive gun may be reserved only once');seen.add(key);
  const arc=checkMountArc({shooter:ship,target,arc:mount.arc});if(!arc.allowed)fail('Reserved meteor-defence weapon does not face the direction of motion');
  const ready=weaponReadiness({mountId:mount.id,gun:order.gun,turn,trial,mode});if(!ready.ready)fail(ready.reasons.join('; '));
  guns.push({mountId:mount.id,gun:order.gun,intercept:weapon.intercept,mode});
 }
 trial.terrainMeteorDefence={turn,heading,guns,spent:false};
 return structuredClone(trial.terrainMeteorDefence);
}
export function meteorDefenceChoices({ship,hull,trial,turn}){
 if(!ship||!hull||!trial||!Number.isInteger(turn))return [];
 const heading=movementHeading({facing:ship.facing,motionFacing:trial.movement?.state?.motionFacing??ship.facing,speed:ship.speed}),target={...advanceHex(ship,heading),facing:0};
 return hull.weaponMounts.flatMap(m=>{const card=hull.weapons.find(w=>w.id===m.weaponId),mode=defensiveMode(card),weapon=card&&weaponForMode(card,mode);if(!weapon||!Number.isInteger(weapon.intercept)||weapon.intercept>=0||!checkMountArc({shooter:ship,target,arc:m.arc}).allowed)return [];return Array.from({length:independentGunCount(card)},(_,i)=>i+1).flatMap(gun=>weaponReadiness({mountId:m.id,gun,turn,trial,mode}).ready?[{mountId:m.id,gun,intercept:weapon.intercept,mode}]:[]);});
}
export function applyMeteorDefenceToStrike(trial,turn,damage){
 const reservation=trial?.terrainMeteorDefence;
 if(reservation?.turn!==turn||reservation.spent||!reservation.guns?.length)return {damage,interceptRating:0,gunIds:[]};
 const gunIds=reservation.guns.map(x=>x.mountId+':'+x.gun),interceptRating=reservation.guns.reduce((n,x)=>n+x.intercept,0);
 reservation.spent=true;
 return {damage:Math.max(0,damage+interceptRating),interceptRating,gunIds};
}
