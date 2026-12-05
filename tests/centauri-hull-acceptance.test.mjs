import {carrierSmallCraftMarkers} from '../shared/scs-markers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile,hullThrusters} from '../shared/hull-registry.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {createBattle,executeBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {newCondition,effectiveCondition,projectTrial,criticalChecksForShip,finishShipTurn} from '../shared/ship-condition.mjs';
import {damageSystemCandidates,vorchanHitToken,applyVorchanStandardVolley,initialVorchanDamage,vorchanPostTurnStructureLoss,vorchanDamageProfile,rollVorchanDamage} from '../shared/vorchan-damage.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {variableRate} from '../shared/weapon-rate-of-fire.mjs';
import {passivePowerChoices} from '../shared/advanced-ship-state.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {applyVorchanStage} from '../shared/vorchan-stage-server.mjs';
import {launchOptions,commitShipBallistics,powerBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {tractorOptions,commitTractorOrders,resolveTractorOrders} from '../shared/battle-tractors.mjs';
import {fighterPurchase,fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {SITARA_FLIGHT_DATA as SITARA,SENTRI_FLIGHT_DATA as SENTRI,RAZIK_FLIGHT_DATA as RAZIK} from '../shared/fighter-catalog.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {prepareFighterExchange,advanceFighterExchange} from '../shared/fighter-combat.mjs';
import {prepareFighterShipAttack} from '../shared/fighter-ship-combat.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
const slugs=['altaron','altarian','altarian-magnus','darkner','darmoti','elutarian','haven','kutai','octurion','sulust','vasachi'];
const id=s=>s==='altaron'?'centauri-altaron-v2-2e-v4':'centauri-'+s+'-v2-2e-sf',directions=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
const mod=(n,m)=>(n%m+m)%m,trial=s=>s.private_state.trial;
const row=(sid,owner,h,q,r,facing,speed=0)=>({id:sid,owner_id:owner,label:h.name,q,r,facing,speed,private_state:{trial:{...newVorchanTrialState(sid,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision}}});
const die=(n,ctx={})=>n===20?(String(ctx.label).includes('Initiative')&&ctx.actorId==='p2'?20:1):Math.min(n,5);
const make=(h,passive=false,speed=0)=>createBattle([row('a','p1',h,5,10,1,speed),row('b','p2',LIB,8,10,4)],[{user_id:'p1'},{user_id:'p2',...(passive?{role:'passive'}:{})}],'standard',{operations:true,combatFlow:'automatic',...(passive?{passivePlayerId:'p2'}:{})});
const rate=w=>variableRate(w)?{rateOfFireTurns:w.firingOptions[0].turns}:{};
const power=(s,owner)=>{const a=s.ships.find(x=>x.owner_id===owner),t=trial(a),e=effectiveCondition(t,s.turn);return {type:'power',...passivePowerChoices(hullProfile(t.libraryId),t,s.turn,e.destroyedSystems,e.reactorLoss)};};
for(const slug of slugs){
 const h=hullProfile(id(slug));assert.ok(h,'Missing registered hull '+slug);
 test(slug+': every printed hit-chart outcome resolves to a physical damage track and applies armour',()=>{
  const state=initialVorchanDamage(h.id);
  for(const [section,chart] of Object.entries(h.hitCharts))for(let roll=1;roll<=20;roll++){
   const args={incoming:section==='primary'?'forward':section,forcedChart:section,locationRoll:roll,primaryRoll:1,libraryId:h.id};
   const hit=vorchanHitToken(args);assert.equal(hit.requiresChoice,false);
   assert.ok(hit.candidates.length,JSON.stringify({section,roll,hit}));
   for(const candidate of hit.candidates){
    const sys=h.scs.systems.find(x=>x.id===candidate);assert.ok(sys);
    const result=applyVorchanStandardVolley({...args,state,damage:sys.armour+1,systemChoice:candidate});
    assert.equal(result.requiresChoice,false);
    assert.equal(result.state.tracks[candidate].marked,1,JSON.stringify({section,roll,candidate}));
    assert.equal(state.tracks[candidate].marked,0);
   }
  }
  // Force a section loss and verify every physical track in that section is lost.
  for(const st of h.scs.systems.filter(x=>x.kind==='structure'&&x.section!=='primary')){
   const next=vorchanPostTurnStructureLoss({...state,destroyedSections:[st.section]});
   for(const s of h.scs.systems)assert.equal(next.tracks[s.id].marked,s.section===st.section?s.boxes:0);
  }
 });
 test(slug+': all mounts exercise arcs, gun declarations, damage dice and readiness',()=>{
  const s=make(h),a=s.ships[0],b=s.ships[1],t=trial(a);
  for(const m of h.weaponMounts){
   const w=h.weapons.find(x=>x.id===m.weaponId);let allowed=0;
   for(let f=0;f<6;f++)for(const rolled of [false,true])for(let k=0;k<6;k++){
    const [q,r]=directions[k],angle=mod((rolled?-1:1)*(k-f)*60,360);
    const expected=mod(angle-m.arc.start,360)<=m.arc.coverageDegrees;
    const actual=physicalMountArc({shooter:{...a,facing:f,public_state:{...a.public_state,rolled}},target:{...b,q:a.q+q*3,r:a.r+r*3},arc:m.arc}).allowed;
    assert.equal(actual,expected,m.id+' facing '+f+' lane '+k);
    if(actual)allowed++;
   }
   assert.ok(allowed);
   if(w.id==='ballistic-torpedo'){assert.equal(t.ballisticLaunchers[m.id].stored,6);continue;}
   const direction=directions.find(([q,r])=>physicalMountArc({shooter:a,target:{...b,q:a.q+q*3,r:a.r+r*3},arc:m.arc}).allowed);
   const target={...b,q:a.q+direction[0]*3,r:a.r+direction[1]*3};
   const interval=rate(w),shot={shipId:a.id,mountId:m.id,gun:1,...interval,...(w.id==='guardian-array'?{role:'defensive'}:{role:'offensive',targetId:b.id,order:1})};
   assert.equal(validateFireDeclaration({playerId:'p1',ships:[a,target],turn:1,fire:{shots:[shot]}}).shots.length,1);
   assert.equal(weaponReadiness({trial:t,mountId:m.id,turn:1,...interval}).ready,true,m.id);
   const profile=vorchanDamageProfile({libraryId:h.id,mountId:m.id,range:1,mode:w.modes[0],chargeTurns:w.firingOptions[0].turns});
   const result=rollVorchanDamage({libraryId:h.id,mountId:m.id,range:1,mode:w.modes[0],chargeTurns:w.firingOptions[0].turns,dice:Array(profile.formula.count).fill(profile.formula.sides)});
   assert.ok(result.damage>0);
   const damaged=structuredClone(t);damaged.condition.damage.tracks[m.id].marked=h.scs.systems.find(x=>x.id===m.id).boxes;
   assert.equal(weaponReadiness({trial:projectTrial(damaged,1),mountId:m.id,turn:1,...interval}).ready,false);
  }
 });
 test(slug+': authoritative battle completes two turns with a real offensive shot and movement',()=>{
  let s=make(h,true),fired=0,moved=0,damageSeen=false;
  for(let guard=0;guard<160&&s.turn<=2&&s.status==='active';guard++){
   assert.deepEqual(requiredActors(s),['p1'],'Unexpected decision at '+s.phase);
   const a=s.ships[0],b=s.ships[1],t=trial(a);let command;
   switch(s.phase){
    case 'power':command=power(s,'p1');break;
    case 'initiative':command={type:'initiative',unitId:'a'};break;
    case 'ballistic_launch':command={type:'ballistic-launch',shipId:'a',orders:[]};break;
    case 'ew_commit':command={type:'ew',defensive:0,offensive:{b:Math.min(2,h.sensorStrength)}};break;
    case 'jump_formation':command={type:'jump',open:false};break;
    case 'vortex_closure':command={type:'vortex',maintain:false};break;
    case 'movement':{
     if(!moved){const option=movementOptions(a,s.turn).find(o=>o.name==='Accelerate +1');assert.ok(option,'Missing acceleration');command={type:'move',action:option.choices[0].action};moved++;break;}
     command=t.movement.state.remaining?{type:'move',action:{type:'advance',hexes:t.movement.state.remaining}}:{type:'movement-done'};break;
    }
    case 'fire_commit':{
     const m=h.weaponMounts.find(m=>!['ballistic-torpedo','guardian-array'].includes(m.weaponId)&&physicalMountArc({shooter:a,target:b,arc:m.arc}).allowed&&weaponReadiness({trial:t,mountId:m.id,turn:s.turn,...rate(h.weapons.find(w=>w.id===m.weaponId))}).ready);
     const shots=m&&!fired?[{shipId:'a',mountId:m.id,gun:1,role:'offensive',targetId:'b',order:1,...rate(h.weapons.find(w=>w.id===m.weaponId))}]:[];
     fired+=shots.length;command={type:'fire',fire:{shots}};break;
    }
    case 'fire_resolution':{
     if(s.resolution){const r=s.resolution;command={type:r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice',stage:r.stage,attackId:r.attack.id,...(r.candidates?.length?{value:r.candidates[0]}:{})};}
     else if(s.combatStarted){const p=s.pending[0];command={type:'damage-choice',attackId:p.attackId,value:p.choices[0]};}
     else command={type:'defence',assignments:[]};
     break;
    }
    case 'hangar':command={type:'hangar'};break;
    case 'link_unlink':command={type:'tractor-orders'};break;
    case 'critical_resolution':{const r=s.criticalResolution;command={type:r.stage.endsWith('_roll')?'critical-roll':'critical-ok',stage:r.stage,checkId:r.check.id};break;}
    default:assert.fail('Unexpected phase '+s.phase);
   }
   try{s=executeBattle(s,'p1',command,die);}catch(e){throw new Error(slug+' turn '+s.turn+' phase '+s.phase+' command '+JSON.stringify(command)+': '+e.message,{cause:e});}
   damageSeen ||= Object.values(trial(s.ships[1]).condition.damage.tracks).some(x=>x.marked>0);
   assert.doesNotThrow(()=>battleView(s,'p1'));
  }
  assert.equal(s.turn,3);assert.equal(fired,1);assert.equal(moved,1);assert.ok(damageSeen,'Offensive shot must cause damage');
 });
}
test('Altarian family purchase restrictions, Octurion deployment cap and physical thrust groups',()=>{
 const h=hullProfile(id('altarian'));
 assert.equal(fighterPurchase(h,{[SENTRI.id]:1}).count,6);
 assert.throws(()=>fighterPurchase(h,{[RAZIK.id]:1}));
 const o=hullProfile(id('octurion')),k=hullProfile(id('kutai'));
 assert.equal(Object.keys(hullThrusters(o.id)).length,9);assert.equal(Object.keys(hullThrusters(k.id)).length,8);
 const members=[{user_id:'p1'},{user_id:'p2'}],entry=(catalogId,ownerId='p1')=>({catalogId,ownerId});
 assert.equal(fleetDeploymentLimits([entry(o.id),entry(LIB.id),entry(LIB.id),entry(LIB.id,'p2')],members,hullProfile),true);
 assert.throws(()=>fleetDeploymentLimits([entry(o.id),entry(o.id),entry(LIB.id),entry(LIB.id,'p2')],members,hullProfile),/Limited Deployment/);
});
test('Elutarian actual launchers fire independently against the same forward target',()=>{
 const h=hullProfile(id('elutarian')),s=make(h),[a,b]=s.ships,t=trial(a);
 const options=launchOptions(a,[a,b],1,{hull:h});
 assert.deepEqual(options.map(o=>o.mountId).sort(),['torpedo_1','torpedo_2']);
 const result=commitShipBallistics(a,[a,b],1,[{mountId:'torpedo_1',salvos:[{targetId:'b',mode:'normal',count:1}]},{mountId:'torpedo_2',salvos:[{targetId:'b',mode:'saturation',count:2}]}],{hull:h});
 assert.equal(result.salvos.length,2);assert.equal(result.trial.ballisticLaunchers.torpedo_1.stored,5);assert.equal(result.trial.ballisticLaunchers.torpedo_2.stored,4);
});
test('Darmoti real tractor system reserves power, captures and releases a same-hex shuttle',()=>{
 const h=hullProfile(id('darmoti'));let s=make(h);
 s=executeBattle(s,'p1',{type:'power',tractorReserve:{tractor:8}},die);
 const [a,b]=s.ships,t=trial(a);assert.equal(t.advancedSystems.tractorReservations.tractor,8);
 const craft=s.shuttles.find(c=>c.owner_id==='p2');assert.ok(craft);
 Object.assign(craft,{status:'deployed',q:a.q,r:a.r,facing:a.facing,motionFacing:a.facing,speed:a.speed,movement:{turn:1,spent:0}});
 s.phase='link_unlink';s.tractorOrders={};
 const option=tractorOptions(s,'p1').find(o=>o.beamId==='tractor');assert.ok(option);assert.ok(option.choices.some(c=>c.targetId===craft.id));
 commitTractorOrders(s,'p1',{attach:[{sourceId:'a',beamId:'tractor',targetId:craft.id}]});commitTractorOrders(s,'p2',{});
 resolveTractorOrders(s);assert.equal(s.tractorLinks.length,1);assert.equal(s.tractorLinks[0].kind,'capture');
 s.tractorOrders={};commitTractorOrders(s,'p1',{release:['a']});resolveTractorOrders(s);assert.equal(s.tractorLinks.length,0);
});
test('Sitara actual primary ion bolt fires against fighter and ship, then rearms on turn three',()=>{
 const f={...newFighterFlight(SITARA.id),id:'f',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:5,r:10,facing:1,speed:0};
 const g={...newFighterFlight(RAZIK.id),id:'g',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:6,r:10,facing:4,speed:0};
 const orders=[{attackerId:'f',targetId:'g',weaponId:'primary'}],geometry=()=>({allowed:true,range:1,direction:'forward'});
 const exchange=prepareFighterExchange([f,g],orders,geometry,n=>n===20?1:3,1);
 assert.deepEqual(exchange.attacks[0].volleys[0],[9]);assert.equal(exchange.attacks[0].result.linked,false);
 assert.ok(advanceFighterExchange(exchange,'p2',1).flights[1].fighters[0].damage>0);
 assert.throws(()=>prepareFighterExchange(exchange.flights,orders,geometry,die,2));
 assert.doesNotThrow(()=>prepareFighterExchange(exchange.flights,orders,geometry,die,3));
 const battle=make(hullProfile(id('haven'))),target={...battle.ships[1],q:6,r:10,facing:4};
 const result=prepareFighterShipAttack(f,target,{turn:1,weaponId:'primary'},die);
 assert.ok(result.shots.length>0);assert.equal(result.shots[0].volleys.length,1);
 assert.throws(()=>validateVariantCounts([{record:SITARA,count:2},{record:SENTRI,count:1}]));
});

for(const slug of slugs)test(slug+': actual critical checks and end-turn upkeep process damaged components',()=>{
 const h=hullProfile(id(slug)),s=make(h),t=structuredClone(trial(s.ships[0]));
 const damaged=h.scs.systems.filter(x=>x.boxes>1&&!['structure','tractor','jump-engine','passengers','grappling-claw'].includes(x.kind));
 for(const sys of damaged){t.condition.damage.tracks[sys.id].marked=1;t.condition.damage.criticalCandidates.push(sys.id);}
 assert.deepEqual(criticalChecksForShip(t,1).map(x=>x.systemId).sort(),damaged.map(x=>x.id).sort());
 const r=finishShipTurn(t,1,()=>15);
 assert.deepEqual(r.results.map(x=>x.systemId).sort(),damaged.map(x=>x.id).sort());
 assert.equal(r.trial.condition.lastCriticalTurn,1);assert.deepEqual(r.trial.condition.damage.criticalCandidates,[]);
 assert.equal(effectiveCondition(r.trial,2).shipDestroyed,false);
 assert.equal(finishShipTurn(r.trial,1,()=>{throw Error('Duplicate critical roll');}).results.length,0);
});
test('Octurion destroyed port section routes next-turn port hits through the primary chart',()=>{
 const h=hullProfile(id('octurion')),s=make(h),t=trial(s.ships[0]);
 t.condition.damage.tracks.port_structure.marked=h.scs.systems.find(x=>x.id==='port_structure').boxes;
 t.condition.damage.destroyedSections=['port'];
 const next=finishShipTurn(t,1,()=>1).trial.condition.damage;
 const primary=h.scs.systems.find(x=>x.id==='primary_structure');
 const result=applyVorchanStandardVolley({state:next,incoming:'port',locationRoll:4,primaryRoll:1,damage:primary.armour+1});
 assert.equal(result.requiresChoice,false);assert.equal(result.hit.section,'primary');assert.equal(result.state.tracks.primary_structure.marked,1);
});

for(const slug of slugs)test(slug+': original shuttle tracks mark only actual craft, excluding surplus printed tracks',()=>{
 const h=hullProfile(id(slug)),s=make(h),craft=s.shuttles.filter(x=>x.carrierId==='a');
 assert.equal(craft.length,h.hangar.shuttles);
 assert.ok(craft.length);
 craft[0].damage=3;
 const m=carrierSmallCraftMarkers(h,'a',craft);
 assert.equal(m.filter(b=>b.marked).length,3);
 assert.equal(m.filter(b=>b.purchased).length,h.hangar.shuttles*h.hangar.shuttleDamageBoxes);
 assert.equal(m.filter(b=>b.craftType==='sourceOnlySurplusShuttleTracks').length,['darkner','kutai'].includes(slug)?10:0);
 assert.ok(m.filter(b=>b.craftType==='sourceOnlySurplusShuttleTracks').every(b=>!b.marked&&!b.purchased));
});
