import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {gameBoard} from '../worker/game-access.mjs';
import assert from 'node:assert/strict';
import {MAP_ENVIRONMENTS,DEFAULT_MAP_ENVIRONMENT,isMapEnvironment,mapEnvironment} from '../shared/map-environment.mjs';
import {createBattle,battleView,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {shieldProjectionSnapshot} from '../shared/advanced-defences.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
const members=[{user_id:'p1'},{user_id:'p2'}];
const rows=()=>members.map((m,i)=>({id:'s'+i,owner_id:m.user_id,label:'Ship '+i,q:3+i,r:10-i,facing:3*i,private_state:{trial:newVorchanTrialState('s'+i,m.user_id,3+i,10-i,3*i)}}));
test('map environment registry is explicit and rejects inherited or unknown values',()=>{
 assert.equal(DEFAULT_MAP_ENVIRONMENT,'normal-space');assert.equal(mapEnvironment(undefined).label,'Normal Space');
 assert.equal(mapEnvironment('hyperspace').background,'/images/maps/hyperspace.webp');
 for(const bad of ['toString','__proto__','unknown',null,42])assert.equal(isMapEnvironment(bad),false);
 assert.deepEqual(Object.keys(MAP_ENVIRONMENTS),['normal-space','hyperspace','nebula','electromagnetic-storm','black-hole','black-hole-close']);
});
test('scenario terrain is separate from map artwork and First One resistance retains nebula shield terrain',()=>{
 const rowsNow=rows(),normal=createBattle(rowsNow,members),nebula=createBattle(rowsNow,members,'standard',{scenario:{id:'nebula',label:'Nebula',terrain:'Nebula',terrainType:'nebula'}});
 assert.equal(nebula.mapEnvironment,'normal-space');assert.equal(nebula.scenario.terrainType,'nebula');
 assert.throws(()=>createBattle(rowsNow,members,'standard',{scenario:{terrainType:'unknown'}}),/Invalid scenario terrain type/);
 const ordinary={id:'ordinary',public_state:{libraryId:'centauri-vorchan-v3-2e-sf'}},firstOne={id:'first-one',public_state:{libraryId:'vorlon-battle-destroyer-v2-2e-sf'}};
 const projected=shieldProjectionSnapshot([ordinary,firstOne],1,{terrain:nebula.scenario.terrainType});
 assert.equal(projected.find(x=>x.id==='ordinary').shieldTerrain,'nebula');assert.equal(projected.find(x=>x.id==='first-one').shieldTerrain,'nebula');
});
test('battle initialization stores validated terrain hazard zones in authoritative scenario state',()=>{
 const hazards=[{id:'belt-1',type:'asteroid',hexes:[{q:4,r:8}]}];
 const battle=createBattle(rows(),members,'standard',{scenario:{id:'asteroid-test',terrainType:'clear-space',terrainHazards:hazards}});
 assert.deepEqual(battle.scenario.terrainHazards,hazards);
 assert.throws(()=>createBattle(rows(),members,'standard',{scenario:{terrainHazards:[{id:'bad',type:'asteroid',hexes:[]}]}}),/valid hexes/);
});
test('atmosphere entry reduces speed and applies unarmoured pressure damage during movement',()=>{
 const ships=rows().map(x=>({...x,speed:4,private_state:{trial:{...x.private_state.trial,speed:4}}}));
 let battle=createBattle(ships,members,'standard',{combatFlow:'automatic'});
 const act=(player,command,die=()=>5)=>battle=executeBattle(battle,player,command,die);
 for(const player of ['p1','p2'])act(player,{type:'power'});
 act('p1',{type:'initiative'},()=>3);act('p2',{type:'initiative'},()=>1);
 for(const player of ['p1','p2'])act(player,{type:'ew',offensive:{}});
 const owner=battle.moveOrder[0],ship=battle.ships.find(x=>x.owner_id===owner),destination=advanceHex(ship,ship.private_state.trial.movement.state.motionFacing);
 battle.scenario.terrainHazards=[{id:'thin-air',type:'atmosphere',hexes:[destination],thickness:1}];
 act(owner,{type:'move',action:{type:'advance',hexes:1}});const remainingAfterEntry=battle.ships.find(x=>x.id===ship.id).private_state.trial.movement.state.remaining,terrainEventsAfterEntry=[...battle.journal];
 for(const mover of battle.moveOrder){const unit=battle.ships.find(x=>x.owner_id===mover),remaining=unit.private_state.trial.movement.state.remaining;if(remaining)act(mover,{type:'move',action:{type:'advance',hexes:remaining}});act(mover,{type:'movement-done'});}
 const moved=battle.ships.find(x=>x.id===ship.id);
 assert.equal(moved.speed,3);assert.equal(remainingAfterEntry,3);
 assert.ok(Object.values(moved.private_state.trial.condition.damage.tracks).some(x=>x.marked===4));
 assert.ok(terrainEventsAfterEntry.some(x=>x.type==='terrain_hazard_resolved'&&x.hazardType==='atmosphere'&&x.damage===4&&x.damageType==='unarmoured-atmospheric-volley'));
});
test('map environment survives battle state persistence and commands without altering mechanics',()=>{
 let normal=createBattle(rows(),members),hyper=createBattle(rows(),members,'standard',{mapEnvironment:'hyperspace'});
 assert.equal(normal.mapEnvironment,'normal-space');assert.equal(hyper.mapEnvironment,'hyperspace');
 assert.equal(normal.scenario.terrainType,'clear-space');assert.equal(hyper.scenario.terrainType,'hyperspace');
 hyper=executeBattle(JSON.parse(JSON.stringify(hyper)),'p1',{type:'power'});
 assert.equal(battleView(hyper,'p1').mapEnvironment,'hyperspace');assert.equal(battleView(hyper,'p2').mapEnvironment,'hyperspace');
 delete normal.mapEnvironment;assert.equal(battleView(normal,'p1').mapEnvironment,'normal-space');
 assert.throws(()=>createBattle(rows(),members,'standard',{mapEnvironment:'invalid'}),/Invalid map environment/);
});

test('new map artwork persists independently of physical space and terrain rules',()=>{
 for(const artwork of ['nebula','electromagnetic-storm']){
  let battle=createBattle(rows(),members,'standard',{mapEnvironment:artwork});
  assert.equal(battle.mapEnvironment,'normal-space');
  assert.equal(battle.scenario.terrainType,'clear-space');
  battle=executeBattle(JSON.parse(JSON.stringify(battle)),'p1',{type:'power'});
  for(const owner of ['p1','p2'])assert.equal(battleView(battle,owner).mapEnvironment,artwork);
  battle.mapEnvironment='hyperspace';
  assert.equal(battleView(battle,'p1').mapEnvironment,'hyperspace');
 }
});

test('map artwork migration preserves old rows and round trips every choice through the API projection',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  db.exec("INSERT INTO users(id,display_name,password_hash) VALUES('host','Host','disabled'); INSERT INTO games(id,title,host_id) VALUES('map-test','Map Test','host');");
  assert.equal(gameBoard(db.prepare("SELECT * FROM games WHERE id='map-test'").get()).map_environment,'normal-space');
  for(const artwork of Object.keys(MAP_ENVIRONMENTS)){
   const physical=artwork==='hyperspace'?'hyperspace':'normal-space';
   const hazards=['black-hole','black-hole-close'].includes(artwork)?battlefieldSettings(artwork,'standard').terrainHazards:[];
   db.prepare("UPDATE games SET map_environment=?,map_artwork=?,terrain_hazards_json=? WHERE id='map-test'").run(physical,storedMapArtwork(artwork),JSON.stringify(hazards));
   const row=db.prepare("SELECT * FROM games WHERE id='map-test'").get();
   assert.equal(gameBoard(row).map_environment,artwork);
  }
  assert.throws(()=>db.prepare("UPDATE games SET map_artwork='invalid' WHERE id='map-test'").run(),/CHECK constraint/);
  assert.equal(gameBoard({map_environment:'normal-space',map_artwork:null}).map_environment,'normal-space');
  assert.equal(gameBoard({map_environment:'hyperspace',map_artwork:null}).map_environment,'hyperspace');
 }finally{db.close();}
});

