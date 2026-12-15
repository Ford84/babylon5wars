import test from 'node:test';import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {centauriMinefieldCost,initialiseMinefieldScenario,applyMinesweeperComplement,MINESWEEPER_SOURCE_PROFILES,isMinesweepingShuttle} from '../shared/minefield-scenario.mjs';
import {observeBattleMineMovement,validateBattleMineEW,battleMinefieldView,resetMineDetectionSpend,commitBattleMineEW,revealBattleMineEW} from '../shared/battle-minefield.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}],rows=[{id:'a',owner_id:'p1',label:'Alpha',q:1,r:1,facing:1},{id:'b',owner_id:'p2',label:'Beta',q:14,r:14,facing:4}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
const config={research:true,fields:[{ownerId:'p2',budget:120,zone:[{q:11,r:1}],mines:[{id:'hidden-rakir',cardId:'rakir',q:11,r:1,targetRanges:{capital:1,medium:1}}]}]};
const scenario={terrainType:'clear-space',terrainHazards:[]};
const make=(minefieldResearch=config)=>createBattle(rows,players,'standard',{operations:true,minefieldResearch});
const step=(s,p,c,n=5)=>executeBattle(s,p,c,()=>n);
function ew(){let s=make();for(const p of ['p1','p2'])s=step(s,p,{type:'power'});s=step(s,'p1',{type:'initiative'},19);s=step(s,'p2',{type:'initiative'},2);assert.equal(s.phase,'ew_commit');return s;}
test('WCR mine cards, base setup cost, category surcharge and private scenario validation',()=>{
 assert.equal(centauriMinefieldCost([]),0);assert.equal(centauriMinefieldCost(['rakir','rakir']),120);assert.equal(centauriMinefieldCost(['rakir','karan','acar-a']),167);assert.throws(()=>centauriMinefieldCost(['fake']));
 const args={mapPreset:'standard',scenario,ships:rows,players,config};const f=initialiseMinefieldScenario(args);assert.equal(f.mines[0].damage,16);assert.equal(f.costByOwner.p2,110);
 const bad=structuredClone(config);bad.fields[0].budget=109;assert.throws(()=>initialiseMinefieldScenario({...args,config:bad}),/budget/);assert.throws(()=>initialiseMinefieldScenario({...args,scenario:{...scenario,terrainType:'nebula'}}),/normal space/);
 const close=structuredClone(config);close.fields[0].zone=[{q:2,r:1}];Object.assign(close.fields[0].mines[0],{q:2});assert.throws(()=>initialiseMinefieldScenario({...args,config:close}),/ten hexes/);
 assert.throws(()=>createBattle(rows,players,'standard',{operations:true,scenario:{...scenario,minefield:config}}),/Private minefield/);
});
test('actual battle EW commands spend normal sensor budget; hidden roster never included in enemy view',()=>{
 let s=ew();const first=battleView(s,'p1');assert.deepEqual(first.minefield.contacts,[]);assert.equal(JSON.stringify(first).includes('hidden-rakir'),false);assert.equal(battleView(s,'p2').minefield.contacts[0].cardId,'rakir');
 assert.throws(()=>step(s,'p1',{type:'ew',mineDetection:999}),/allocation/);
 assert.throws(()=>step(s,'p1',{type:'ew',mineLocks:{'hidden-rakir':1}}),/previously detected/);
 s=step(s,'p1',{type:'ew',mineDetection:4,defensive:1});assert.equal(s.phase,'ew_commit');assert.equal(s.ships[0].private_state.trial.ewAllocation.unallocated,3);assert.deepEqual(s.minefield.seen,{});assert.deepEqual(battleView(s,'p1').minefield.contacts,[]);assert.equal(battleView(s,'p2').ships.find(u=>u.id==='a').public_state.ew,undefined);
 s=step(s,'p2',{type:'ew'});assert.equal(s.minefield.turn,1);assert.deepEqual(s.minefield.seen,{});assert.deepEqual(battleView(s,'p1').minefield.contacts,[]);
 // The real movement hook supplies every traversed hex to this observer.
 observeBattleMineMovement(s,s.ships[0],[{q:10,r:1},{q:11,r:1}]);assert.deepEqual(battleView(s,'p1').minefield.contacts,[{id:'hidden-rakir',q:11,r:1}]);assert.equal(s.minefield.general.a['hidden-rakir'],0);assert.equal(JSON.stringify(battleView(s,'p1').minefield).includes('targetRanges'),false);
 assert.throws(()=>validateBattleMineEW(s,s.ships[0],{mineLocks:{'hidden-rakir':1}},8),/earlier turn/);
 s.turn=2;s.phase='ew_commit';s.unitPhaseLocks={};s.locks={};resetMineDetectionSpend(s);const allocation=validateBattleMineEW(s,s.ships[0],{mineDetection:2,mineLocks:{'hidden-rakir':2}},8);assert.equal(allocation.spent,4);assert.equal(allocation.lockSpent,2);assert.equal(battleMinefieldView(s,'p1').options[0].knownMines[0].id,'hidden-rakir');
});
test('Leevan mixed complement and Seltat specialist-only complement preserve independent physical profiles',()=>{
 for(const [id,p] of Object.entries(MINESWEEPER_SOURCE_PROFILES)){const hull={id,source:{sha256:p.sha256}},ship={id:'a',label:'Test'},craft=Array.from({length:p.ordinary+p.special},(_,i)=>({id:'s'+i,slot:i+1,carrierId:'a',stats:{id:'ordinary'}}));const result=applyMinesweeperComplement(hull,ship,craft);assert.equal(result.length,p.ordinary+p.special);assert.equal(result.filter(c=>c.craftType==='minesweeping-shuttle').length,p.special);assert.ok(result.filter(c=>c.craftType==='minesweeping-shuttle').every(c=>c.stats.armour===p.armour&&c.stats.boxes===p.boxes&&c.stats.mineDetectionBonus===4));assert.ok(result.filter(c=>!c.craftType).every(c=>c.stats.armour===0));assert.deepEqual(applyMinesweeperComplement({...hull,source:{sha256:'fake'}},ship,craft),[]);}
});
test('real movement command reveals contacts along travelled hexes and survives JSON save/load',()=>{
 let s=make();s.ships[0].speed=6;
 for(const p of ['p1','p2'])s=step(s,p,{type:'power'});s=step(s,'p1',{type:'initiative'},2);s=step(s,'p2',{type:'initiative'},19);
 s=step(s,'p1',{type:'ew',mineDetection:8});s=step(s,'p2',{type:'ew'});for(const p of ['p1','p2'])s=step(s,p,{type:'jump',open:false});assert.equal(s.phase,'movement');assert.deepEqual(battleView(s,'p1').minefield.contacts,[]);
 s=JSON.parse(JSON.stringify(s));s=step(s,'p1',{type:'move',action:{type:'advance',hexes:6}});assert.equal(s.ships[0].q,7);assert.equal(s.ships[0].r,1);assert.deepEqual(battleView(s,'p1').minefield.contacts,[{id:'hidden-rakir',q:11,r:1}]);
});

