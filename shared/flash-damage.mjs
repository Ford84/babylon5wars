import {baseSystemInSection} from './worthus-layout.mjs';
import {fighterTendrilChoice} from './shadow-fighter-bombs.mjs';
import {primaryOnlyShadow} from './specialist-combat-state.mjs';
import {fighterShieldStrength} from './fighter-advanced-defences.mjs';
import {isStarbase,baseBearingSections,systemDamageCapacity,chooseBaseSection} from './starbase-rules.mjs';
import {sourceHitLocationOverride} from './source-hit-location.mjs';
import {lcvFacingHitCandidates} from './lcv-hit-geometry.mjs';
// Rules Compendium, Flash Mode; Kitchen Sink §§5.6.5, 7.4.4 and 8.9.
// Replays server-owned hit-location dice and defender choices from a single immutable attack.
import {hullProfile} from './hull-registry.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {damageSystemCandidates,applyFlashSystem} from './vorchan-damage.mjs';
import {fighterFlightStatus,resolveFighterVolleys} from './centauri-combat-data.mjs';
import {applyShuttleVolleys} from './flyer-shuttle.mjs';
import {defensiveDamage,shieldForAttack,shieldSelectionForAttack} from './advanced-defences.mjs';
import {selectedFiringOption} from './weapon-rate-of-fire.mjs';
import {enhancementDamageDice} from './ship-enhancement-rules.mjs';
import {weaponDamageAfterRange} from './weapon-damage-range.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {applyRegenerativeAttack,regenerativeFacing} from './regenerative-combat.mjs';
const dirs=['forward','aft','port','starboard'],fail=m=>{throw new RangeError(m)},int=n=>Number.isSafeInteger(n);
const hull=u=>hullProfile(u.public_state?.libraryId??u.private_state?.trial?.libraryId);
const active=(u,s)=>s&&!s.shipDestroyed&&!u.withdrawn&&(u.kind!=='fighter-flight'||fighterFlightStatus(s).activeCount>0);
export function antimatterDamage(weapon,attack,effects={}){
 const p=selectedFiringOption(weapon)?.accuracyDamage;
 if(!p||!int(p.multiplier)||!int(p.bonus)||!int(attack.targetNumber)||!int(attack.roll)||attack.roll<1||attack.roll>20)fail('Missing verified antimatter accuracy formula or attack roll');
 const margin=attack.targetNumber-attack.roll;
 if(margin<0||attack.hit===false)return {flash:true,weaponId:weapon.id,mode:'Flash',margin,x:0,raw:0,damage:0,collateral:0,dice:[],multiplier:p.multiplier,bonus:p.bonus,criticalReduction:0};
 const uncapped=Math.max(0,margin-(effects.antimatterDamageReduced?2:0)),x=p.maximumX===null?uncapped:Math.min(uncapped,p.maximumX);
 const raw=p.multiplier*x+p.bonus;
 if(!int(raw)||raw<0)fail('Invalid antimatter damage result');
 return {flash:true,weaponId:weapon.id,mode:'Flash',margin,x,raw,damage:raw,collateral:Math.floor(raw/4+0.5),dice:[],multiplier:p.multiplier,bonus:p.bonus,criticalReduction:effects.antimatterDamageReduced?2:0};
}
// Non-antimatter Flash (Mag Gun): physical damage is rolled only on a hit.
export function flashDamage(weapon,attack,effects={},dice=[],sourceHull={},range=0){
 const option=selectedFiringOption(weapon);
 if(option?.accuracyDamage)return antimatterDamage(weapon,attack,effects);
 if(!['mag-gun','flak-cannon'].includes(weapon.id)||!option?.damageDice)fail('Unreviewed rolled Flash weapon');
 const matter=weapon.id==='flak-cannon';
 if(attack.hit===false)return {flash:true,weaponId:weapon.id,mode:'Flash',raw:0,damage:0,collateral:0,dice:[],...(matter?{matter:true}:{plasma:true})};
 const {count,sides,bonus}=option.damageDice,loss=effects.damageLoss??0;
 if(!int(loss)||loss<0||!Array.isArray(dice)||dice.length!==count||dice.some(x=>!int(x)||x<1||x>sides))fail('Invalid Flash damage dice');
 const effectiveDice=enhancementDamageDice(sourceHull,dice,sides,loss),raw=effectiveDice.reduce((n,x)=>n+x,bonus);
 const damage=weaponDamageAfterRange(raw,range,option.damageDice);
 return {flash:true,weaponId:weapon.id,mode:'Flash',raw:damage,damage,collateral:matter?Math.floor(damage/4):Math.floor(damage/4+0.5),dice:[...dice],effectiveDice,...(matter?{matter:true}:{plasma:true}),formula:{...option.damageDice,damageLoss:loss},range};
}
export function flashRecipients(units,target){
 return [target,...units.filter(x=>x.id!==target.id&&!x.withdrawn&&x.q===target.q&&x.r===target.r).sort((a,b)=>a.id.localeCompare(b.id))];
}
class AwaitFlash extends Error{constructor(prompt){super('Flash decision required');this.prompt=prompt;}}
export function replayFlashAttack({units,states,attack,weapon,turn=1,journal=[],incoming=null,damageDice=[],areaPlan=null,missileFlash=null,baseSectionLedger={},recipientIds=null}){
 if(!Array.isArray(journal)||!Array.isArray(units))fail('Invalid Flash journal');
 const source=units.find(x=>x.id===attack.shipId),target=units.find(x=>x.id===attack.targetId);
 if(!source||!target)fail('Unknown Flash attack endpoints');
 if(missileFlash&&(!int(missileFlash.damage)||missileFlash.damage<0||!missileFlash.origin))fail('Invalid Flash missile');
 const effects=source.private_state?.trial?.condition?.effects?.weapons?.[attack.mountId]??{},range=Math.max(Math.abs(source.q-target.q),Math.abs(source.r-target.r),Math.abs(source.q+source.r-target.q-target.r)),damage=areaPlan?{flash:true,weaponId:'energy-mine',mode:'Flash',raw:areaPlan.reduce((n,x)=>n+x.damage,0),damage:areaPlan.reduce((n,x)=>n+x.damage,0),collateral:0,dice:[]}:missileFlash?{flash:true,weaponId:missileFlash.weaponId??'ship-missile-F',mode:'Flash',raw:missileFlash.damage,damage:missileFlash.damage,collateral:Math.floor(missileFlash.damage/4+.5),dice:[]}:flashDamage(weapon,attack,effects,damageDice,hull(source)??{},range),category=areaPlan?'ballistic':missileFlash?(missileFlash.category??'ballistic'):damage.matter?'matter':damage.plasma?'plasma':'antimatter';
 if(damage.matter&&target.kind!=='fighter-flight')fail('Flak offensive fire requires a fighter flight');
 const next=structuredClone(states),trace=[],exposures=[];let cursor=0,ledger=structuredClone(baseSectionLedger);
 const request=(type,u,choices,extra={})=>{
  const actorId=type==='location'?source.owner_id:u.owner_id,prompt={type,actorId,targetId:u.id,label:u.label??u.id,choices,...extra};
  const e=journal[cursor++];
  if(!e)throw new AwaitFlash(prompt);
  if(e.type!==type||e.targetId!==u.id)fail('Flash journal decision does not match the current target');
  if(type==='location'){if(!int(e.value)||e.value<1||e.value>20)fail('Invalid Flash location die');}
  else if(!choices.includes(e.value))fail('Invalid Flash defender choice');
  return e.value;
 };
 const areaFor=u=>areaPlan?.find(x=>x.targetId===u.id);
 const originFor=u=>areaPlan?{...source,...areaFor(u).directionFrom,sameHexPrevious:{}}:missileFlash?{...source,...missileFlash.origin}:source;
 const aspect=(u,collateral)=>{
  if(!areaPlan&&!missileFlash&&u.id===source.id)return request('aspect',u,dirs,{collateral});
  const origin=originFor(u),g=!areaPlan&&attack.collateralAspect&&u.id===target.id?attack.collateralAspect:facingDirections(origin,u,{sameHexPrevious:origin.sameHexPrevious?.[u.id]});
  if(!g.requiresChoice)return g.direction;
  const choices=g.choices?.length?g.choices:dirs;
  return u.id===target.id&&choices.includes(incoming)?incoming:request('aspect',u,choices,{collateral});
 };
 const fighter=(u,s,slot,amount,direction,collateral)=>{
  if(!amount||!fighterFlightStatus(s).activeSlots.includes(slot))return s;
  const sourceHull=hull(source),opts={slot,direction,volleys:[amount],...(damage.plasma?{plasma:true}:{}),...(damage.matter?{matter:true}:{}),weaponCategory:category,weaponOrigin:weaponTechnologyOrigin(weapon,sourceHull),flash:true,shieldStrength:fighterShieldStrength(u),turn,attackId:JSON.stringify([attack.id??attack.shipId,slot])};let r=resolveFighterVolleys(s,{...opts,requireShadowTendrilChoice:true});
  if(r.requiresChoice){const value=request('fighter-tendril',u,r.choices,{collateral,slot,remaining:r.netDamage});r=resolveFighterVolleys(s,{...opts,shadowTendrilChoices:[fighterTendrilChoice(value)]});}
  trace.push(...r.results.map(t=>({...t,targetId:u.id,collateral})));return r.flight;
 };
 try{
  if(damage.raw>0)for(const u of (areaPlan?areaPlan.map(x=>units.find(y=>y.id===x.targetId)).filter(Boolean):flashRecipients(units,target)).filter(u=>recipientIds===null||recipientIds.includes(u.id))){
   let s=next[u.id],collateral=!areaPlan&&u.id!==target.id,amount=areaPlan?areaFor(u).damage:collateral?damage.collateral:damage.raw;
   if(!active(u,s)||!amount||damage.matter&&u.kind!=='fighter-flight')continue;
   if(u.kind==='shuttle'||u.kind==='combat-flyer'){
    const r=applyShuttleVolleys(u,s,{damage:amount,...(damage.plasma?{plasma:true}:{})});next[u.id]=r.state;trace.push(...r.trace.map(t=>({...t,targetId:u.id,collateral})));continue;
   }
   const direction=aspect(u,collateral);
   if(u.kind==='fighter-flight'){
    const slots=fighterFlightStatus(s).activeSlots;
    if(areaPlan){for(const slot of slots)s=fighter(u,s,slot,amount,direction,false);next[u.id]=s;continue;}
    const primary=collateral?null:slots.length===1?slots[0]:request('fighter',u,slots,{collateral,amount});
    if(primary!==null)s=fighter(u,s,primary,amount,direction,false);
    for(const slot of slots.filter(x=>x!==primary))s=fighter(u,s,slot,damage.collateral,direction,true);
    next[u.id]=s;continue;
   }
   const h=hull(u);if(!h)fail('Flash target has no reviewed ship hull');
   const adaptive=u.private_state?.trial?.advancedSystems?.adaptiveArmour;
   let shield;
   if(areaPlan){const args={attacker:originFor(u),target:u,turn},selection=shieldSelectionForAttack(args);shield=selection.requiresChoice?shieldSelectionForAttack({...args,selectedId:request('shield',u,selection.choices.map(x=>x.id),{amount})}).shield:selection.shield;}
   else if(missileFlash&&u.id!==target.id){const args={attacker:originFor(u),target:u,turn},selection=shieldSelectionForAttack(args);shield=selection.requiresChoice?shieldSelectionForAttack({...args,selectedId:request('shield',u,selection.choices.map(x=>x.id),{amount})}).shield:selection.shield;}
   else shield=u.id===target.id?attack.breakdown?.shield:u.id===source.id?null:shieldForAttack({attacker:source,target:u,turn,weapon});
   if(h.regenerativeShields){
    const origin=originFor(u),geometry=facingDirections(origin,u,{sameHexPrevious:origin.sameHexPrevious?.[u.id]});
    let relative=geometry.relative,faceChoice;
    if(!Number.isFinite(relative)){
     faceChoice=request('regenerative',u,dirs,{collateral,amount});
     relative=({forward:0,starboard:90,aft:180,port:270})[faceChoice];
    }else{
     try{regenerativeFacing(relative);}catch{
      const index=Math.floor((((relative%360)+360)%360+45)/90)%4,faces=['forward','starboard','aft','port'];
      faceChoice=request('regenerative',u,[faces[(index+3)%4],faces[index]],{collateral,amount});
     }
    }
    const regen=applyRegenerativeAttack({state:s,hull:h,damage:{damage:amount},relative,faceChoice,attackerKind:source.kind??'ship',range:Math.max(Math.abs(origin.q-u.q),Math.abs(origin.r-u.r),Math.abs(origin.q+origin.r-u.q-u.r)),weapon});
    s=regen.state;amount=regen.damage.damage;
   }
   const protection=defensiveDamage({damage:amount,shield,adaptiveArmour:adaptive,weaponCategory:category});
   if(adaptive&&protection.damage>0)exposures.push({targetId:u.id,attackId:attack.id,weaponCategory:category,damageBeforeArmour:protection.damage});
   amount=protection.damage;
   let section=direction;
   if(isStarbase(h)){
    const origin=originFor(u),g=!areaPlan&&attack.collateralAspect&&u.id===target.id?attack.collateralAspect:facingDirections(origin,u,{sameHexPrevious:origin.sameHexPrevious?.[u.id]});
    // Same-hex blasts lacking a previous entry have no unique incident
    // bearing. Ask the defender for a physical section rather than treating
    // an arbitrary mobile hull aspect as a section of a three/five-sided base.
    const choices=Number.isFinite(g.relative)?baseBearingSections(h,g.relative):Object.keys(h.hitCharts).filter(k=>k!=='primary');
    if(Number.isFinite(g.relative)){
     const args={hull:h,bearing:g.relative,attackerId:source.id,targetId:u.id,turn,ledger,allowDifferentBearing:true};
     let result=chooseBaseSection(args);if(result.requiresChoice)result=chooseBaseSection({...args,selection:request('section',u,result.choices,{collateral,amount})});section=result.section;ledger=result.ledger;
    }else section=choices.length===1?choices[0]:request('section',u,choices,{collateral,amount});
   }else if(!h.hitCharts[section]){
    if(h.hitCharts.forward&&h.hitCharts.aft&&['port','starboard'].includes(section)){
     const origin=originFor(u),g=!areaPlan&&!missileFlash&&u.id===source.id?null:facingDirections(origin,u,{sameHexPrevious:origin.sameHexPrevious?.[u.id]});
     section=Number.isFinite(g?.relative)&&Math.abs(g.relative-90)>1e-8&&Math.abs(g.relative-270)>1e-8?(g.relative<90||g.relative>270?'forward':'aft'):request('section',u,['forward','aft'],{collateral,amount});
    }else section='primary';
   }
   const systems=new Map(h.scs.systems.map(x=>[x.id,x])),alive=id=>systems.has(id)&&s.tracks[id]&&s.tracks[id].marked<systemDamageCapacity(h,systems.get(id));
   const chartIds=chart=>[...new Set((h.hitCharts[chart]??[]).flatMap(([, ,token])=>token==='primary'?[]:damageSystemCandidates(token,chart,h.id)))];
   const outer=[...new Set([...chartIds(section),...h.scs.systems.filter(x=>baseSystemInSection(h,x,section)).map(x=>x.id)])];
   // The shared damage boundary now resolves optional hardened Flash armour.
   while(amount>0&&!s.shipDestroyed){
    const chart=section==='primary'||s.sectionsLost?.includes(section)||!outer.some(alive)?'primary':section,chartRows=h.hitCharts[chart];
    if(!chartRows)fail('Missing Flash hit chart');
    if(!chartIds(chart).some(alive)){if(chart==='primary')break;fail('Surviving facing systems have no verified Flash location');}
    const roll=request('location',u,[],{chart,remaining:amount,collateral});
    const override=sourceHitLocationOverride(h,direction,roll);
    let token=override?.token??chartRows.find(([lo,hi])=>roll>=lo&&roll<=hi)?.[2];
    if(primaryOnlyShadow(h)&&token==='shadow_reroll'){const second=request('location',u,[],{chart,remaining:amount,collateral});token=chartRows.find(([lo,hi])=>second>=lo&&second<=hi)?.[2];if(token==='shadow_reroll')token='pilot';}
    if(!token)fail('Invalid Flash hit chart result');
    const choices=lcvFacingHitCandidates({hull:h,candidates:override?override.candidates.filter(alive):token==='primary'?[]:damageSystemCandidates(token,chart,h.id).filter(alive),attacker:originFor(u),target:u});
    if(!choices.length){trace.push({targetId:u.id,collateral,chart,roll,token,reroll:true,reason:token==='primary'?'Primary blocked while facing section survives':'No surviving system at rolled location',remaining:amount});continue;}
    const systemId=choices.length===1?choices[0]:request('system',u,choices,{chart,roll,token,remaining:amount,collateral});
    const diffuserJournal=[];const args={state:s,systemId,turn,attackerId:source.id,incoming:direction,diffuserJournal,damage:amount,adaptiveArmour:protection.adaptiveArmour??0,plasma:!!damage.plasma,weaponCategory:category,weaponOrigin:weaponTechnologyOrigin(weapon,hull(source)),attackerProfile:hull(source)};
    let r=applyFlashSystem(args);while(r.requiresChoice&&r.choiceType==='diffuser'){diffuserJournal.push(request('diffuser',u,r.choices,{chart,remaining:amount,collateral,systemId,netDamage:r.netDamage}));r=applyFlashSystem(args);}
    s=r.state;next[u.id]=s;amount=r.remaining;trace.push(...r.trace.map(t=>({...t,targetId:u.id,collateral,chart:override?.section??chart,roll,token,remaining:amount})));
   }
   next[u.id]=s;
  }
 }catch(e){if(e instanceof AwaitFlash)return {complete:false,states:next,damage,trace,exposures,baseSectionLedger:ledger,pending:e.prompt};throw e;}
 if(cursor!==journal.length)fail('Unused Flash journal entries');
 return {complete:true,states:next,damage,trace,exposures,baseSectionLedger:ledger,pending:null};
}