import {battlefieldSettings} from '../shared/terrain-editor.mjs';
import {storedMapArtwork,blackHoleField} from '../shared/black-hole-battlefield.mjs';
import {validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
test('Black Hole artwork requires its whole-map gravity and is preserved in the live battle',()=>{
 let s=createBattle(rows(),members,'standard',{mapEnvironment:'black-hole'}),h=blackHoleField(s.scenario.terrainHazards);
 assert.equal(s.mapEnvironment,'normal-space');assert.equal(s.mapArtwork,'black-hole');assert.equal(h.strength,1);assert.equal(h.hexes.length,640);
 s=executeBattle(JSON.parse(JSON.stringify(s)),'p1',{type:'power'});
 assert.equal(battleView(s,'p2').mapEnvironment,'black-hole');assert.deepEqual(blackHoleField(battleView(s,'p2').scenario.terrainHazards),h);
 assert.throws(()=>validateScenarioHazards([],{environment:'black-hole'}),/configure/);
 assert.throws(()=>validateScenarioHazards([h],{environment:'normal-space'}),/configure/);
 assert.equal(validateScenarioHazards([h],{environment:'black-hole'}).experimental,false);
 const deployed=rows();Object.assign(deployed[0],h.source);assert.throws(()=>createBattle(deployed,members,'standard',{mapEnvironment:'black-hole'}),/event horizon/);
});

import {gameLobbyRoute} from '../worker/lobby-routes.mjs';
test('host setup persists and resizes the black hole map without a new database artwork enum',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  db.exec("INSERT INTO users(id,display_name,password_hash) VALUES('host','Host','disabled'); INSERT INTO games(id,title,host_id,status) VALUES('map-test','Map Test','host','setup');");
  const adapter={prepare(sql){return {bind(...args){return {async run(){const r=db.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}};}};}};}};
  const row=()=>db.prepare("SELECT * FROM games WHERE id='map-test'").get();
  const save=async data=>{const game=gameBoard(row()),req=new Request('https://example.test/api/games/map-test/setup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({expectedRevision:game.revision,...data})});return gameLobbyRoute({req,db:adapter,gameId:'map-test',game,members:[{user_id:'host',role:'host'}],route:'setup',user:{id:'host'}});};
  let response=await save({battlefieldType:'black-hole',blackHoleStrength:4,terrainHazards:[],modelId:'attack-cruiser-rc2'});assert.equal(response.status,200,await response.clone().text());
  assert.equal(row().map_artwork,'normal-space');assert.equal(gameBoard(row()).map_environment,'black-hole');assert.equal(blackHoleField(gameBoard(row()).terrain_hazards).strength,4);
  response=await save({mapPreset:'inner-rect',modelId:'attack-cruiser-rc2'});assert.equal(response.status,200,await response.clone().text());
  const resized=gameBoard(row()),h=blackHoleField(resized.terrain_hazards);assert.equal(resized.map_preset,'inner-rect');assert.equal(h.hexes.length,10240);assert.equal(h.strength,4);
  response=await save({battlefieldType:'normal-space',modelId:'attack-cruiser-rc2'});assert.equal(response.status,200,await response.clone().text());assert.equal(gameBoard(row()).map_environment,'normal-space');assert.deepEqual(gameBoard(row()).terrain_hazards,[]);
 }finally{db.close();}
});

test('close proximity black hole artwork is distinct and requires its own matching descriptor',()=>{
 const s=createBattle(rows(),members,'standard',{mapEnvironment:'black-hole-close'}),h=blackHoleField(s.scenario.terrainHazards);
 assert.equal(s.mapEnvironment,'normal-space');assert.equal(s.mapArtwork,'black-hole-close');assert.equal(h.hexes.length,640);assert.equal(h.source,undefined);
 assert.equal(battleView(s,'p2').mapEnvironment,'black-hole-close');
 assert.equal(validateScenarioHazards([h],{environment:'black-hole-close'}).experimental,false);
 assert.throws(()=>validateScenarioHazards([h],{environment:'black-hole'}),/configure/);
 assert.throws(()=>createBattle(rows(),members,'standard',{mapEnvironment:'black-hole',scenario:{terrainHazards:[h]}}),/requires the Black Hole map/);
});
