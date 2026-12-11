import test from 'node:test';
import assert from 'node:assert/strict';
import {phaseRestrictions} from '../shared/shadow-phasing.mjs';
import {telepathAttack,newTelepathState} from '../shared/telepathic-attacks.mjs';
import {telepathRelocation} from '../shared/shadow-special-scenarios.mjs';
test('staged psychic lock blocks fire and fighter operations only in the specified turn',()=>{
 const d={shadowTelepathy:{turn:2,weaponsBlocked:true,hangarBlocked:true}};
 assert.equal(phaseRestrictions(d,2).fireBlocked,true);
 assert.equal(phaseRestrictions(d,2).fighterBlocked,true);
 assert.equal(phaseRestrictions(d,3).fireBlocked,false);
 assert.equal(phaseRestrictions(d,3).fighterBlocked,false);
});
test('relocating ordinary telepath cannot attempt lock before arrival',()=>{
 const t=newTelepathState({rating:8,kind:'ordinary',location:'bridge',unitKind:'ship'});
 const moving=telepathRelocation(t,{turn:1,from:{id:'bridge',section:'primary'},to:{id:'weapon',section:'port',intact:true}});
 assert.throws(()=>telepathAttack({state:moving,source:{id:'s',owner_id:'a',q:0,r:0,facing:1},target:{id:'t',owner_id:'b',q:2,r:0,facing:4},targetProfile:{integratedPilot:true,telepathyCompatible:true},turn:2,phase:'telepathic_attacks',actorId:'a',scenarioAuthorised:true,roll:1}));
});
