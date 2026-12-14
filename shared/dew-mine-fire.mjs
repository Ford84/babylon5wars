// Source: WCR Rev. 1, Centauri Mines p42; Kendari V3 SCS Weapon Data;
// Kitchen Sink §9.9.8. Staged conventional-fire contract, not a ballistic
// salvo. The battle tier must supply its verified target/defence snapshot.
import {CENTAURI_MINE_CARDS} from './minefield-scenario.mjs';
import projector from './weapons/particle-projector.mjs';
import lightBeam from './weapons/light-particle-beam.mjs';
import {conventionalInterception} from './interception-policy.mjs';
import {mineDistance} from './specialist-warfare.mjs';
import {settleDew} from './mine-attack-lifecycle.mjs';
import {rollDice} from './dice.mjs';
const cards={'particle-projector':projector,'light-particle-beam':lightBeam};
const need=(ok,message)=>{if(!ok)throw new RangeError(message);};
const int=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const classIndex={capital:0,medium:1,fighter:2};
export function dewWeaponProfile(cardId){
 const m=Object.hasOwn(CENTAURI_MINE_CARDS,cardId)?CENTAURI_MINE_CARDS[cardId]:null;
 need(m?.kind==='dew','Unknown reviewed DEW mine');
 const w=cards[m.weaponId],f=w.firingOptions[0];
 need(w.armingTurns===m.rechargeTurns&&f.turns===m.rechargeTurns&&f.shots===1&&w.modes.includes('Standard'),'DEW weapon arming mismatch');
 return {cardId,weaponId:w.id,name:w.name,category:'particle',mode:'Standard',accuracy:m.accuracy,range:m.range,rechargeTurns:m.rechargeTurns,arcDegrees:360,interceptable:true,defensiveFire:false,rangePenaltyPerHex:w.rangePenaltyPerHex,fireControl:[...w.fireControl],damageDice:{...f.damageDice}};
}
// Accuracy is treated as a fixed bonus in addition to the referenced weapon's
// normal FC. No-lock doubles ordinary range penalties. Both are explicitly
// staged interpretations pending integrated source/defence acceptance.
export function prepareDewFire(mine,{turn,targetId,targetClass,baseDefence,defensiveEW=0,lockOn=true,shieldPenalty=0,otherModifier=0,intercepts=[],fighterInterception=0,committedInterception=null}){
 const p=mine?.pending,w=dewWeaponProfile(mine?.cardId);
 need(mine.kind==='dew'&&mine.active===true&&!mine.destroyed&&p?.kind==='dew'&&p.turn===turn&&p.targetId===targetId&&(!p.targetClass||p.targetClass===targetClass),'No current DEW target intent');
 need(Object.hasOwn(classIndex,targetClass)&&int(turn,1)&&int(baseDefence)&&int(defensiveEW)&&typeof lockOn==='boolean'&&int(shieldPenalty)&&Number.isSafeInteger(otherModifier)&&Number.isSafeInteger(fighterInterception)&&fighterInterception<=0,'Invalid conventional DEW target or defence');
 need(Array.isArray(intercepts)&&intercepts.every(c=>typeof c?.gunId==='string'&&Number.isSafeInteger(c.base)&&c.base<0)&&new Set(intercepts.map(c=>c.gunId)).size===intercepts.length,'Invalid DEW defensive gun contributions');
 const range=mineDistance(p.origin,p.entry);
 need(int(mine.targetRanges?.[targetClass],1)&&range<=mine.targetRanges[targetClass]&&range<=w.range,'DEW target was outside preset range');
 need(!mine.lastFiredTurn||turn-mine.lastFiredTurn>=w.rechargeTurns,'DEW weapon is rearming');
 need(committedInterception===null||Number.isSafeInteger(committedInterception.total)&&committedInterception.total<=0&&Array.isArray(committedInterception.contributions),'Invalid committed interception');
 const interception=committedInterception??conventionalInterception(intercepts);
 const breakdown={baseDefence,accuracy:w.accuracy,fireControl:w.fireControl[classIndex[targetClass]],rangePenalty:range*w.rangePenaltyPerHex*(lockOn?1:2),defensiveEW:-defensiveEW,shield:-shieldPenalty,interception:interception.total+fighterInterception,otherModifier};
 return {mineId:mine.id,targetId,ownerId:mine.side,turn,targetClass,origin:{...p.origin},targetHex:{...p.entry},range,weapon:w,breakdown,toHit:Object.values(breakdown).reduce((a,b)=>a+b,0),interception};
}
// Only the authoritative combat coordinator may use this after committing all
// legal conventional fire. Returns an ordinary Standard particle damage order;
// damage application remains the caller's responsibility. No client dice.
export function rollDewFire(mine,context,die){
 const a=prepareDewFire(mine,context),ctx={actorId:a.ownerId,unitId:'mine:'+mine.id,targetId:a.targetId,attackId:JSON.stringify(['dew',a.turn,mine.id])};
 if(a.toHit<=0){const r=settleDew(mine,{targetId:a.targetId,turn:a.turn,toHit:a.toHit});return {...a,...r,roll:null,damageDice:[],damage:0,damageOrder:null};}
 const [roll]=rollDice(die,20,1,{...ctx,label:'DEW Mine Attack'});
 const r=settleDew(mine,{targetId:a.targetId,turn:a.turn,toHit:a.toHit,roll});
 const dice=r.hit?rollDice(die,a.weapon.damageDice.sides,a.weapon.damageDice.count,{...ctx,label:'DEW Mine Damage',formula:'1D10+4'}):[];
 const damage=r.hit?dice.reduce((n,x)=>n+x,a.weapon.damageDice.bonus):0;
 return {...a,...r,roll,damageDice:dice,damage,damageOrder:r.hit?{attackId:ctx.attackId,targetId:a.targetId,origin:a.origin,mode:'Standard',weaponCategory:'particle',weaponId:a.weapon.weaponId,damage}:null};
}