// Real movement integration. This explicit research mode is intentionally not
// enabled in ordinary fleet battles or the detection-only research fixture.
function explosiveBattle(cardId){
 const cfg=structuredClone(config);cfg.combatResearch=true;const field=cfg.fields[0];field.budget=130;field.mines[0].cardId=cardId;field.mines[0].targetRanges={capital:cardId==='rakir'?1:6,medium:cardId==='rakir'?1:6};
 let s=make(cfg);s.ships[0].speed=10;
 for(const p of ['p1','p2'])s=step(s,p,{type:'power'});s=step(s,'p1',{type:'initiative'},2);s=step(s,'p2',{type:'initiative'},19);
 s=step(s,'p1',{type:'ew'});s=step(s,'p2',{type:'ew'});
 for(const p of ['p1','p2'])s=step(s,p,{type:'jump',open:false});
 assert.equal(s.phase,'movement');return s;
}
test('actual explosive research movement detonates Rakir before a later hex and commits canonical ship damage',()=>{
 let s=explosiveBattle('rakir');
 assert.equal(battleView(s,'p1').minefield.contacts.length,0);
 s=step(s,'p1',{type:'move',action:{type:'advance',hexes:9}},2);
 assert.equal(s.ships[0].q,10);
 let decisions=0;while(s.minePending){assert.ok(++decisions<12);const p=s.minePending;assert.equal(p.actorId,'p1');assert.equal(battleView(s,'p2').minePending.waiting,true);assert.throws(()=>step(s,'p2',{type:'mine-choice',id:p.id,value:p.choices[0]}));s=JSON.parse(JSON.stringify(s));s=step(s,'p1',{type:'mine-choice',id:p.id,value:p.choices[0]},2);}
 assert.equal(s.minefield.mines[0].destroyed,true);
 assert.ok(Object.values(s.ships[0].private_state.trial.condition.damage.tracks).some(t=>t.marked>0));
 assert.equal(s.ships[0].q,10);
});
test('actual movement launches a single captor salvo into existing ballistic defence with unlimited post-launch travel',async()=>{
 const {incomingBallisticShips,ballisticDefenceView,resolveBallisticShipTier}=await import('../shared/ballistic-ship-tier.mjs');
 const {ballisticSalvoProfile}=await import('../shared/ballistic-profiles.mjs');
 let s=explosiveBattle('karan');
 s=step(s,'p1',{type:'move',action:{type:'advance',hexes:5}},2);
 assert.equal(s.ballisticSalvos.length,1);const salvo=s.ballisticSalvos[0];assert.equal(salvo.mineCardId,'karan');assert.equal(s.minefield.mines[0].launched,true);assert.equal(s.minefield.mines[0].destroyed,false);
 assert.equal(battleView(s,'p1').minefield.contacts.length,0);
 s=JSON.parse(JSON.stringify(s));
 const current=s.ships[0];current.q=1;current.r=1; // verify a fired mine cannot be outrun
 const entries=incomingBallisticShips(s,s.ships,'p1');assert.equal(entries.length,1);assert.equal(ballisticSalvoProfile(salvo).fixedDamage,16);
 const view=ballisticDefenceView(s,s.ships,'p1');assert.equal(view[0].id,salvo.id);
 const directions=view[0].requiresAspect?{[salvo.id]:view[0].aspectChoices[0]}:{};
 s.phase='fire_resolution';s.defences=[{playerId:'p1',ballistic:{assignments:[],directions,shieldChoices:{}},defence:{assignments:[]}}];s.declarations=[];
 let done=resolveBallisticShipTier(s,s.ships,()=>1),choices=0;
 const {chooseBallisticDamage}=await import('../shared/ballistic-ship-tier.mjs');
 while(!done){assert.ok(++choices<12);const p=s.ballisticPending;chooseBallisticDamage(s,p.actorId,{attackId:p.attackId,hitIndex:p.hitIndex,value:p.choices[0]});done=resolveBallisticShipTier(s,s.ships,()=>1);}
 assert.equal(s.minefield.mines[0].destroyed,true);assert.equal(s.ballisticSalvos[0].resolved,true);
 assert.ok(Object.values(s.ships[0].private_state.trial.condition.damage.tracks).some(t=>t.marked>0));
});
test('DEW remains explicitly blocked from explosive combat research admission',()=>{
 const cfg=structuredClone(config);cfg.combatResearch=true;cfg.fields[0].budget=140;cfg.fields[0].mines[0].cardId='acar-a';assert.throws(()=>make(cfg),/DEW combat remains outside/);
});

