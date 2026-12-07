// Engineering review of a valuation draft. No runtime hull registration.
import {fixedSystemPower,generalSystemPower,dedicatedWeaponSupply,calculateReactorBudget} from '../../../shared/advanced-ship-state.mjs';
import {extraEWCost} from '../../../shared/preturn.mjs';
import {crewModifiers,crewHangarRate} from '../../../shared/crew-rules.mjs';
import {validateHangarBays,hangarBayDefinitions,bayAcceptsFighter,allocateHangarGroups} from '../../../shared/hangar-bays.mjs';
import {raceForHull,requireRaceCapability} from '../technology/race-registry.mjs';
import {buildScsLayout} from '../scs/scs-design-layout.mjs';
import {buildCombatDraft} from '../scs/scs-combat-draft.mjs';
import {verifiedBase} from '../valuation/valuation-quote.mjs';
const sum=a=>a.reduce((s,n)=>s+n,0),isInt=(n,min=0,max=10000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const own=(o,k)=>Object.hasOwn(o,k);
const sections=['forward','aft','port','starboard','primary'];
const craftTypes=['fighters','shuttles','assaultShuttles','breachingPods'];
export function engineeringReview({design,base,draft,scenario={}}){
 const profile=requireRaceCapability(raceForHull(base,draft.raceId),'engineering');raceForHull(design,profile.id);
 const checks=[],add=(category,status,code,detail)=>checks.push({category,status,code,detail});
 const review=(c,k,d)=>add(c,'review',k,d),block=(c,k,d)=>add(c,'blocked',k,d),pass=(c,k,d)=>add(c,'pass',k,d);
 const systems=design.scs.systems,byId=new Map(systems.map(s=>[s.id,s])),cards=new Map(design.weapons.map(w=>[w.id,w]));
 const baseFixed=fixedSystemPower(base),fixed=fixedSystemPower(design);
 const baselineDemand=sum(Object.values(baseFixed)),demand=sum(Object.values(fixed)),delta=demand-baselineDemand;
 const dedicated=dedicatedWeaponSupply(design),baseDedicated=dedicatedWeaponSupply(base),generalDelta=delta-dedicated.total+baseDedicated.total;
 const unchangedReactorSurplus=base.extraPower-generalDelta,requiredReactorIncrease=design.extraPower-unchangedReactorSurplus;
 const quality=draft.enhancements.some(x=>x.rule==='ultra_elite_crew')?'ultra-elite':draft.enhancements.some(x=>x.rule==='elite_crew')?'elite':'standard',crew=crewModifiers(quality);
 const year=draft.year,reactorIncrease=scenario.reactorIncrease??0,dedicatedReserve=scenario.dedicatedReserve??0,purchasedThrust=scenario.purchasedThrust??0,extraEW=scenario.extraEW??0,sustainedPower=scenario.sustainedPower??0;
 const disabled=scenario.deactivated??[];
 if(![reactorIncrease,dedicatedReserve,purchasedThrust,extraEW,sustainedPower].every(n=>isInt(n,0,200))||!Array.isArray(disabled)||new Set(disabled).size!==disabled.length||disabled.some(id=>!own(fixed,id)))throw new RangeError('Invalid engineering power scenario');
 for(const m of design.weaponMounts){const w=cards.get(m.weaponId),s=byId.get(m.id);if(!w||!s||s.kind!=='weapon'||s.weaponCardId!==m.weaponId||m.damageBoxes!==s.boxes||m.armour!==s.armour)block('SCS','mount-mismatch',m.id);if(!w||!isInt(w.powerRequired)||!own(fixed,m.id))block('Power','missing-weapon-power',m.id);}
 for(const s of systems.filter(s=>['sensor','jump-engine','jammer','shield','tractor'].includes(s.kind)))if(!own(fixed,s.id))review('Power','unrecorded-system-power',s.id+' has no explicit recoverable power value');
 for(const k of ['reactor','engine','sensor','command'])if(!systems.some(s=>s.kind===k))block('SCS','missing-core',k);
 if(requiredReactorIncrease!==0)review('Power','surplus-reconciliation','Declared surplus '+design.extraPower+' requires '+requiredReactorIncrease+' change in net supply relative to unchanged reference reactor and recorded load; no construction formula establishes it.');
 else pass('Power','surplus-reconciled','Declared surplus reconciles to reference using known power diamonds.');
 if(design.sensorStrength!==base.sensorStrength||!equal(systems.filter(s=>s.kind==='engine').map(s=>s.iconValue),base.scs.systems.filter(s=>s.kind==='engine').map(s=>s.iconValue)))review('Power','unquantified-core-change','Sensor/free-thrust changes may alter non-recoverable consumption; no source-derived factory power formula.');
 if(!equal(systems.filter(s=>s.kind==='reactor').map(s=>[s.boxes,s.armour]),base.scs.systems.filter(s=>s.kind==='reactor').map(s=>[s.boxes,s.armour])))review('Power','reactor-durability','Changed reactor durability does not establish additional power output.');
 // The source SCS surplus already includes all normal power. Do not subtract the entire demand again.
 const optionalReactor=draft.enhancements.some(x=>x.rule==='improved_reactor')?({medium:1,heavy_combat:2,capital:3,enormous:4}[design.class]??0):0;
 let enhancementValid=true;
 try{const e=profile.valuation.priceEnhancements(design,base.combatPoints,draft.enhancements,{allowUnofficial:draft.allowUnofficial,year,allowDraftTargets:true});for(const i of e.issues)review('Technology',i.code,i.detail);}
 catch(e){enhancementValid=false;block('Technology','enhancement-ineligible',e.message);}
 const reactorBonus=enhancementValid?optionalReactor:0;
 if(draft.enhancements.some(x=>!['elite_crew','ultra_elite_crew','improved_reactor'].includes(x.rule)))review('Engineering','optional-effects','Other optional upgrades are priced separately; their operational effects are not applied to this preview.');
 if(reactorIncrease||dedicatedReserve)review('Power','hypothetical-power','Manual reactor increase and dedicated reserve are hypothetical, not approved installed equipment or a cost.');
 const scenarioSurplus=unchangedReactorSurplus+reactorIncrease+reactorBonus;
 if(dedicated.total)review('Power','dedicated-supply','House rule: '+dedicated.total+' power assigned exclusively to normal weapon operation; not recoverable as ordinary surplus and not priced.');
 const deactivatable=Object.entries(generalSystemPower(design)).filter(([id])=>byId.get(id)?.kind!=='jump-engine').map(([id,power])=>({id,power,label:byId.get(id)?.displayName??id}));
 const maxRecovered=sum(deactivatable.map(s=>s.power));
 if(scenarioSurplus+crew.extraPower<0){
  if(scenarioSurplus+crew.extraPower+maxRecovered<0)block('Power','unrecoverable-deficit','Even all recorded eligible systems deactivated cannot cover the shortage.');
  else review('Power','deficit','Normal operation requires deactivation of systems; a deficit is not automatically an illegal hull.');
 }else pass('Power','normal-budget','Known normal load is covered in this preview.');
 let budget=null,scenarioError=null;
 try{
  if(disabled.some(id=>!deactivatable.some(x=>x.id===id)))throw new RangeError('Intact jump drives cannot be voluntarily deactivated in the current game');
  if(extraEW&&disabled.some(id=>byId.get(id)?.kind==='sensor'))throw new RangeError('Inactive sensors cannot purchase EW');
  budget=calculateReactorBudget({hull:{...design,extraPower:scenarioSurplus,crewQuality:quality},deactivated:disabled,purchasedThrust,ewPower:extraEWCost(design.sensorStrength+crew.sensorStrength,extraEW),sustainedPower,tractorPower:dedicatedReserve,allowShutdown:true});
  if(budget.reactorShutdown)scenarioError='Reactor shutdown: insufficient deactivation.';
 }catch(e){scenarioError=e.message;}
 const power={referenceSurplus:base.extraPower,referenceRecoverableDemand:baselineDemand,recoverableDemand:demand,demandDelta:delta,generalDemandDelta:generalDelta,dedicatedWeaponPower:dedicated.total,dedicatedByMount:dedicated.byMount,unchangedReactorSurplus,declaredSurplus:design.extraPower,requiredReactorIncrease,reactorBonus,crewBonus:crew.extraPower,scenarioSurplus:scenarioSurplus+crew.extraPower,deactivatable,maxRecovered,budget,scenarioError,weaponLoads:design.weaponMounts.map(m=>({id:m.id,name:cards.get(m.weaponId)?.name??m.weaponId,power:fixed[m.id]??null,armingTurns:cards.get(m.weaponId)?.armingTurns??null,firingIntervals:[...new Set((cards.get(m.weaponId)?.firingOptions??[]).map(o=>o.turns).filter(n=>Number.isSafeInteger(n)&&n>0))].sort((a,b)=>a-b),modes:cards.get(m.weaponId)?.modes??[]}))};
 const engine=systems.filter(s=>s.kind==='engine'),freeThrust=sum(engine.map(s=>isInt(s.iconValue,1)?s.iconValue:0))+crew.freeThrust,ratio=design.engineEfficiency;
 if(engine.some(s=>!isInt(s.iconValue,1))||!isInt(ratio?.power,1)||!isInt(ratio?.thrust,1))block('Movement','engine-rating','Missing or invalid engine rating/efficiency');
 const thrustBySection=Object.fromEntries(sections.map(k=>[k,sum(systems.filter(s=>s.kind==='thruster'&&s.section===k).map(s=>isInt(s.iconValue,1)?s.iconValue+crew.thrusterRating:0))]));
 if(systems.filter(s=>s.kind==='thruster').some(s=>!isInt(s.iconValue,1)))block('Movement','thruster-rating','Invalid thruster rating');
 if(!thrustBySection.aft||!thrustBySection.forward)review('Movement','directional-thrust','One longitudinal thrust direction has no recorded capacity.');
 const accelerationCost=design.accelerationCost;
 if(!Number.isFinite(accelerationCost)||accelerationCost<=0)block('Movement','accel-cost','Invalid acceleration cost');
 for(const k of ['turnCost','turnDelay'])if(!Array.isArray(design[k])||design[k].length!==12||design[k].some(n=>!isInt(n)))block('Movement','manoeuvre-table',k+' needs twelve nonnegative entries');
 for(const k of ['pivotCost','rollCost'])if(!equal(design[k],base[k]))review('Movement','manoeuvre-change',k+' requires source review');
 const referenceThrust=Object.fromEntries(sections.map(k=>[k,sum(base.scs.systems.filter(s=>s.kind==='thruster'&&s.section===k).map(s=>s.iconValue+crew.thrusterRating))]));
 if(!equal(thrustBySection,referenceThrust))review('Movement','thruster-direction','Section totals are indicative, not verified individual thrust directions or turn allocation.');
 const movement={freeThrust,ratio,thrustBySection,accelerationCost,maxPurchasedThrust:budget&&!budget.reactorShutdown&&ratio?.power>0?Math.floor((budget.unusedPower+budget.thrustPower)*ratio.thrust/ratio.power):null,nominalSpeedChange:accelerationCost>0?Math.floor(freeThrust/accelerationCost):null,turnCost:design.turnCost,turnDelay:design.turnDelay,pivotCost:design.pivotCost,rollCost:design.rollCost};
 const h=design.hangar??{},bays=hangarBayDefinitions(design),capacity=sum(systems.filter(s=>s.kind==='hangar').map(s=>s.boxes)),slots=sum(craftTypes.map(k=>h[k]??0))+(profile.id==='minbari'?(h.flyers??0):0);
 if(profile.id==='minbari'&&h.flyers){if(!isInt(h.flyers)||h.flyers!==design.combatFlyers?.capacity)block('Hangar','flyer-capacity','Flyer capacity must match recorded craft profile');review('Hangar','flyer-reservation','Combat flyer slots reserved; purchase, servicing and launch allocation are not part of this draft review.');}
 if(profile.id==='narn'){review('Specialist','narn-construction','Narn draft hulls require separate source-backed design approval; no custom activation.');if(h.assaultShuttles)review('Hangar','assault-reservation','Assault shuttle slots reserved; craft purchase and launch allocation are outside draft valuation.');for(const m of design.weaponMounts.filter(m=>['energy-mine','ion-torpedo','pulsar-mine','burst-beam','mag-gun'].includes(m.weaponId)))review('Specialist','narn-specialist-weapon',m.id+' · '+m.weaponId+' requires separate arming, placement and conditional combat review; no independent CP price.');}
 if(profile.id==='minbari')review('Specialist','minbari-construction','Gravitic manoeuvres, jammer placement and specialist weapon effects require source-backed design approval; no custom activation.');
 for(const i of validateHangarBays(design))block('Hangar','bay-mismatch',i.path+': '+i.message);
 if(craftTypes.some(k=>!isInt(h[k]??0)))block('Hangar','invalid-capacity','Invalid typed small-craft capacity');
 if(slots>capacity)block('Hangar','physical-capacity','Declared '+slots+' craft slots exceed '+capacity+' physical hangar boxes.');
 else if(slots!==capacity)review('Hangar','slot-discrepancy','Declared craft slots differ from physical boxes; check source layout or reserved spaces.');
 else pass('Hangar','capacity-matched','Physical hangar boxes match declared craft slots.');
 if(slots&&(!isInt(design.hangarRate,1)||!bays.length))block('Hangar','launch-rate','Missing launch rate or physical hangar.');
 const fighters=draft.fighters??[],groups=[];
 for(const f of fighters){
  const card=profile.fighterInventory().find(c=>c.id===f.id);
  if(!card||!profile.fighterCompatible(design,card)||!isInt(f.count,1,120)){block('Hangar','fighter-incompatible',f.id);continue;}
  if(year!=null&&Number.isInteger(card.serviceYear)&&year<card.serviceYear)block('Technology','fighter-before-service',card.name+' enters service '+card.serviceYear);
  if(!Number.isInteger(card.serviceYear))review('Technology','unknown-fighter-year',card.name);
  for(let n=0;n<f.count;n+=6)groups.push({id:f.id+':'+n,craft:Array.from({length:Math.min(6,f.count-n)},()=>({kind:'fighter',flightType:f.id,fighterClass:card.class}))});
 }
 const fighterCount=sum(fighters.map(f=>f.count));
 if(fighterCount>(h.fighters??0))block('Hangar','fighter-capacity','Purchased fighters exceed declared fighter slots.');
 let allocations=null;
 if(bays.length&&bays.length<=4&&groups.length&&groups.length<=12&&fighterCount<=(h.fighters??0)&&slots<=capacity){try{allocations=allocateHangarGroups(design,bays,groups);}catch(e){block('Hangar','bay-allocation',e.message);}}
 else if(groups.length)review('Hangar','bay-review','Explicit flight allocation requires further review.');
 const hangar={physicalCapacity:capacity,declaredSlots:slots,fighterCapacity:h.fighters??0,fighterCount,launchRate:design.hangarRate??0,bays:bays.map(b=>({...b,effectiveRate:isInt(b.launchRate)&&isInt(b.capacity)?crewHangarRate(b.launchRate,b.capacity,quality):null})),allocations};
 if(year==null)review('Technology','year-unset','Scenario year not supplied.');
 else{
  if(Number.isInteger(base.serviceYear)&&year<base.serviceYear)block('Technology','hull-before-service','Reference hull enters service '+base.serviceYear);
  if(base.servicePeriod?.end!=null&&year>base.servicePeriod.end)review('Technology','outside-service-period','Reference configuration service period ends '+base.servicePeriod.end);
  for(const op of draft.operations.filter(o=>o.templateId)){
   const donor=verifiedBase(op.templateId.split('|')[0],profile.id).hull;
   if(Number.isInteger(donor.serviceYear)&&year<donor.serviceYear)review('Technology','donor-date','Selected template from '+donor.name+' ('+donor.serviceYear+'); earlier equipment introduction not established.');
  }
 }
 const jumps=systems.filter(s=>s.kind==='jump-engine');
 if(jumps.length>1)review('Specialist','multiple-jump','Multiple jump engines need a reviewed dependency profile.');
 if(jumps.length&&!isInt(design.jumpDelay,1)||!jumps.length&&design.jumpDelay!=null&&design.jumpDelay!==0)block('Specialist','jump-dependency','Jump engine and delay must agree.');
 if(design.elint&&!systems.some(s=>s.kind==='sensor'))block('Specialist','elint-dependency','ELINT requires sensors.');
 if(!equal(design.elint,base.elint)||!equal(design.agile,base.agile)||!equal(design.jumpDelay,base.jumpDelay))review('Specialist','changed-capability','New ELINT/agile/jump capability requires separate engineering and rules approval.');
 if(design.fleetInitiativeBonus||design.minesweeper||design.chameleonSensors||design.specialRules||design.commandRedundancy||design.graviticDrive)review('Specialist','specialist-source','Inherited specialist capabilities require explicit design review.');
 try{const g=buildScsLayout(design,base,draft.layout??[]);for(const i of g.issues)block('SCS',i.code,i.ids.join(', '));if(g.geometryComplete)pass('SCS','geometry','Damage track placement and counts reconcile.');}
 catch(e){block('SCS','layout',e.message);}
 try{const c=buildCombatDraft(design,base,draft.combat??{});for(const i of c.issues)block('SCS',i.code,[i.id,i.section,i.roll,i.token].filter(x=>x!=null).join(' '));if(c.coverageComplete)pass('SCS','combat-coverage','Arc and D20 coverage structurally complete.');}
 catch(e){block('SCS','combat',e.message);}
 review('Engineering','physical-design','No source-backed construction mass/volume or absolute reactor-output model. Physical fit and final approval are manual.');
 const counts=Object.fromEntries(['pass','review','blocked'].map(k=>[k,checks.filter(c=>c.status===k).length]));
 return {version:'1.2',kind:'engineering-review',referenceId:base.id,name:design.name,approved:false,status:counts.blocked?'blocked':'review-required',counts,checks,power,movement,hangar,quality,scenario:{reactorIncrease,dedicatedReserve,purchasedThrust,extraEW,sustainedPower,deactivated:disabled}};
}
