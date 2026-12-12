import {assertCSSFlashRecipients,resolveCSSFlash} from './chameleon-flash-journal.mjs';
import {electroPulseCandidates,electroPulseCriticalCount,electroPulseUnitEligible,electroPulseWeaponOrigin} from './electro-pulse-resolution.mjs';
import {prepareCSSBurstJournal} from './chameleon-burst-journal.mjs';
import {isBurstBeam} from './burst-beam-resolution.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {cssReplayMode} from './chameleon-combat.mjs';
// Server-only standard-fire CSS orchestration. No client-supplied dice or damage.
import {rollDice} from './dice.mjs';
import {hullProfile} from './hull-registry.mjs';
import {attackId,resolveVorchanShipFire} from './weapon-resolution.mjs';
import {weaponMisfireRequired} from './unreliable-systems.mjs';
import {adjudicateVorchanShipTier} from './vorchan-tier-adjudicator.mjs';
import {shipDamageDice} from './ship-damage-dice.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {cssOf,queueCSSStandardHidden,feedCSSPublicDice,finishCSSStandardHidden,chameleonCombatTarget} from './chameleon-combat.mjs';
import {prepareCSSBeamJournal,cssBeamMode} from './chameleon-beam-journal.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
const fail=m=>{throw new RangeError(m);};
const trial=u=>u.private_state.trial;
const clone=x=>structuredClone(x);
const weaponFor=(units,a)=>{const h=hullProfile(trial(units.find(u=>u.id===a.shipId)).libraryId),m=h.weaponMounts.find(x=>x.id===a.mountId);return h.weapons.find(w=>w.id===m.weaponId);};
// Until the guided, grouped and specialist tier adapters share this workflow,
// do not silently resolve those weapons as conventional single volleys.
export function assertCSSStandardTier(s,units){
 if((s.ballisticSalvos??[]).some(a=>!a.cancelled&&!a.resolved)||s.cssInteractiveResearch!==2&&Object.values(s.flyerOrders??{}).flat().length)fail('CSS unresolved ballistic or combat flyer orchestration is not enabled');
 for(const a of s.declarations.flatMap(d=>d.fire.shots).filter(a=>a.role==='offensive'&&a.mode==='Flash'))assertCSSFlashRecipients(units,a);
 // Standard single-target fire uses the ordinary fighter/shuttle reducer.
 // Pulse stacks, armed-craft orders and attached-pod collateral stay gated.
 if(s.declarations.flatMap(d=>d.fire.shots).some(a=>a.role==='offensive'&&units.some(u=>u.id===a.targetId&&(['fighter-flight','shuttle','combat-flyer'].includes(u.kind)&&(((a.mode??'Standard')!=='Standard'&&!(a.mode==='Special'&&weaponFor(units,a).id==='electro-pulse-gun'&&electroPulseUnitEligible(u)))||u.kind==='combat-flyer'||u.podAttachment&&(a.mode??'Standard')!=='Standard')))))fail('CSS specialist fire against small craft is not enabled');
 if(s.declarations.flatMap(d=>d.fire.shots).some(a=>a.role==='offensive'&&(!cssReplayMode(a,weaponFor(units,a))||a.calledShot||a.targetIds||a.mode==='Special'&&isStarbase(hullProfile(units.find(u=>u.id===a.targetId)?.private_state?.trial?.libraryId)))))fail('CSS specialist-fire orchestration is not enabled');
}
// Generate the normal, visible attack rolls and apparent damage dice in order.
// Hidden-only hits borrow subsequent compatible public dice from this tape.
// The digital umpire supplies any remaining required dice privately, because
// a final attack may have no subsequent public rolls. This is a simulator
// adjudication policy, not an additional tabletop rule.
export function prepareCSSStandardTier(s,units,die){
 assertCSSStandardTier(s,units);
 const snapshot=clone(units),directions=Object.assign({},...s.defences.map(d=>d.directions??{}));
 const shots=s.declarations.flatMap(d=>d.fire.shots.filter(a=>a.role==='offensive').map(a=>({...a,playerId:d.playerId}))).sort((a,b)=>a.order-b.order||attackId(a).localeCompare(attackId(b)));
 const rolls=[],publicTape=[],hiddenStarts=new Map(),privateJournal={},publicJournal=[];
 // Separate hit roll from damage rolls so the immutable snapshot and all
 // interceptions are evaluated before committing any damage.
 if(shots.some(a=>weaponMisfireRequired(hullProfile(snapshot.find(u=>u.id===a.shipId)?.public_state?.libraryId),a)))fail('Unreliable weapons require separate private CSS tape acceptance');
 for(const a of shots){
  const id=attackId(a),roll=rollDice(die,20,1,{actorId:a.playerId,unitId:a.shipId,targetId:a.targetId,label:'Attack Roll'})[0];
  rolls.push({attackId:id,playerId:a.playerId,roll});publicTape.push({turn:s.turn,sides:20,value:roll});
  hiddenStarts.set(id,publicTape.length);
 }
 const fighterModifiers={};for(const d of s.defences)for(const [id,m] of Object.entries(d.fighterModifiers??{})){const v=fighterModifiers[id]??={total:0,contributions:[]};v.total+=m.total;v.contributions.push(...m.contributions);}
 const fighterAttacks=[...new Map(s.defences.flatMap(d=>d.fighterAttacks??[]).map(a=>[a.id,a])).values()].map(a=>({...a,direction:directions[a.source.id+':'+a.target.id]??a.direction}));
 const result=resolveVorchanShipFire({turn:s.turn,ships:snapshot,declarations:s.declarations,defences:s.defences,rolls,terrainVerified:true,defenderChoices:directions,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions,fighterAttacks,fighterModifiers,compareChameleon:true,scenario:s.scenario});
 if(!result.complete)fail('CSS standard fire validation failed: '+result.results.flatMap(a=>a.blockers).join('; '));
 // Existing weapon resolver generates the mandatory automatic collateral
 // hit. Boarding contact has revealed its host, so reuse the ordinary
 // damage adjudicator without a speculative second damage track.
 if(result.results.some(a=>a.collateralFor&&((a.mode??'Standard')!=='Standard'||chameleonDisguised(cssOf(snapshot.find(u=>u.id===a.targetId)))||a.cssComparison)))fail('CSS hidden or specialist collateral fire is not enabled');
 result.results.forEach((a,i)=>{a.publicId='css-'+s.turn+'-'+(i+1);});
 for(const a of result.results){
  const base=a.collateralFor?{attackId:a.id,playerId:snapshot.find(u=>u.id===a.shipId).owner_id,roll:null}:rolls.find(r=>r.attackId===a.id),apparent=a.cssComparison?.apparent??a;
  const journal={...base,hit:apparent.hit,damageDice:[]};
  if(apparent.hit){
   const visibleDie=sides=>{const value=rollDice(die,sides,1,{actorId:base.playerId,unitId:a.shipId,targetId:a.targetId,label:'Weapon Damage'})[0];publicTape.push({turn:s.turn,sides,value});return value;};
   const target=snapshot.find(u=>u.id===a.targetId);
   if(a.mode!=='Special'){
    if(a.mode!=='Flash'&&!cssBeamMode(a)&&!['fighter-flight','shuttle'].includes(target.kind)){journal.locationRoll=visibleDie(20);journal.primaryRoll=visibleDie(20);}
    Object.assign(journal,shipDamageDice(weaponFor(snapshot,a),apparent,visibleDie));
   }
  }
  publicJournal.push(journal);
  if(a.cssComparison?.actualHit&&a.cssComparison.apparentHit)privateJournal[a.id]=clone(journal);
 }
 // Hidden-only journals never become part of the visible tape. For each hit,
 // use next compatible dice after its attack roll, in original chronological
 // order. Two hidden hits on the same ship must not consume a die twice.
 const usedByTarget=new Map();
 for(const a of result.results.filter(x=>x.cssComparison?.hiddenOnly)){
  const target=snapshot.find(u=>u.id===a.targetId),used=usedByTarget.get(a.targetId)??new Set();usedByTarget.set(a.targetId,used);
  if(a.mode==='Special'){privateJournal[a.id]={attackId:a.id,damageDice:[]};continue;}
  if(cssBeamMode(a)||a.mode==='Flash'){
   const privateDie=sides=>{const i=publicTape.findIndex((d,i)=>i>=hiddenStarts.get(a.id)&&!used.has(i)&&d.sides===sides);if(i>=0){used.add(i);return publicTape[i].value;}return rollDice(die,sides,1,{privateTo:target.owner_id,unitId:target.id,label:'Private CSS Adjudication'})[0];};
   privateJournal[a.id]={attackId:a.id,...shipDamageDice(weaponFor(snapshot,a),a.cssComparison.actual,privateDie)};continue;
  }
  let css=queueCSSStandardHidden({...cssOf(target),hiddenDamage:[]},a.cssComparison,weaponFor(snapshot,a),s.turn);
  for(let i=hiddenStarts.get(a.id);i<publicTape.length;i++){
   if(used.has(i))continue;
   const next=feedCSSPublicDice(css,[publicTape[i]]);
   if(next!==css){used.add(i);css=next;}
  }
  const item=css.hiddenDamage.find(x=>x.attackId===a.id);
  for(const slot of item.dice)for(let i=slot.rolls.length;i<slot.count;i++){
   const value=rollDice(die,slot.sides,1,{privateTo:target.owner_id,unitId:target.id,label:'Private CSS Adjudication'})[0];
   css=feedCSSPublicDice(css,[{turn:s.turn,sides:slot.sides,value}]);
  }
  privateJournal[a.id]=finishCSSStandardHidden(css,a.id).journal;
 }
 const choices={};
 for(const a of result.results){
  const source=snapshot.find(u=>u.id===a.shipId),target=snapshot.find(u=>u.id===a.targetId),d=a.collateralAspect??facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});
  choices[a.id]={incoming:d.requiresChoice?directions[source.id+':'+target.id]:d.direction};
 }
 return {turn:s.turn,scenario:s.scenario,snapshot,attacks:result.results,publicJournal,privateJournal,choices,privateChoices:{},publicTape,hiddenStarts:Object.fromEntries(hiddenStarts),hiddenUsed:Object.fromEntries([...usedByTarget].map(([id,set])=>[id,[...set]])),beamJournals:{},burstJournals:{}};
}
// Replay from the immutable tier snapshot. Public defender choices pause the
// ordinary workflow; private choices use the owning player's predeclared
// preference order, or a deterministic digital-umpire fallback. This avoids
// exposing a private hit through an extra required action.
export function replayCSSStandardTier(tier,publicChoices={},die=null,{interactivePrivate=false}={}){
 const choices=clone(tier.choices),privateChoices=clone(tier.privateChoices);
 for(const [id,v] of Object.entries(publicChoices))choices[id]={...choices[id],...v};
 for(const [id,v] of Object.entries(choices))privateChoices[id]={incoming:v.incoming,...privateChoices[id]};
 const cssBeamJournal=({shot,source,target,realDamage,publicJournal,privateJournal,incoming})=>{
  tier.beamJournals??={};const cached=tier.beamJournals[shot.id];
  if(cached)return cached;
  if(!die)fail('CSS beam journal requires server dice port');
  const pair=shot.cssComparison,css=cssOf(target),shown=pair?.apparent??shot,visibleLocations=[];
  const publicDie=sides=>{const value=rollDice(die,sides,1,{actorId:source.owner_id,unitId:source.id,targetId:target.id,label:'Beam Hit Location'})[0];visibleLocations.push({sides,value});return value;};
  const publicTarget=pair?chameleonCombatTarget(target):target;
  const pub=prepareCSSBeamJournal({shot:shown,source,target:publicTarget,state:pair?css.apparentDamage:realDamage,journal:publicJournal,incoming,die:publicDie});
  let priv=privateJournal;
  if(pair?.actualHit){
   let cursor=0;const used=new Set(tier.hiddenUsed?.[target.id]??[]);
   const privateDie=sides=>{
    const same=visibleLocations[cursor];if(same?.sides===sides){cursor++;return same.value;}
    const i=tier.publicTape.findIndex((d,i)=>i>=(tier.hiddenStarts?.[shot.id]??tier.publicTape.length)&&!used.has(i)&&d.sides===sides);
    if(i>=0){used.add(i);return tier.publicTape[i].value;}
    return rollDice(die,sides,1,{privateTo:target.owner_id,unitId:target.id,label:'Private CSS Beam Location'})[0];
   };
   priv=prepareCSSBeamJournal({shot:pair.actual,source,target,state:realDamage,journal:privateJournal,incoming,die:privateDie,preferences:css.defenderPreferences??[]});
   tier.hiddenUsed??={};tier.hiddenUsed[target.id]=[...used];
  }
  return tier.beamJournals[shot.id]={publicJournal:pub,privateJournal:priv};
 };
 const cssBurstJournal=({shot,source,target,realDamage,publicJournal,privateJournal,incoming})=>{
  tier.burstJournals??={};if(tier.burstJournals[shot.id])return tier.burstJournals[shot.id];
  if(!die)fail('CSS Burst Beam requires server dice port');
  const pair=shot.cssComparison,css=cssOf(target),shown=pair?.apparent??shot;
  tier.burstProgress??={};
  const publicDie=sides=>rollDice(die,sides,1,{actorId:source.owner_id,unitId:source.id,targetId:target.id,label:'Burst Beam Hit Location'})[0];
  const pub=prepareCSSBurstJournal({shot:shown,source,target:pair?chameleonCombatTarget(target):target,state:pair?css.apparentDamage:realDamage,journal:tier.burstProgress[shot.id]??publicJournal,incoming,turn:tier.turn,die:publicDie,requireChoice:true,choices:choices[shot.id]?.burstChoices??{}});
  if(pub.pending){tier.burstProgress[shot.id]=pub;return {publicPending:pub.pending};}
  delete tier.burstProgress[shot.id];
  const visible=pub.burstJournal.filter(e=>['location','primary'].includes(e.kind)).map(e=>({sides:20,value:e.value}));
  let priv=privateJournal;
  if(pair?.actualHit){
   let cursor=0;const used=new Set(tier.hiddenUsed?.[target.id]??[]);
   const privateDie=sides=>{
    const same=visible[cursor];if(same?.sides===sides){cursor++;return same.value;}
    const i=tier.publicTape.findIndex((d,i)=>i>=(tier.hiddenStarts?.[shot.id]??tier.publicTape.length)&&!used.has(i)&&d.sides===sides);
    if(i>=0){used.add(i);return tier.publicTape[i].value;}
    return rollDice(die,sides,1,{privateTo:target.owner_id,unitId:target.id,label:'Private CSS Burst Beam Location'})[0];
   };
   priv=prepareCSSBurstJournal({shot:pair.actual,source,target,state:realDamage,journal:privateJournal??{attackId:shot.id,damageDice:[]},incoming,turn:tier.turn,die:privateDie,preferences:css.defenderPreferences??[]});
   tier.hiddenUsed??={};tier.hiddenUsed[target.id]=[...used];
  }
  // Later specialist attacks may use earlier public dice only if they follow
  // their attack roll. Cache the tape and journals to avoid repeated rolls.
  tier.publicTape.push(...visible.map(d=>({...d,turn:tier.turn})));
  return tier.burstJournals[shot.id]={publicJournal:pub,privateJournal:priv};
 };
 const cssEPJournal=({shot,source,target,state,effects,journal})=>{
  tier.epJournals??={};if(tier.epJournals[shot.id])return tier.epJournals[shot.id];
  const slots=electroPulseCandidates(target,state,effects,electroPulseWeaponOrigin(source,shot)),out={...journal,damageDice:[]};
  if(!slots.length)out.epSkipped=true;
  else {
   if(target.kind==='fighter-flight'){const slot=choices[shot.id]?.epSlot;if(!slots.includes(slot))return {publicPending:{attackId:shot.id,type:'epSlot',actorId:source.owner_id,choices:slots}};out.epSlot=slot;}
   if(electroPulseCriticalCount(source,shot.mountId)){if(!die)fail('CSS EP requires server dice port');out.epCriticalRoll=rollDice(die,6,1,{actorId:source.owner_id,unitId:source.id,targetId:target.id,label:'Electro-Pulse Effect'})[0];}
  }
  return tier.epJournals[shot.id]=out;
 };
 const cssFlashJournal=({shot,states,cssStates,weapon,journal,incoming})=>{
  tier.flashJournals??={};const progress=tier.flashJournals[shot.id]??={public:[],private:{},used:{},publicDiceConsumed:{}};
  const publicDie=targetId=>{if(!die)fail('CSS Flash requires server dice port');return rollDice(die,20,1,{actorId:tier.snapshot.find(u=>u.id===shot.shipId).owner_id,unitId:shot.shipId,targetId,label:'Flash Hit Location'})[0];};
  // During subsequent tier replay existing journal entries are reused. Each
  // private recipient independently borrows the matching public location dice.
  const privateDie=targetId=>{const locations=progress.public.filter(e=>e.targetId===targetId&&e.type==='location'),i=progress.publicDiceConsumed[targetId]??0;if(i<locations.length){progress.publicDiceConsumed[targetId]=i+1;return locations[i].value;}const used=new Set(tier.hiddenUsed?.[targetId]??[]),index=tier.publicTape.findIndex((d,i)=>i>=(tier.hiddenStarts?.[shot.id]??tier.publicTape.length)&&!used.has(i)&&d.sides===20);if(index>=0){used.add(index);(tier.hiddenUsed??={})[targetId]=[...used];return tier.publicTape[index].value;}if(!die)fail('CSS Flash requires private dice port');return rollDice(die,20,1,{privateTo:tier.snapshot.find(u=>u.id===targetId).owner_id,unitId:targetId,label:'Private CSS Flash Location'})[0];};
  return resolveCSSFlash({ships:tier.snapshot,states,cssStates,shot,weapon,turn:tier.turn,publicJournal:journal,privateJournal:tier.privateJournal[shot.id],incoming,choices:choices[shot.id]?.flashChoices??{},progress,publicDie,privateDie});
 };
 const args={turn:tier.turn,scenario:tier.scenario,ships:tier.snapshot,attacks:tier.attacks,rollJournal:tier.publicJournal,cssDamageJournal:tier.privateJournal,defenderChoices:choices,cssDefenderChoices:privateChoices,cssBeamJournal,cssBurstJournal,cssEPJournal,cssFlashJournal};
 for(let i=0;i<=tier.attacks.length*3;i++){
  const r=adjudicateVorchanShipTier(args);
  if(r.complete)return {...r,privateChoices};
  const p=r.pending[0];
  if(!p?.privateCSS||interactivePrivate)return {...r,privateChoices};
  const a=tier.attacks.find(x=>x.id===p.attackId),u=tier.snapshot.find(x=>x.id===a.targetId);
  const key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming'}[p.type];
  if(!key||!p.choices?.length)fail('Incomplete private CSS journal');
  const prefs=cssOf(u)?.defenderPreferences??[];
  const value=prefs.find(x=>p.choices.includes(x))??p.choices[0];
  if(privateChoices[p.attackId]?.[key]===value)fail('Private CSS choice did not advance replay');
  privateChoices[p.attackId]={...privateChoices[p.attackId],[key]:value};
 }
 fail('CSS private replay choice limit exceeded');
}