test('source-specific specialist craft earn full detection credit while ordinary shuttles remain half strength',()=>{
 const s=make();s.minefield.turn=1;
 const [id,p]=Object.entries(MINESWEEPER_SOURCE_PROFILES).find(([,p])=>p.ordinary>0);
 const ship=s.ships[0],hull={id,source:{sha256:p.sha256}};
 const slots=Array.from({length:p.ordinary+p.special},(_,i)=>({id:'s'+i,kind:'shuttle',slot:i+1,carrierId:ship.id,owner_id:ship.owner_id,q:11,r:1,status:'deployed',stats:{id:'ordinary'}}));
 const craft=applyMinesweeperComplement(hull,ship,slots),ordinary=craft[0],special=craft.at(-1);
 s.minefield.allocations[ordinary.id]=3;s.minefield.allocations[special.id]=4;
 observeBattleMineMovement(s,ordinary,[{q:11,r:1}]);assert.deepEqual(battleMinefieldView(s,'p1').contacts,[]);
 observeBattleMineMovement(s,special,[{q:11,r:1}]);assert.equal(battleMinefieldView(s,'p1').contacts[0].id,'hidden-rakir');
});

import {boardingPurchase} from '../shared/breaching-pod-rules.mjs';
import {applyHangar,hangarOptions} from '../shared/carrier-operations.mjs';
import {applyShuttleVolleys,shuttleDamageState,applyShuttleDamageState} from '../shared/flyer-shuttle.mjs';
import {LARISI,flyerAttackPreview} from '../shared/combat-flyers.mjs';
test('printed specialist complements cannot be purchased away as ordinary shuttle pod replacements',()=>{
 for(const [id,p] of Object.entries(MINESWEEPER_SOURCE_PROFILES)){
  const h={id,source:{sha256:p.sha256},faction:'Centauri Republic',class:'heavy_combat',combatPoints:550,hangar:{shuttles:p.ordinary+p.special}};
  assert.throws(()=>boardingPurchase(h,{shuttles:p.ordinary?0:1,extraMarines:0, ...(p.ordinary?{shuttles:3}:{})}),/Ordinary shuttle slots|pod limit/);
  if(p.ordinary)assert.equal(boardingPurchase(h,{shuttles:1}).shuttles,1);
  else assert.equal(boardingPurchase(h,{}).shuttles,0);
 }
});
test('specialist source craft launch and recover on canonical hangar path with armour and state preserved',()=>{
 // A real registered Vorchan test carrier supplies the ordinary physical
 // hangar transaction; inject only the exact source-derived shuttle profile,
 // not a fabricated registered Seltat or Leevan hull.
 for(const [id,p] of Object.entries(MINESWEEPER_SOURCE_PROFILES)){
  let s=make(),ship=s.ships[0];s.phase='hangar';
  const existing=s.shuttles.find(x=>x.carrierId===ship.id&&x.status==='aboard');
  const complement=Array.from({length:p.ordinary+p.special},(_,i)=>({...structuredClone(existing),id:'source-slot-'+(i+1),slot:i+1}));
  const special=applyMinesweeperComplement({id,source:{sha256:p.sha256}},ship,complement).at(-1);
  Object.assign(existing,{craftType:special.craftType,stats:special.stats,label:special.label});
  assert.ok(isMinesweepingShuttle(existing));
  assert.ok(hangarOptions(s,ship).aboard.includes(existing.id));
  applyHangar(s,ship,{launch:[existing.id]});assert.equal(existing.status,'deployed');
  const hit=applyShuttleVolleys(existing,shuttleDamageState(existing),{damage:p.armour+1});
  applyShuttleDamageState(existing,hit.state,s.turn);assert.equal(existing.damage,1);
  const craftId=existing.id;s=JSON.parse(JSON.stringify(s));ship=s.ships[0];s.turn++;s.phase='hangar';
  const loaded=s.shuttles.find(x=>x.id===craftId);assert.ok(isMinesweepingShuttle(loaded));assert.equal(loaded.damage,1);
  assert.ok(hangarOptions(s,ship).recover.includes(craftId));applyHangar(s,ship,{recover:[craftId]});
  assert.equal(loaded.status,'aboard');assert.equal(loaded.damage,1);assert.equal(loaded.stats.boxes,p.boxes);assert.equal(loaded.stats.armour,p.armour);
 }
});
test('armed shuttle spends its printed offensive bonus on detection and cannot use it again for fire',()=>{
 let s=ew(),ship=s.ships[0],craft=s.shuttles.find(x=>x.carrierId===ship.id);
 Object.assign(craft,{status:'deployed',craftType:LARISI.id,stats:structuredClone(LARISI),movement:{turn:s.turn,complete:true},q:11,r:1});
 const target={id:'enemy',owner_id:'p2',status:'deployed'},args={gun:1,turn:s.turn,range:1,baseDefence:10,arcVerified:true,arcAllows:true,lineOfSight:true};
 const before=flyerAttackPreview(craft,target,args);assert.equal(before.offensiveBonus,3);
 assert.throws(()=>validateBattleMineEW(s,ship,{mineCraftDetection:{[craft.id]:4}},8),/allocation/);
 const a=validateBattleMineEW(s,ship,{mineCraftDetection:{[craft.id]:2}},8);
 commitBattleMineEW(s,ship,a);assert.equal(craft.mineDetectionSpent,undefined);
 revealBattleMineEW(s);assert.equal(craft.mineDetectionSpent,2);
 const after=flyerAttackPreview(craft,target,args);assert.equal(after.offensiveBonus,1);assert.equal(after.threshold,before.threshold-2);
 s=JSON.parse(JSON.stringify(s));craft=s.shuttles.find(x=>x.id===craft.id);assert.equal(flyerAttackPreview(craft,target,args).offensiveBonus,1);
 resetMineDetectionSpend(s);assert.equal(flyerAttackPreview(craft,target,args).offensiveBonus,3);
 // Printed Lakrit 1-point bonus must not receive the ordinary 3-point allowance.
 craft.craftType='centauri-lakrit-assault-shuttle';ship=s.ships[0];s.turn++;s.phase='ew_commit';
 assert.throws(()=>validateBattleMineEW(s,ship,{mineCraftDetection:{[craft.id]:2}},8),/allocation/);
});
