// Kitchen Sink §§5.6.5, 10.6.1. Reuse the exact Flash reducer for both
// signatures; the real journal never contains another recipient's damage.
import {flashRecipients,replayFlashAttack} from './flash-damage.mjs';
import {flashMissileReplayArgs} from './ballistic-flash.mjs';
import {cssOf,chameleonCombatTarget} from './chameleon-combat.mjs';
import {chameleonDisguised,commitApparentDamage} from './chameleon-sensors.mjs';
import {recordCSSAdaptiveExposures} from './chameleon-defences.mjs';
import {hullProfile} from './hull-registry.mjs';
const fail=m=>{throw new RangeError(m);};
const disguised=u=>chameleonDisguised(cssOf(u));
const clone=x=>structuredClone(x);
export function assertCSSFlashRecipients(units,shot,{missile=false}={}){
 const target=units.find(u=>u.id===shot.targetId),source=units.find(u=>u.id===shot.shipId);
 if(!target||!source)fail('Missing CSS Flash endpoints');
 const recipients=flashRecipients(units,target);
 // Fixed missile collateral uses the physical-impact policy below. Other
 // Flash weapons still require separate review of their weapon effects.
 if(!missile&&disguised(target)&&recipients.some(u=>!disguised(u)))fail('CSS Flash direct hit with ordinary collateral requires referee policy');
 if(!missile&&recipients.some(u=>u.id===source.id&&disguised(u)))fail('CSS Flash self-collateral requires separate source snapshot');
 if(!missile&&recipients.some(u=>u.podAttachment))fail('CSS Flash attached-pod collateral not supported');
}
export function resolveCSSFlash({ships,states,cssStates,shot,weapon,turn,publicJournal,privateJournal,incoming,choices={},progress,publicDie,privateDie,missileFlash=null,actualMissileFlash=missileFlash,autoPublic=false,interactiveFighter=false}){
 assertCSSFlashRecipients(ships,shot,{missile:!!missileFlash});
 const target=ships.find(u=>u.id===shot.targetId),recipients=flashRecipients(ships,target),hidden=recipients.filter(disguised),hiddenIds=new Set(hidden.map(u=>u.id)),source=ships.find(u=>u.id===shot.shipId);
 const currentCSS=u=>cssStates[u.id]??cssOf(u);
 const shown=shot.cssComparison?.apparent??shot,actual=shot.cssComparison?.actual??shot;
 const publicUnits=ships.map(u=>hiddenIds.has(u.id)?chameleonCombatTarget(u):u);
 const apparentStates={...states,...Object.fromEntries(hidden.map(u=>[u.id,currentCSS(u).apparentDamage]))};
 // Store only journal entries (not partially mutated states) across a pause.
 // Real choices use owner preferences or a deterministic private fallback.
 const drive=(args,entries,priv,owner)=>{
  for(let i=0;i<2048;i++){
   const result=replayFlashAttack({...args,journal:entries});
   if(result.complete)return result;
   const p=result.pending,index=entries.length;
   let value;
   if(p.type==='location')value=priv?privateDie(p.targetId):publicDie(p.targetId);
   else if(priv)value=(currentCSS(owner).defenderPreferences??[]).find(x=>p.choices.includes(x))??p.choices[0];
   else {
    if(!Object.hasOwn(choices,index)&&(!autoPublic||interactiveFighter&&p.type==='fighter'))return {pending:{attackId:shot.id,targetId:p.targetId,actorId:p.actorId,type:'flashChoice',index,choices:p.choices}};
    value=Object.hasOwn(choices,index)?choices[index]:p.choices[0];
   }
   if(p.type!=='location'&&!p.choices.includes(value))fail('Invalid CSS Flash defender choice');
   entries.push({type:p.type,targetId:p.targetId,value});
  }
  fail('CSS Flash journal limit exceeded');
 };
 const base={attack:shown,weapon,turn,incoming,units:publicUnits,states:apparentStates,damageDice:publicJournal.damageDice??[],...(missileFlash?{missileFlash}:{})};
 let pub=null;
 // Umpire interpretation of CSS deception: false damage affects only
 // simulated signatures; an ordinary third party has one physical record.
 // On an actual-only hit, its real collateral is observable, but never
 // publish the concealed primary's actual hit, threshold or damage.
 const ordinary=recipients.filter(u=>!hiddenIds.has(u.id)),split=!!missileFlash&&disguised(target)&&ordinary.length>0;
 const visibleRecipients=split?recipients.filter(u=>hiddenIds.has(u.id)?shown.hit:actual.hit):shown.hit?recipients:[];
 if(visibleRecipients.length){
  const args=split?{...base,attack:shown.hit?shown:actual,missileFlash:shown.hit?missileFlash:actualMissileFlash,recipientIds:visibleRecipients.map(u=>u.id)}:base;
  pub=drive(args,progress.public,false,null);if(pub.pending)return {publicPending:pub.pending};
 }
 const realRows=[],apparentRows=[],next={...states},updates={},exposures=[];
 const row=(result,u)=>({attackId:shot.id,targetId:u.id,damage:u.id===target.id?result.damage.damage:result.damage.collateral,flash:true,collateral:u.id!==target.id,trace:result.trace.filter(t=>t.targetId===u.id)});
 if(pub){
  for(const u of visibleRecipients){
   if(hiddenIds.has(u.id))updates[u.id]=recordCSSAdaptiveExposures(commitApparentDamage(currentCSS(u),pub.states[u.id]),pub.exposures.filter(e=>e.targetId===u.id),turn);
   else {next[u.id]=pub.states[u.id];exposures.push(...pub.exposures.filter(e=>e.targetId===u.id));}
   apparentRows.push(row(pub,u));
  }
 }
 if(actual.hit)for(const u of hidden){
  const entries=progress.private[u.id]??=[];
  const priv=drive({attack:actual,weapon,turn,incoming,units:ships,states,damageDice:(privateJournal??publicJournal).damageDice??[],recipientIds:[u.id],...(actualMissileFlash?{missileFlash:actualMissileFlash}:{})},entries,true,u);
  next[u.id]=priv.states[u.id];realRows.push(row(priv,u));exposures.push(...priv.exposures);
 }
 // Ordinary recipients have a single physical record; their public results
 // are not applied a second time. No private row is published by the caller.
 return {states:next,cssStates:updates,publicOutcomes:apparentRows,privateOutcomes:realRows,exposures,visiblePhysicalCollateral:!!(missileFlash&&actual.hit&&ordinary.some(u=>u.id!==target.id))};
}

// Fixed-warhead missile geometry and damage come from the ordinary ballistic
// module. CSS Flash uses the same replay and existing mixed-collateral policy.
export function resolveCSSFlashMissile({ships,states,cssStates,apparent,actual,turn,progress,publicDie,privateDie,choices={},interactiveFighter=false}){
 const shown=flashMissileReplayArgs(apparent),real=flashMissileReplayArgs(actual);
 // The incoming aspect is selected from the same launch hex and is common.
 const shot={...shown.attack,cssComparison:{apparent:shown.attack,actual:real.attack}};
 return resolveCSSFlash({ships,states,cssStates,shot,turn,publicJournal:{},incoming:shown.incoming??real.incoming,progress,publicDie,privateDie,missileFlash:shown.missileFlash,actualMissileFlash:real.missileFlash,autoPublic:true,choices,interactiveFighter});
}
