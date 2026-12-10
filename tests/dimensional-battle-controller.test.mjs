import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {requiredActors} from '../shared/automated-battle.mjs';
import {createOperationalDimensionalBattle,executeOperationalDimensionalCommand,operationalDimensionalView} from '../shared/dimensional-battle-controller.mjs';
import {defaultCommand} from './fixtures/vorlon-heavy-fighter-guided.mjs';
const h=hullProfile('vorlon-battle-destroyer-v2-2e-sf'),players=[{user_id:'a'},{user_id:'b'}];
const rows=[['a1','a',5,1],['b1','b',8,4],['ar','a',6,1],['br','b',7,4]].map(([id,owner_id,q,facing])=>({id,owner_id,label:id,q,r:10,facing,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,firstOneEra:'primordial',fighterFlights:{}}}}));
const make=()=>createOperationalDimensionalBattle(rows,players,{reserveIds:['ar','br'],agreement:['a','b']});
let roll=0;const die=n=>n===20?++roll%19+1:n===6?4:1;
const step=(s,b,actor,command)=>executeOperationalDimensionalCommand(JSON.parse(JSON.stringify(s)),actor,b.locationId,command,die);
test('actual local reducers preserve sealed reserve privacy and reject cross-board commands',()=>{
 const s=make(),enemy=s.boards.find(b=>b.battle.ships.some(u=>u.id==='br'));
 assert.equal(s.boards.length,3);assert.equal(operationalDimensionalView(s,'a').locations.length,2);
 assert.ok(!JSON.stringify(operationalDimensionalView(s,'a')).includes('"br"'));
 assert.throws(()=>step(s,enemy,'a',{type:'power',shipId:'br'}),/No available action/);
 const home=s.boards.find(b=>b.battle.ships.some(u=>u.id==='ar'));
 assert.throws(()=>step(s,home,'a',{type:'power',shipId:'b1'}),/Choose your own active ship/);
});
test('authoritative local reducers advance a complete turn without defeating one-sided reserves',()=>{
 let s=make(),steps=0;
 while(s.turn===1&&s.status==='active'&&steps++<300){
  const b=s.boards.find(b=>requiredActors(b.battle).length);
  assert.ok(b,JSON.stringify({turn:s.turn,phases:s.boards.map(b=>[b.locationId,b.battle.phase,b.battle.dimensionalClosureReady,b.battle.dimensionalTurnReady])}));
  const actor=requiredActors(b.battle)[0],cmd=defaultCommand(b.battle,actor);
  s=step(s,b,actor,cmd);
 }
 assert.equal(s.status,'active');assert.equal(s.turn,2);assert.equal(s.boards.length,3);assert.ok(s.boards.every(b=>b.battle.turn===2&&b.battle.status==='active'));
});

test('real jump formation transfers an operational ship and its aboard craft at the global barrier',()=>{
 let s=make(),steps=0,announced=false;const home=s.boards.find(b=>b.battle.ships.some(u=>u.id==='ar')).locationId;
 while(s.turn===1&&s.status==='active'&&steps++<300){
  const b=s.boards.find(b=>requiredActors(b.battle).length);assert.ok(b);
  const actor=requiredActors(b.battle)[0];let cmd=defaultCommand(b.battle,actor);
  if(cmd.type==='power')cmd={...cmd,shutdown:false};
  const ship=b.battle.ships.find(x=>x.id==='a1');
  if(!announced&&actor==='a'&&ship&&b.battle.phase==='jump_formation'){
   cmd={type:'jump',shipId:'a1',open:true,q:ship.q,r:ship.r,facing:ship.facing,transition:{mode:'proximity',dimension:'hyperspace',locationId:home,q:10,r:16,facing:1}};announced=true;
  }
  s=step(s,b,actor,cmd);
 }
 assert.ok(announced);assert.equal(s.turn,2);assert.ok(s.boards.find(b=>b.locationId===home).battle.ships.some(x=>x.id==='a1'));assert.ok(s.boards.find(b=>b.locationId===home).battle.shuttles.some(x=>x.carrierId==='a1'));
 assert.ok(!s.boards.find(b=>b.locationId!==home&&b.battle.ships.some(x=>x.id==='a1')));
 assert.equal(s.topology.units.find(x=>x.id==='a1').locationId,home);
});
