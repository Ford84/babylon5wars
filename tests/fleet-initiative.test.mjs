import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {commandSystems,applyCommandCritical,chooseCommandSystem} from '../shared/command-systems.mjs';
import {fleetInitiativeSupport} from '../shared/fleet-initiative.mjs';
import {unitInitiative,initiativePrecedence} from '../shared/initiative-sequence.mjs';
import {initiativeCalculation} from '../shared/roll-presentation.mjs';
import {createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {listBuiltinShips} from '../shared/ship-catalog.mjs';
const max='centauri-primus-maximus-v2-2e-v4',vor='centauri-vorchan-v3-2e-sf';
const maxHull=hullProfile(max),other=HULL_PROFILES.find(x=>x.faction==='Minbari').id;
const row=(id,owner,lib,q=5)=>({id,owner_id:owner,label:hullProfile(lib).name,q,r:10,facing:0,speed:5,private_state:{trial:{libraryId:lib,shipDataRevision:hullProfile(lib).dataRevision,fighterFlights:{}}}});
const ship=(...args)=>{const r=row(...args);r.private_state.trial.condition=newCondition(r.private_state.trial.libraryId);return r;};
const t=x=>x.private_state.trial;
test('printed fleet command is separate from personal bonus, and affects only same-owner same-faction ships anywhere on map',()=>{
 assert.equal(maxHull.initiativeBonus,1);assert.equal(maxHull.fleetInitiativeBonus,1);
 assert.equal(listBuiltinShips().find(x=>x.id===max).fleetInitiativeBonus,1);
 const a=ship('command','p1',max),b=ship('ally','p1',vor,48),c=ship('enemy','p2',vor),d=ship('other','p1',other);
 const s={turn:1,ships:[a,b,c,d]};
 for(const x of [a,b])assert.deepEqual(fleetInitiativeSupport(s,x),{bonus:1,sources:['command']});
 for(const x of [c,d,{...b,kind:'shuttle'},{...b,kind:'fighter-flight'}])assert.deepEqual(fleetInitiativeSupport(s,x),{bonus:0,sources:[]});
 assert.deepEqual(fleetInitiativeSupport({turn:1,ships:[b,c]},b),{bonus:0,sources:[]});
});
test('multiple command vessels do not stack; disabled, destroyed or withdrawn sources do not contribute',()=>{
 const a=ship('a','p1',max),b=ship('b','p1',max),c=ship('c','p1',vor);
 const s={turn:2,ships:[b,a,c]};
 assert.deepEqual(fleetInitiativeSupport(s,c),{bonus:1,sources:['a','b']});
 const [first,second]=commandSystems(maxHull);
 t(a).condition.damage.tracks[first.id].marked=first.boxes;
 assert.deepEqual(fleetInitiativeSupport(s,c),{bonus:1,sources:['a','b']});
 applyCommandCritical(t(a).condition.effects,second.id,24,1,{});
 assert.deepEqual(fleetInitiativeSupport(s,c),{bonus:1,sources:['b']});
 s.turn=3;
 assert.deepEqual(fleetInitiativeSupport(s,c),{bonus:1,sources:['a','b']});
 t(a).condition.damage.tracks[second.id].marked=second.boxes;
 b.withdrawn=true;assert.equal(fleetInitiativeSupport(s,c).bonus,0);
 b.withdrawn=false;t(b).powerAllocation={turn:3,reactorShutdown:true};assert.equal(fleetInitiativeSupport(s,c).bonus,0);
 t(b).powerAllocation={turn:2,reactorShutdown:true};assert.equal(fleetInitiativeSupport(s,c).bonus,1);
 t(b).condition.damage.shipDestroyed=true;assert.equal(fleetInitiativeSupport(s,c).bonus,0);
});
test('fleet modifier changes total but never the printed tie-break or normal initiative shape',()=>{
 const normal=unitInitiative({roll:10,printedBonus:1,speed:5}),supported=unitInitiative({roll:10,printedBonus:1,speed:5,fleetBonus:1});
 assert.equal(normal.total,11);assert.equal(supported.total,12);assert.equal(supported.printedBonus,1);
 assert.equal(Object.hasOwn(normal.modifiers,'fleetCommand'),false);assert.equal(supported.modifiers.fleetCommand,1);
 assert.match(initiativeCalculation(supported).join(' '),/Fleet Command \+1/);
 assert.equal(initiativePrecedence(supported,unitInitiative({roll:10,printedBonus:2,speed:5})),-1);
 assert.throws(()=>unitInitiative({roll:10,printedBonus:1,speed:5,fleetBonus:-1}));
});
test('actual staged battle applies fleet command to its own and allied rolls, records source, survives reload and rejects foreign commands',()=>{
 let s=createBattle([row('command','p1',max,5),row('ally','p1',vor,6),row('enemy','p2',vor,10)],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 const die=(n,ctx)=>ctx?.actorId==='p2'?14:9;
 let guard=0;
 while(s.phase==='power'&&guard++<12){const actor=requiredActors(s)[0],unit=s.ships.find(x=>x.owner_id===actor&&!s.unitPhaseLocks?.[x.id]);s=executeBattle(s,actor,{type:'power',shipId:unit.id},die);}
 assert.equal(s.phase,'initiative');
 assert.throws(()=>executeBattle(s,'p1',{type:'initiative',unitId:'enemy'},die));
 for(const id of ['ally','command','enemy']){
  const unit=s.ships.find(x=>x.id===id);
  s=executeBattle(JSON.parse(JSON.stringify(s)),unit.owner_id,{type:'initiative',unitId:id},die);
  const result=t(s.ships.find(x=>x.id===id)).initiative;
  assert.equal(result.modifiers.fleetCommand??0,id==='enemy'?0:1);
  if(id!=='enemy')assert.deepEqual(result.fleetCommandSources,['command']);
  assert.equal(result.total,result.roll+result.printedBonus+Object.values(result.modifiers).reduce((a,b)=>a+b,0));
  if(id==='command')assert.equal(result.printedBonus,1);
  assert.ok(s.journal.some(x=>x.type==='initiative_rolled'&&x.shipId===id&&(x.modifiers.fleetCommand??0)===(id==='enemy'?0:1)));
 }
 assert.notEqual(s.phase,'initiative');
 assert.deepEqual(t(JSON.parse(JSON.stringify(s)).ships[0]).initiative.fleetCommandSources,['command']);
});
