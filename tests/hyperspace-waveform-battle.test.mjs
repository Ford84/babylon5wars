import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {setupBattleWaveforms,resolveWaveformPath,moveBattleWaveforms,waveformFields} from '../shared/battle-hyperspace-waveforms.mjs';
import {validateHyperspaceWaveforms} from '../shared/hyperspace-hazards.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=()=>players.map((p,i)=>({id:'s'+i,owner_id:p.user_id,label:'Ship '+i,q:3+i*8,r:10,facing:i?4:1,speed:2,private_state:{trial:newVorchanTrialState('s'+i,p.user_id,3+i*8,10,i?4:1)}}));
const staticWave={id:'w',hexes:[{q:4,r:9},{q:4,r:10},{q:4,r:11}]};
function state(wave=staticWave){return createBattle(rows(),players,'standard',{mapEnvironment:'hyperspace',scenario:{hyperspaceWaveforms:[wave]}})}
test('internal scenario validates finite contiguous waveform and supports operations and rejects normal space',()=>{
 assert.equal(validateHyperspaceWaveforms([staticWave])[0].speed,0);
 assert.throws(()=>validateHyperspaceWaveforms([{...staticWave,hexes:[{q:1,r:1},{q:2,r:2}]}]));
 assert.throws(()=>validateHyperspaceWaveforms([{...staticWave,hexes:[{q:1,r:1},{q:1,r:3}]}]));
 assert.throws(()=>createBattle(rows(),players,'standard',{mapEnvironment:'normal-space',scenario:{hyperspaceWaveforms:[staticWave]}}));
 assert.doesNotThrow(()=>createBattle(rows(),players,'standard',{mapEnvironment:'hyperspace',operations:true,scenario:{hyperspaceWaveforms:[staticWave]}}));
 const plain=createBattle(rows(),players,'standard',{mapEnvironment:'hyperspace'});
 assert.equal(plain.hyperspaceWaveformState,undefined);
});
test('actual movement command resolves static waveform once on entered hex with standard damage',()=>{
 let s=state();
 for(const p of players)s=executeBattle(s,p.user_id,{type:'power'});
 for(const p of players)s=executeBattle(s,p.user_id,{type:'initiative'},()=>p.user_id==='p1'?1:20);
 s=executeBattle(s,'p1',{type:'ew'});s=executeBattle(s,'p2',{type:'ew'},()=>1);
 assert.equal(s.phase,'movement');
 s=executeBattle(s,'p1',{type:'move',shipId:'s0',action:{type:'advance',hexes:1}},()=>16);
 const hits=s.journal.filter(e=>e.type==='hyperspace_waveform_hit');
 assert.equal(hits.length,1);assert.equal(hits[0].shipId,'s0');assert.equal(hits[0].damage,8);assert.equal(hits[0].direction,'forward');assert.equal(hits[0].mode,'standard');
 assert.deepEqual(battleView(s,'p1').hyperspaceWaveforms,waveformFields(s));
});
test('moving wave resolves after movement, persisted state prevents repeated damage after reload',()=>{
 const s=state({id:'moving',hexes:[{q:2,r:10}],speed:1,direction:1});s.phase='movement';
 const die=sides=>Math.min(sides,16);
 moveBattleWaveforms(s,die);
 const event=s.journal.find(e=>e.type==='hyperspace_waveform_hit');assert.ok(event);assert.equal(event.damage,12);assert.equal(event.direction,'aft');assert.equal(event.relativeSpeed,3);
 assert.deepEqual(waveformFields(s)[0].hexes,[{q:3,r:10}]);
 const [visual]=battleView(s,'p1').hyperspaceObjects;assert.equal(visual.hyperspaceKind,'waveform');assert.equal(visual.speed,1);assert.equal(visual.direction,1);assert.deepEqual(visual.hexes,[{q:3,r:10}]);
 const saved=JSON.parse(JSON.stringify(s));moveBattleWaveforms(saved,()=>{throw Error('Waveform must not reroll')});assert.deepEqual(saved,s);
});
