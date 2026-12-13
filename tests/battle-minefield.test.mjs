import test from 'node:test';import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {centauriMinefieldCost,initialiseMinefieldScenario,applyMinesweeperComplement,MINESWEEPER_SOURCE_PROFILES} from '../shared/minefield-scenario.mjs';
import {observeBattleMineMovement,validateBattleMineEW,battleMinefieldView,resetMineDetectionSpend} from '../shared/battle-minefield.mjs';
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
