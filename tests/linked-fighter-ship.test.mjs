import test from 'node:test';
import assert from 'node:assert/strict';
import {initialVorchanDamage,vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {VORCHAN_SCS_IDENTIFICATION as scs} from '../shared/vorchan-scs-identification.mjs';
import {applyFighterShipGroup} from '../shared/fighter-ship-combat.mjs';
const id='forward_port_thrust',other='forward_starboard_thrust';
const sys=scs.systems.find(s=>s.id===id);
const locationRoll=Array.from({length:20},(_,i)=>i+1).find(n=>vorchanHitToken({incoming:'forward',locationRoll:n,primaryRoll:1}).candidates?.includes(id));
const preview={direction:'forward',weapon:{guns:2,linked:true}};
const group=(a,b)=>({volleys:[a,b].map(damage=>({damage,locationRoll,primaryRoll:1}))});
test('linked group requires one defender choice and pays armour twice',()=>{
 const state=initialVorchanDamage();
 const g=group(sys.armour+1,sys.armour+1);
 assert.equal(applyFighterShipGroup(state,preview,g).requiresChoice,true);
 const r=applyFighterShipGroup(state,preview,g,{systemChoice:id});
 assert.equal(r.state.tracks[id].marked,2);
 assert.equal(r.state.tracks[other].marked,0);
 assert.equal(state.tracks[id].marked,0);
});
test('second linked volley bypasses destroyed thruster and strikes structure',()=>{
 const state=initialVorchanDamage();state.tracks[id].marked=sys.boxes-1;
 const structure=scs.systems.find(s=>s.id==='forward_structure');
 const r=applyFighterShipGroup(state,preview,group(sys.armour+1,structure.armour+2),{systemChoice:id});
 assert.equal(r.state.tracks[id].marked,sys.boxes);
 assert.equal(r.state.tracks[other].marked,0);
 assert.equal(r.state.tracks.forward_structure.marked,2);
 assert.equal(r.results[1].trace[0].systemId,'forward_structure');
});
