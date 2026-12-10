import {apparentAdaptiveArmour,recordCSSAdaptiveExposures} from './chameleon-defences.mjs';
// Restricted CSS grouped-fire orchestration. Authoritative input only.
import {rollDice} from './dice.mjs';
import {recordHarmHit,recordChaffHit} from './ship-missile-technology.mjs';
import {replayCSSPiercingMissile} from './chameleon-piercing-missile.mjs';
import {cssOf,chameleonCombatTarget} from './chameleon-combat.mjs';
import {combatFlyerTargeting,prepareCombatFlyerShipAttack,flyerAttackId} from './flyer-fire.mjs';
import {chameleonDisguised,commitApparentDamage} from './chameleon-sensors.mjs';
import {ballisticShipPreview,compareBallisticShipCSS,advanceBallisticShipAttack} from './ballistic-ship-impact.mjs';
import {rollBallisticDamage,saturationHits} from './ballistic-weapons.mjs';
import {ballisticSalvoProfile} from './ballistic-profiles.mjs';
import {fighterShipPreview,compareFighterShipCSS,applyFighterShipGroup} from './fighter-ship-combat.mjs';
import {resolveFlightAttack,fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {rollFighterWeaponDamage,recordFighterWeaponFire} from './fighter-weapons.mjs';
import {hullProfile} from './hull-registry.mjs';
import {isStarbase} from './starbase-rules.mjs';
const fail=m=>{throw new RangeError(m);};
const clone=x=>structuredClone(x);
const t=u=>u.private_state.trial;
const cssActive=u=>chameleonDisguised(cssOf(u));
function initialTargets(units){
 return Object.fromEntries(units.map(u=>{
  if(!u.private_state?.trial?.condition?.damage||isStarbase(hullProfile(t(u).libraryId)))fail('CSS grouped tier requires ordinary ship targets');
  return [u.id,{real:clone(t(u).condition.damage),realMissileEffects:Object.fromEntries(['harmSensorLoss','chaff'].filter(k=>Object.hasOwn(t(u),k)).map(k=>[k,clone(t(u)[k])])),css:cssOf(u)?clone(cssOf(u)):null}];
 }));
}
// Public rolls in chronological order, with a per-target consumption ledger.
// Missing compatible rolls use the already documented private umpire policy.
function diceTape(die,turn){
 const tape=[],used=new Map();
 const visible=(context)=>sides=>{const value=rollDice(die,sides,1,context)[0];tape.push({turn,sides,value});return value;};
 const hidden=(target,start)=>sides=>{
  const taken=used.get(target.id)??new Set();used.set(target.id,taken);
  const index=tape.findIndex((d,i)=>i>=start&&!taken.has(i)&&d.sides===sides);
  if(index>=0){taken.add(index);return tape[index].value;}
  return rollDice(die,sides,1,{privateTo:target.owner_id,unitId:target.id,label:'Private CSS Adjudication'})[0];
 };
 return {tape,visible,hidden,used};
}
function choose(p,target,privateTrack){
 const key={system:'systemChoice',hitChart:'sideChoice'}[p.choiceType??p.type];
 if(!key||!p.choices?.length)fail('Unsupported grouped damage choice');
 const prefs=privateTrack?cssOf(target)?.defenderPreferences??[]:[];
 return [key,prefs.find(x=>p.choices.includes(x))??p.choices[0]];
}
function resolveBallistic(attack,state,volleys,target,turn,privateTrack,{interactive=false,choicesByGroup={}}={}){
 const choices=clone(choicesByGroup);let result;
 for(let i=0;i<=attack.result.hits*3;i++){
  result=advanceBallisticShipAttack({...attack,volleys},state,{die:()=>fail('Missing recorded ballistic dice'),choices,adaptiveArmour:privateTrack||!cssActive(target)?t(target).advancedSystems?.adaptiveArmour??null:apparentAdaptiveArmour(cssOf(target)),turn});
  if(result.complete)return result;
  const p=result.pending;
  if(interactive&&privateTrack)return {pending:{group:p.hitIndex,key:{system:'systemChoice',hitChart:'sideChoice'}[p.choiceType],choices:[...p.choices]}};
  const [key,value]=choose(p,target,privateTrack);
  if(choices[p.hitIndex]?.[key]===value)fail('Repeated ballistic choice');
  choices[p.hitIndex]={...choices[p.hitIndex],[key]:value};
 }
 fail('Ballistic choice limit exceeded');
}
function resolveFighter(preview,state,groups,target,privateTrack,{interactive=false,choicesByGroup={}}={}){
 let current=clone(state);const trace=[],exposures=[];
 for(let i=0;i<groups.length&&!current.shipDestroyed;i++){
  const choices={...choicesByGroup[i]};let result;
  for(let attempt=0;attempt<4;attempt++){
   result=applyFighterShipGroup(current,preview,groups[i],choices);
   if(!result.requiresChoice)break;
   if(interactive&&privateTrack)return {pending:{group:i,key:{system:'systemChoice',hitChart:'sideChoice'}[result.choiceType??result.type],choices:[...result.choices]}};
   const [key,value]=choose(result,target,privateTrack);
   if(choices[key]===value)fail('Repeated fighter choice');choices[key]=value;
  }
  if(result.requiresChoice)fail('Fighter choice limit exceeded');
  current=result.state;trace.push(...result.trace);
  exposures.push(...(result.exposures??[]).map(e=>({...e,group:i})));
 }
 return {state:current,trace,exposures};
}
const makeBallisticVolley=(salvo,index,die)=>salvo.missileType==='X'?{harmRoll:die(6)}:['C','P'].includes(salvo.missileType)?{}:({...rollBallisticDamage({salvo,hitIndex:index+1,die,damageLoss:salvo.damageLoss??0}),locationRoll:die(20),primaryRoll:die(20)});
function makeFighterGroup(weapon,index,die){
 const locationRoll=die(20),primaryRoll=die(20);
 return {hitIndex:index+1,volleys:Array.from({length:weapon.guns},()=>({damage:rollFighterWeaponDamage(weapon,die),locationRoll,primaryRoll}))};
}
// Generate public journals first, then private extra hits. Replay every attack
// from the tier's immutable geometry; commit only after all attacks finish.
export function prepareCSSGroupedTier({kind,entries,targets,turn},die){
 if(!['ballistic','fighter'].includes(kind))fail('Unknown CSS grouped tier');
 const states=initialTargets(targets),port=diceTape(die,turn),prepared=[],readyFlights=new Map();
 const publicDamage=kind==='ballistic'&&entries.some(e=>e.args.salvo.missileType==='P')?Object.fromEntries(targets.map(u=>[u.id,clone(cssActive(u)?states[u.id].css.apparentDamage:states[u.id].real)])):null;
 for(const [index,e] of entries.entries()){
  const target=targets.find(u=>u.id===e.target.id);
  if(!target||target.owner_id!==e.target.owner_id)fail('Missing authoritative grouped target');
  // Like the normal fighter tier, retain a cumulative private readiness/ammunition snapshot per flight.
  const craft=e.flyer??e.flight;
  const source=kind==='ballistic'?e.args.source:readyFlights.get(craft.id)??clone(craft),actorId=source.owner_id;
  const context={actorId,unitId:source.id,targetId:target.id,label:kind==='ballistic'?'Ballistic Attack':'Fighter Flight Attack'};
  const visible=port.visible(context),id='css-'+kind+'-'+turn+'-'+(index+1);
  const roll=visible(20);
  let actual,apparent,make,update=null,groups;
  if(kind==='ballistic'){
   const args={...e.args,target};
   if(cssActive(target)){const p=compareBallisticShipCSS(args,roll);actual=p.actual;apparent=p.apparent;}
   else{
    const preview=ballisticShipPreview(args);
    if(!preview.ready)fail('Ballistic aspect/defence unresolved');
    const result={roll:preview.automaticMiss?null:roll,hits:preview.automaticMiss?0:saturationHits({count:args.salvo.count,targetNumber:preview.targetNumber,roll,step:ballisticSalvoProfile(args.salvo).saturationStep})};
    actual=apparent={salvo:args.salvo,preview,result,volleys:[]};
   }
   make=(i,d)=>makeBallisticVolley(args.salvo,i,d);
  }else if(e.flyer){
   // Use the ordinary individual shuttle attack generator, with the single
   // common d20 already on the tape. Linked guns retain their shared location.
   const intercept=e.interception??0;
   if(!Number.isInteger(intercept)||intercept>0)fail('Invalid individual craft interception');
   const order=e.order,options={...e.options,intercepts:{[flyerAttackId(source.id,turn,order.gun)]:{total:intercept,contributions:[]}}};
   const run=(victim,opts,d)=>{let first=true;return prepareCombatFlyerShipAttack(source,victim,order,turn,sides=>first?(first=false,roll):d(sides),opts);};
   const shown=cssActive(target)?chameleonCombatTarget(target):target;
   const publicAttack=run(shown,cssActive(target)?{...options,selectedShieldId:null}:options,port.visible({...context,label:'Individual Shuttle Damage'}));
   apparent={preview:publicAttack.preview,result:publicAttack.result};
   const preview=combatFlyerTargeting(source,target,{gun:order.gun,turn,defenderDirection:options.defenderDirection,intercept,selectedShieldId:options.selectedShieldId});
   if(!preview.ready)fail('Individual craft aspect/defence unresolved');
   actual={preview,result:{...publicAttack.result,chanceToHit:preview.threshold,hits:Number(roll<=preview.threshold)}};
   groups=publicAttack.shots;
   make=(_i,d)=>run(target,options,d).shots[0];
   update=publicAttack.flyer;readyFlights.set(source.id,update);
  }else{
   const options=e.options,intercept=e.interception??0;
   if(!Number.isInteger(intercept)||intercept>0)fail('Invalid grouped fighter interception modifier');
   if(cssActive(target)){
    const p=compareFighterShipCSS(source,target,options,roll,intercept);
    actual={preview:p.actualPreview,result:p.actual};apparent={preview:p.apparentPreview,result:p.apparent};
   }else{
    const preview=fighterShipPreview(source,target,options);
    if(!preview.ready)fail('Fighter aspect/defence unresolved');
    actual=apparent={preview,result:resolveFlightAttack(source,preview.chanceToHit+intercept,roll,preview.weapon)};
   }
   make=(i,d)=>makeFighterGroup(apparent.preview.weapon,i,d);
   if(intercept!==0&&!apparent.preview.weapon.interceptable)fail('Weapon cannot be intercepted');
   update=recordFighterWeaponFire(fighterFlightData(source.flightType),source,turn,apparent.preview.weapon.id);
   readyFlights.set(source.id,update);
  }
  groups??=Array.from({length:apparent.result.hits},(_,i)=>make(i,port.visible({...context,label:kind==='ballistic'?'Ballistic Damage':'Fighter Weapon Damage'})));
  // Prepare the apparent piercing location stream in chronological order,
  // before hidden hits borrow later public dice. Earlier public damage is
  // replayed through the same reducer, so destroyed sections are respected.
  let piercingPublicJournal;
  if(publicDamage){
   const state=publicDamage[target.id];
   if(apparent.salvo.missileType==='P'){
    piercingPublicJournal={dice:[]};
    const result=replayCSSPiercingMissile({attack:apparent,state,libraryId:cssActive(target)?cssOf(target).disguiseHullId:t(target).libraryId,turn,adaptiveArmour:cssActive(target)?apparentAdaptiveArmour(cssOf(target)):t(target).advancedSystems?.adaptiveArmour??null,journal:piercingPublicJournal,draw:port.visible({...context,label:'Piercing Missile Hit Location'})});
    publicDamage[target.id]=result.state;
   }else publicDamage[target.id]=resolveBallistic(apparent,state,groups,target,turn,false).state;
  }
  prepared.push({id,target,source,actual,apparent,groups,make,start:port.tape.length,update,individual:!!e.flyer,...(piercingPublicJournal?{piercingPublicJournal}: {})});
 }
 const attacks=prepared.map(p=>{
  const shared=Math.min(p.groups.length,p.actual.result.hits),realGroups=p.groups.slice(0,shared).map(clone);
  const hidden=port.hidden(p.target,p.start);
  for(let i=shared;i<p.actual.result.hits;i++)realGroups.push(p.make(i,hidden));
  const {make,start,...record}=p;
  return {...record,realGroups,...(p.piercingPublicJournal?{hiddenStart:start,piercingPrivateJournal:{dice:[]}}:{})};
 });
 return {kind,turn,states,attacks,publicTape:port.tape,privateChoices:{},...(publicDamage?{hiddenUsed:Object.fromEntries([...port.used].map(([id,used])=>[id,[...used]]))}:{})};
}
// Replay from a serializable tier. Only new private piercing location rolls
// need the server dice port; recorded journals survive private decisions.
export function replayCSSGroupedTier(tier,{interactivePrivate=false,die=null}={}){
 const {kind,turn}=tier,states=clone(tier.states),publicResults=[],privateResults=[],flightUpdates=[],craftUpdates=[];
 for(const p of tier.attacks){
  const row=states[p.target.id],disguise=cssActive(p.target),realGroups=p.realGroups;
  const replay=(a,state,groups,privateTrack)=>{
   if(kind==='ballistic'&&a.salvo.missileType==='P'){
    const journal=privateTrack?p.piercingPrivateJournal:p.piercingPublicJournal;
    if(!journal)fail('Missing piercing missile journal');
    const draw=privateTrack?sides=>{
     const shared=p.piercingPublicJournal.dice[journal.dice.length];
     if(shared?.sides===sides)return shared.value;
     const used=new Set(tier.hiddenUsed?.[p.target.id]??[]);
     const index=tier.publicTape.findIndex((d,i)=>i>=p.hiddenStart&&!used.has(i)&&d.sides===sides);
     if(index>=0){used.add(index);(tier.hiddenUsed??={})[p.target.id]=[...used];return tier.publicTape[index].value;}
     if(!die)fail('Missing private piercing dice port');
     return rollDice(die,sides,1,{privateTo:p.target.owner_id,unitId:p.target.id,label:'Private CSS Piercing Location'})[0];
    }:null;
    return replayCSSPiercingMissile({attack:a,state,libraryId:privateTrack||!disguise?t(p.target).libraryId:cssOf(p.target).disguiseHullId,turn,adaptiveArmour:privateTrack||!disguise?t(p.target).advancedSystems?.adaptiveArmour??null:apparentAdaptiveArmour(cssOf(p.target)),journal,draw,choicesByGroup:privateTrack?(tier.privateChoices[p.id]??{}):{},preferences:privateTrack?cssOf(p.target).defenderPreferences??[]:[],interactive:interactivePrivate&&privateTrack});
   }
   const options={interactive:interactivePrivate,choicesByGroup:privateTrack?(tier.privateChoices[p.id]??{}):{}};
   return kind==='ballistic'?resolveBallistic(a,state,groups,p.target,turn,privateTrack,options):resolveFighter(a.preview,state,groups,p.target,privateTrack,options);
  };
  let apparent;
  if(disguise){
   apparent=replay(p.apparent,row.css.apparentDamage,p.groups,false);
   row.css=recordCSSAdaptiveExposures(commitApparentDamage(row.css,apparent.state),(apparent.exposures??[]).map((e,i)=>({...e,attackId:p.id+'-'+i})),turn);
  }
  const real=replay(p.actual,row.real,realGroups,disguise);
  if(real.pending)return {pending:{...real.pending,attackId:p.id,targetId:p.target.id,actorId:p.target.owner_id}};
  row.real=real.state;apparent??=real;
  if(kind==='ballistic'){
   const apply=(effects,attack,groups)=>{if(!attack.result.hits)return effects;const s=attack.salvo;if(s.missileType==='X')return groups.reduce((e,v)=>recordHarmHit(e,turn,v.harmRoll),effects);if(s.missileType==='C')return recordChaffHit(effects,s.sourceId,turn);return effects;};
   row.realMissileEffects=apply(row.realMissileEffects??{},p.actual,realGroups);
   if(disguise)row.css={...row.css,apparentMissileEffects:apply(row.css.apparentMissileEffects??{},p.apparent,p.groups)};
  }
  const salvoId=kind==='ballistic'?p.apparent.salvo.publicCSSId:undefined;
  publicResults.push({id:p.id,shipId:p.source.id,targetId:p.target.id,roll:p.apparent.result.roll,hits:p.apparent.result.hits,targetNumber:p.apparent.preview.targetNumber??p.apparent.result.chanceToHit,...(salvoId?{salvoId,...(p.apparent.result.hits>0&&p.apparent.salvo.missileType?{missileType:p.apparent.salvo.missileType}:{})}:{}),trace:apparent.trace});
  if(disguise)privateResults.push({id:p.id,targetId:p.target.id,roll:p.actual.result.roll,hits:p.actual.result.hits,targetNumber:p.actual.preview.targetNumber??p.actual.result.chanceToHit,groups:realGroups,...(p.piercingPrivateJournal?{piercingDice:clone(p.piercingPrivateJournal.dice)}:{}),...(kind==='ballistic'&&p.actual.result.hits>0&&p.actual.salvo.missileType?{missileType:p.actual.salvo.missileType}:{}),trace:real.trace});
  row.exposures??=[];row.exposures.push(...(real.exposures??[]).map((e,i)=>({...e,attackId:p.id+'-'+i})));
  if(p.update)(p.individual?craftUpdates:flightUpdates).push(p.update);
 }
 return {states,publicResults,privateResults,flightUpdates,craftUpdates,publicTape:clone(tier.publicTape)};
}
export function resolveCSSGroupedTier(args,die){return replayCSSGroupedTier(prepareCSSGroupedTier(args,die),{die});}
