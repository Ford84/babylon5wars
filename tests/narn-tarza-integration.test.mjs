import test from 'node:test';
import assert from 'node:assert/strict';
import {TARZA_FLIGHT_DATA as T,RAZARIK_FLIGHT_DATA as R,TISHANN_FLIGHT_DATA as M} from '../shared/fighter-catalog.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {fighterPurchase,fighterReserveProfiles,validateFleet} from '../shared/fleet-setup.mjs';
import {fighterNavigatorActive,fighterOperationalStats,resolveFighterCritical} from '../shared/fighter-support.mjs';
import {carrierAmmunitionStocks,carrierAmmunitionStock,setCarrierAmmunitionStock} from '../shared/fighter-ammunition.mjs';
import {fighterBallisticOptions,commitFighterBallistics,lightTorpedoGuidance} from '../shared/fighter-ballistic.mjs';
import {ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
import {rollBallisticDamage,ballisticImpact} from '../shared/ballistic-weapons.mjs';
import {ballisticShipPreview} from '../shared/ballistic-ship-impact.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {applyHangar,hangarOptions} from '../shared/vorchar-operations.mjs';
import {chooseBallisticDamage,incomingBallisticShips,resolveBallisticShipTier} from '../shared/ballistic-ship-tier.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../shared/vorchar-operations.mjs';
const carrier=hullProfile('narn-privateer-tlaca-v1-2e-rp2'),enemy=hullProfile('centauri-primus-v3-2e-sf'),p=T.ammunitionWeapon;
const players=[{user_id:'a'},{user_id:'b'}];
const nav={navigatorFlights:{[T.id]:1}};
const purchase=(h=carrier,extra={})=>fighterPurchase(h,{[T.id]:1},{loadedPerFighter:4,...extra});
const deployed=(extra={})=>({...purchase(carrier,extra).flights[0],id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:0,speed:0});
const target={id:'t',owner_id:'b',q:1,r:-1,facing:3};
const rows=(extra={})=>[
 {id:'carrier',owner_id:'a',label:carrier.name,q:4,r:8,facing:0,speed:0,private_state:{trial:{libraryId:carrier.id,shipDataRevision:carrier.dataRevision,fighterFlights:{[T.id]:1},fighterAmmo:{loadedPerFighter:2,reserves:{[p.id]:2},...nav,...extra}}}},
 {id:'target',owner_id:'b',label:enemy.name,q:5,r:7,facing:3,speed:0,private_state:{trial:{libraryId:enemy.id,shipDataRevision:enemy.dataRevision,fighterFlights:{}}}}
];
test('Tarza source purchases: bare 270, loaded 462, navigated 522; typed spare rounds cost eight each',()=>{
 assert.equal(T.selectable,true);assert.equal(T.deployment,'Rare');assert.equal(purchase(carrier,{loadedPerFighter:0}).points,270);
 assert.equal(purchase().points,462);
 const result=purchase(carrier,{...nav,reserves:{[p.id]:3}});
 assert.equal(result.points,546);assert.deepEqual(result.ammunitionReserves,{[p.id]:3});
 assert.ok(result.flights[0].fighters.every(f=>f.navigator&&f.ammunition[p.id]===4));
 assert.equal(fighterOperationalStats(result.flights[0]).initiativeBonus,19);
 assert.equal(fighterOperationalStats(purchase().flights[0]).initiativeBonus,18);
 for(const bad of [{navigatorFlights:{[T.id]:2}},{navigatorFlights:{[R.id]:1}},{reserves:{[R.ammunitionWeapon.id]:1}},{reserves:{[p.id]:-1}},{loadedPerFighter:5}])assert.throws(()=>purchase(carrier,bad));
 assert.deepEqual(fighterReserveProfiles({faction:'Narn Regime',hangar:{fighters:0}}).map(x=>x.id),[p.id]);
 assert.equal(fighterPurchase({faction:'Narn Regime',hangar:{fighters:0}},{},{reserves:{[p.id]:3}}).points,24);
 assert.equal(fighterReserveProfiles({faction:'Minbari Federation'}).length,0);
 const fleet=rows().map((x,i)=>({ownerId:x.owner_id,catalogId:x.private_state.trial.libraryId,q:x.q,r:x.r,facing:x.facing,speed:0,fighterFlights:i?{}:{[T.id]:1},fighterAmmo:i?{}:x.private_state.trial.fighterAmmo}));
 assert.equal(validateFleet(fleet,players,'standard','free').length,2);
 fleet[0].fighterFlights={[T.id]:2};assert.throws(()=>validateFleet(fleet,players,'standard','free'),/Rare/);
});
test('Navigator benefit requires all active fighters and survives neither special critical nor blocked line of sight',()=>{
 const plain=deployed(),f=deployed(nav);
 assert.equal(lightTorpedoGuidance(plain,target,1),5);
 assert.equal(lightTorpedoGuidance({...plain,ballisticOtherFire:true},target,1),0);
 assert.equal(lightTorpedoGuidance({...plain,facing:3},target,1),0);
 assert.equal(lightTorpedoGuidance({...f,facing:3,ballisticOtherFire:true},target,1),5);
 const long={...target,q:3,r:-3};
 assert.equal(lightTorpedoGuidance({...f,facing:3,ballisticOtherFire:true},long,1,{blockingHexes:[{q:1,r:-1}]}),0);
 const mixed=structuredClone(f);mixed.fighters[0].navigator=false;
 assert.equal(fighterNavigatorActive(mixed),false);
 mixed.fighters[0].destroyed=true;assert.equal(fighterNavigatorActive(mixed),true);
 f.fighters[0].lastDamagedTurn=1;f.fighters[0].damage=1;
 const hit=resolveFighterCritical(f,1,()=>12);
 assert.equal(hit.result.effect,'navigator');assert.equal(fighterNavigatorActive(hit.flight),false);
 assert.equal(fighterOperationalStats(hit.flight).initiativeBonus,18);
 assert.equal(lightTorpedoGuidance({...hit.flight,facing:3,ballisticOtherFire:true},target,1),0);
 assert.equal(resolveFighterCritical(hit.flight,1,()=>12).result,null);
});
test('Tarza independent one-round-per-fighter launch, no innate bonus, fixed damage and finite range',()=>{
 const f=deployed(nav),o=fighterBallisticOptions(f,[target],1)[0];assert.equal(o.stored,6);
 const orders=[{mountId:p.id,salvos:[{targetId:target.id,count:6}]}];
 const r=commitFighterBallistics(f,[target],1,orders);
 assert.equal(r.salvos.length,6);assert.ok(r.salvos.every(s=>s.count===1&&s.weaponId===p.id));
 assert.ok(r.flight.fighters.every(x=>x.ammunition[p.id]===3));
 assert.throws(()=>commitFighterBallistics(r.flight,[target],1,orders));
 assert.equal(fighterBallisticOptions(r.flight,[target],2)[0].stored,6);
 const salvo=r.salvos[0],profile=ballisticSalvoProfile(salvo);
 assert.equal(profile.missileAttackBonus,0);assert.equal(profile.maximumTravelRange,20);
 assert.equal(rollBallisticDamage({salvo,hitIndex:1,die:()=>{throw Error('Fixed damage requires no die');}}).damage,10);
 assert.equal(ballisticImpact(salvo,{...target,q:20,r:-20},profile).eligible,true);
 assert.equal(ballisticImpact(salvo,{...target,q:21,r:-21},profile).eligible,false);
});
test('Actual TLaca Tarza launches, guides despite other fire, resolves impact, recovers and reloads typed stock',()=>{
 const s=initialiseBattle(rows(),players,'standard',{operations:true}),[c,t]=s.ships,[f]=s.fighterFlights;
 const ammo=f=>f.fighters[0].ammunition[p.id];
 assert.equal(c.private_state.trial.ammunitionReserves[p.id],2);
 assert.equal(f.hangarBayId,'hangar_pod');
 applyHangar(s,c,{launchFighters:[f.id]});
 s.turn=2;assert.equal(f.status,'deployed');
 const fired=commitFighterBallistics(f,[f,t],2,[{mountId:p.id,salvos:[{targetId:t.id,count:6}]}]);
 Object.assign(f,fired.flight);assert.equal(ammo(f),1);
 f.facing=3;
 const preview=ballisticShipPreview({salvo:fired.salvos[0],source:{...f,ballisticOtherFire:true},target:t,units:[c,t,f],turn:2});
 assert.ok(preview.ready);assert.equal(preview.breakdown.offensiveEW,5);assert.equal(preview.breakdown.missileOffensive,undefined);
 const defended=ballisticShipPreview({salvo:fired.salvos[0],source:{...f,ballisticOtherFire:true},target:t,units:[c,t,f],turn:2,intercepts:[{gunId:'a',base:-2},{gunId:'b',base:-2}]});
 assert.equal(defended.targetNumber,preview.targetNumber-4);
 s.ballisticSalvos=fired.salvos;s.fighterOrders={a:[{attackerId:f.id,targetId:t.id}]};
 s.defences=[{playerId:'a',defence:{assignments:[]}},{playerId:'b',defence:{assignments:[]}}];
 assert.equal(incomingBallisticShips(s,[c,t,f],'b').length,6);
 for(let i=0;i<30&&!resolveBallisticShipTier(s,[c,t,f],()=>1);i++){const x=s.ballisticPending;assert.ok(x);chooseBallisticDamage(s,'b',{attackId:x.attackId,hitIndex:x.hitIndex,value:x.choices[0]});}
 assert.ok(s.journal.some(x=>x.type==='ballistic_attacks_rolled'&&x.attacks.every(a=>a.hits===1)));
 assert.ok(s.journal.some(x=>x.type==='ballistic_damage_resolved'));
 applyHangar(s,c,{recoverFighters:[f.id+':1',f.id+':2'],recoveryBays:{[f.id+':1']:'hangar_pod',[f.id+':2']:'hangar_pod'}});
 const landed=s.fighterFlights.find(f=>f.status==='aboard');assert.ok(landed);assert.equal(ammo(landed),1);
 assert.equal(hangarOptions(s,c).fighterSupport.ammo.length,0);
 s.turn=3;
 const tr=c.private_state.trial;setCarrierAmmunitionStock(tr,R.ammunitionWeapon.id,99);
 const a=hangarOptions(s,c).fighterSupport.ammo;assert.equal(a.length,2);assert.ok(a.every(x=>x.weaponId===p.id&&x.max===1));
 assert.throws(()=>applyHangar(s,c,{reloadAmmo:[{id:a[0].id,count:2}]}));
 applyHangar(s,c,{reloadAmmo:a.map(x=>({id:x.id,count:1}))});
 assert.equal(ammo(landed),2);assert.equal(carrierAmmunitionStock(tr,p.id),0);assert.equal(carrierAmmunitionStock(tr,R.ammunitionWeapon.id),99);
 assert.equal(hangarOptions(s,c).fighterSupport.ammo.length,0);
 s.turn=4;applyHangar(s,c,{launchFighters:[landed.id]});assert.equal(landed.status,'deployed');assert.ok(fighterNavigatorActive(landed));
});
test('Legacy Centauri scalar reserve is not a source of Narn torpedoes',()=>{
 const t={ammunitionReserve:7};assert.equal(carrierAmmunitionStock(t,p.id),0);
 setCarrierAmmunitionStock(t,p.id,2);setCarrierAmmunitionStock(t,R.ammunitionWeapon.id,3);
 assert.deepEqual(carrierAmmunitionStocks(t),{[R.ammunitionWeapon.id]:3,[p.id]:2});assert.equal(t.ammunitionReserve,3);
});
test('Real initiative command includes navigator bonus and opponent sees the equipped flight',()=>{
 let s=createBattle(rows(),players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2}),steps=0;
 const units=x=>[...x.ships,...activeShuttles(x).map(shuttleCombatUnit),...activeFighterFlights(x)].map(u=>({...u,sameHexPrevious:x.approaches?.[u.id]??{}}));
 while(s.status==='active'&&s.turn<=2&&steps++<400){
  const actor=requiredActors(s)[0],view=battleView(s,actor);let action;
  runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>action?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(y=>view.closeCombatOptions.some(o=>o.shipId===y.id)),executeCommand:(x,who,c)=>{action=c;return {...x,journal:[]};}});
  assert.ok(action);
  if(s.turn===1&&actor==='a'&&s.phase==='hangar'){const f=s.fighterFlights.find(x=>x.owner_id==='a'&&x.status==='aboard');if(f)action={...action,launchFighters:[f.id]};}
  const id=action.unitId,phase=s.phase;
  s=executeBattle(JSON.parse(JSON.stringify(s)),actor,action,(sides,context)=>sides===20&&context?.label?.includes('Initiative')?(actor==='a'?8:12):1);
  if(phase==='initiative'&&s.turn===2&&id&&s.fighterFlights.some(f=>f.id===id)){
   const f=s.fighterFlights.find(x=>x.id===id);assert.equal(f.initiative.printedBonus,19);
   assert.equal(battleView(s,'b').fighterFlights.find(x=>x.id===id).navigatorActive,true);return;
  }
 }
 assert.fail('Tarza never reached real initiative command');
});
