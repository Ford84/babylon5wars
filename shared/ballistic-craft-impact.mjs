import {automaticBallisticCount} from './first-one-supplementary.mjs';
import {lightTorpedoSalvo,lightTorpedoGuidance} from './fighter-ballistic.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {advancedEMImmune} from './advanced-armour.mjs';
// Ballistic Torpedo, Compendium pp. 107–108: independent spread or saturation.
import {ballisticSalvoProfile,ballisticWeaponOrigin,isExplosiveMineSalvo} from './ballistic-profiles.mjs';
import {BALLISTIC_TORPEDO,saturationHits,rollBallisticDamage,ballisticInterception} from './ballistic-weapons.mjs';
import {fighterFlightData,fighterFlightStatus,resolveFighterVolleys,fighterEWModifiers} from './centauri-combat-data.mjs';
import {shuttleDefence,applyShuttleVolleys} from './flyer-shuttle.mjs';
import {elintAttackEffects,individualFighterEW} from './elint.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {lineOfSight,enormousBlockingHexes} from './weapon-targeting.mjs';
import {stealthDefenceModifier} from './stealth-coating.mjs';
import {jammerBlocksLink,sensorBypasses,unitHull,shieldForAttack,sensorProfile} from './advanced-defences.mjs';
import {rollDice} from './dice.mjs';
export const isBallisticCraft=u=>['fighter-flight','shuttle','combat-flyer'].includes(u?.kind);
export function expandBallisticSalvo(s){
 if(s.count===0)return [];
 if(s.targetKind!=='fighter-flight'||s.mode!=='normal'||s.count===1)return [s];
 return Array.from({length:s.count},(_,i)=>({...s,id:JSON.stringify([s.id,'spread',i]),parentId:s.id,count:1,spread:true,spreadIndex:i+1,...(s.missileType==='M'?{submunition:i+1}:{})}));
}
export function ballisticGuidance(source,target,turn,units=[]){
 const c=effectiveCondition(source.private_state.trial,turn);
 return !source.withdrawn&&!c.shipDestroyed&&!c.commandDisabled&&!c.powerOff&&lineOfSight({shooter:source,target,units}).clear;
}
export function prepareBallisticCraftAttack({salvo,source,target,units,turn,initial,disruptions,aspect,direction,intercepts=[],fighterModifier=0},die){
 const flight=target.kind==='fighter-flight',data=flight?fighterOperationalStats(target):null;
 const incoming=aspect.requiresChoice?direction:aspect.direction;
 if(!incoming||aspect.requiresChoice&&!aspect.choices.includes(incoming))throw new RangeError('Choose ballistic incoming aspect');
 const defence=(flight?data.defence:shuttleDefence(target)??{forward:8,aft:8,port:10,starboard:10})[incoming];
 if(isExplosiveMineSalvo(salvo)){
  const ew=elintAttackEffects({shooter:source,target,units,initial,disruptions,baseDefence:defence,turn}),shield=flight?shieldForAttack({attacker:{...source,...salvo.origin,kind:'ballistic'},target,turn,range:0}):null;
  const interception=ballisticInterception(intercepts),breakdown={baseDefence:defence,accuracy:ballisticSalvoProfile(salvo).missileAttackBonus,elintDefensive:-ew.defensive,defensiveEW:-(target.ewAllocation?.defensive??target.public_state?.ew?.defensive??0),jinking:flight?fighterEWModifiers({attacker:source,target,range:99,ballistic:true}).targetJinking:0,shield:-(shield?.strength??0),interception:interception.total+fighterModifier};
  const targetNumber=Object.values(breakdown).reduce((a,b)=>a+b,0);
  const preview={direction:incoming,targetNumber,breakdown,interception,defenderId:target.owner_id,...(shield?{shield,turn}:{})};
  const intercepted=automaticBallisticCount(salvo.count,intercepts);
  if(intercepted===salvo.count)return {salvo,preview,result:{roll:null,hits:0,automaticallyIntercepted:true,automaticInterceptionCount:intercepted},volleys:[],craft:true};
  const [roll]=rollDice(die,20,1,{actorId:salvo.ownerId,label:'Captor Mine Attack',unitId:source.id,targetId:target.id,attackId:salvo.id});
  return {salvo,preview,result:{roll,hits:saturationHits({count:1,targetNumber,roll})},volleys:[],craft:true};
 }
 const light=lightTorpedoSalvo(salvo),guide=light?lightTorpedoGuidance(source,target,turn,{blockingHexes:enormousBlockingHexes(units)}):0,guidance=light?guide>0:ballisticGuidance(source,target,turn,units),ew=elintAttackEffects({shooter:source,target,units,initial,disruptions,baseDefence:defence});
 const c=light?{fireModifier:0}:effectiveCondition(source.private_state.trial,turn),missile=ballisticSalvoProfile(salvo).missileAttackBonus??0;
 const jinking=flight?fighterEWModifiers({attacker:source,target,range:99,ballistic:true}).targetJinking:0;
 const stealth=stealthDefenceModifier({stealth:!sensorBypasses(source,target)&&data?.specialRules?.stealth===true,lockedOn:guidance&&(light||ew.ownOffensive>0)&&!jammerBlocksLink(source,target,turn)});
 const warheadModifier=flight?(ballisticSalvoProfile(salvo).missileFighterModifier??0):0;
 const shield=flight?shieldForAttack({attacker:{...source,kind:'ballistic'},target,turn,range:0}):null;
 const interception=ballisticInterception(intercepts),breakdown={baseDefence:defence,shield:-(sensorBypasses(source,target)?0:shield?.strength??0),missileOffensive:missile,warheadModifier,fireControl:!light&&guidance?ballisticSalvoProfile(salvo).fireControl[2]:0,offensiveEW:light?guide:guidance&&!missile?ew.ownOffensive:0,elintOffensive:!light&&guidance&&!missile?ew.offensive:0,condition:!light&&guidance?c.fireModifier:0,elintDefensive:-ew.defensive,defensiveEW:-(target.ewAllocation?.defensive??target.public_state?.ew?.defensive??0),jinking,stealth,interception:interception.total+fighterModifier};
 const targetNumber=Object.values(breakdown).reduce((a,b)=>a+b,0);
 const intercepted=automaticBallisticCount(salvo.count,intercepts);
 const preview={direction:incoming,targetNumber,breakdown,interception,defenderId:target.owner_id,...(shield?{shield,turn}:{})};
 if(intercepted===salvo.count)return {salvo,preview,result:{roll:null,hits:0,automaticallyIntercepted:true,automaticInterceptionCount:intercepted},volleys:[],craft:true};
 const [roll]=rollDice(die,20,1,{actorId:salvo.ownerId,label:ballisticSalvoProfile(salvo).magazine?'Ship Missile Attack':ballisticSalvoProfile(salvo).id==='basic-fighter-missile'?'Basic Fighter Missile Attack':'Ballistic Torpedo Attack',unitId:source.id,targetId:target.id,attackId:salvo.id});
 return {salvo,preview,result:{roll,hits:saturationHits({count:salvo.count-intercepted,targetNumber,roll}),...(intercepted?{automaticInterceptionCount:intercepted}:{})},volleys:[],craft:true};
}
// Replay against the tier's starting damage, never reroll saved damage dice.
export function advanceBallisticCraftAttack(attack,target,state,{die,choices={},source=null,usedSlots=[],turn=attack.salvo.turn??1}={}){
 const a=structuredClone(attack),s=a.salvo,p=a.preview,flight=target.kind==='fighter-flight';
 let current=structuredClone(state);const trace=[],selected=[...usedSlots];
 if(s.missileType==='C')return {attack:a,state:current,trace,exposures:[],usedSlots:selected,complete:true,pending:null};
 if(s.weaponId==='confederation-em-missile'&&!flight)throw new RangeError('EM missile shuttle impact is not verified');
 if(s.weaponId==='confederation-em-missile'&&advancedEMImmune(fighterFlightData(target.flightType),sensorProfile(source),{technologyOrigin:ballisticWeaponOrigin(s,sensorProfile(source))}))return {attack:a,state:current,trace:[{kind:'em-immune'}],exposures:[],usedSlots:selected,complete:true,pending:null};
 for(let i=0;i<a.result.hits;i++){
  if(s.weaponId==='confederation-em-missile'&&p.shield?.strength>0&&!p.shield.absorptionDisabled){trace.push({kind:'shielded',hitIndex:i+1});continue;}
  const slots=flight?fighterFlightStatus(current).activeSlots.filter(slot=>!(s.mode==='normal'&&!individualFighterEW(target)&&selected.includes(slot))):[];
  if(flight&&!slots.length||!flight&&current.shipDestroyed)break;
  let slot=choices[i]?.fighterSlot;
  if(flight&&!slots.includes(slot)){
   if(slots.length===1)slot=slots[0];
   else return {attack:a,state:current,trace,exposures:[],usedSlots:selected,complete:false,pending:{attackId:s.id,hitIndex:i,actorId:p.defenderId,targetId:s.targetId,choiceType:'fighterSlot',choices:slots}};
  }
  if(s.weaponId==='confederation-em-missile'){
   const fighter=current.fighters.find(x=>x.slot===slot);
   fighter.emMissileChecks??=[];fighter.emMissileChecks.push({turn,attackId:s.id,hitIndex:i+1});
   trace.push({kind:'em-dropout-check',slot,hitIndex:i+1});selected.push(slot);continue;
  }
  const v=a.volleys[i]??=rollBallisticDamage({salvo:s,hitIndex:i+1,die,damageLoss:s.damageLoss??0});
  if(flight){const r=resolveFighterVolleys(current,{slot,direction:p.direction,volleys:[v.damage],weaponCategory:'ballistic',weaponOrigin:ballisticWeaponOrigin(s,sensorProfile(source)),shieldStrength:p.shield?.strength??0,turn:p.turn??null,attackId:JSON.stringify([s.id,i])});current=r.flight;trace.push(...r.results);selected.push(slot);}
  else {const r=applyShuttleVolleys(target,current,{damage:v.damage});current=r.state;trace.push(...r.trace);}
 }
 return {attack:a,state:current,trace,exposures:[],usedSlots:selected,complete:true,pending:null};
}
