import test from 'node:test';
import assert from 'node:assert/strict';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
const ships=[{id:'a',q:0,r:0,facing:1},{id:'b',q:2,r:0,facing:4}];
const attack={id:'a:twin_nose_port:1',shipId:'a',targetId:'b',mountId:'twin_nose_port',chargeTurns:null,order:1,hit:true,blockers:[]};
const roll={attackId:attack.id,roll:1,locationRoll:4,primaryRoll:1,damageDice:[9]};
test('same-tier reducer applies recorded dice to forward plasma track without mutation',()=>{
 const input={ships,attacks:[attack],rollJournal:[roll]};
 const one=adjudicateVorchanShipTier(input),two=adjudicateVorchanShipTier(input);
 assert.deepEqual(one,two);assert.equal(one.complete,true);assert.equal(one.states.b.tracks.plasma_forward.marked,9);
});
test('defender selects among surviving twin arrays before later damage can proceed',()=>{
 const ambiguous={...roll,locationRoll:6};
 const x=adjudicateVorchanShipTier({ships,attacks:[attack],rollJournal:[ambiguous]});
 assert.equal(x.complete,false);assert.equal(x.pending[0].type,'system');assert.equal(x.states.b.tracks.twin_nose_port.marked,0);
 const y=adjudicateVorchanShipTier({ships,attacks:[attack],rollJournal:[ambiguous],defenderChoices:{[attack.id]:{systemChoice:'twin_nose_starboard'}}});
 assert.equal(y.complete,true);assert.equal(y.states.b.tracks.twin_nose_starboard.marked,6);
});
test('damage application is blocked if a preceding hit has an unresolved defender choice',()=>{
 const later={...attack,id:'a:twin_nose_starboard:1',mountId:'twin_nose_starboard',order:2};
 const x=adjudicateVorchanShipTier({ships,attacks:[attack,later],rollJournal:[{...roll,locationRoll:6},{...roll,attackId:later.id}]});
 assert.equal(x.pending.length,1);assert.equal(x.outcomes.length,0);assert.equal(x.complete,false);
});

test('SR6.3: reciprocal conventional attacks survive destruction of their firing mounts within the same tier',()=>{
 const reverse={...attack,id:'b:twin_nose_port:1',shipId:'b',targetId:'a'};
 const input={ships,attacks:[attack,reverse],rollJournal:[{...roll,locationRoll:6},{...roll,attackId:reverse.id,locationRoll:6}],defenderChoices:{[attack.id]:{systemChoice:'twin_nose_port'},[reverse.id]:{systemChoice:'twin_nose_port'}}};
 const before=structuredClone(input);
 const result=adjudicateVorchanShipTier(input);
 assert.equal(result.complete,true);
 assert.equal(result.states.b.tracks.twin_nose_port.marked,6);
 assert.equal(result.states.a.tracks.twin_nose_port.marked,6);
 assert.deepEqual(new Set(result.outcomes.map(o=>o.attackId)),new Set([attack.id,reverse.id]));
 assert.deepEqual(input,before,'The firing snapshot must remain immutable');
 const replay=adjudicateVorchanShipTier(JSON.parse(JSON.stringify(input)));
 assert.deepEqual(replay,result);
});

test('SR6.4: committed hit against eliminated target records cancellation without damage dice',()=>{
 const initial=adjudicateVorchanShipTier({ships,attacks:[],rollJournal:[]}).states;
 initial.b.shipDestroyed=true;
 const input={ships,attacks:[attack],rollJournal:[{attackId:attack.id,roll:1}],initialDamage:initial};
 const before=structuredClone(input);
 const result=adjudicateVorchanShipTier(input);
 assert.equal(result.complete,true);
 assert.deepEqual(result.outcomes,[{attackId:attack.id,targetId:'b',alreadyDestroyed:true}]);
 assert.deepEqual(result.states,initial);
 assert.deepEqual(result.pending,[]);
 assert.deepEqual(result.exposures,[]);
 assert.deepEqual(input,before);
});
test('SR6.4: eliminated target does not absorb or redirect an independent committed attack',()=>{
 const units=[...ships,{id:'c',q:2,r:0,facing:4}];
 const initial=adjudicateVorchanShipTier({ships:units,attacks:[],rollJournal:[]}).states;
 initial.b.shipDestroyed=true;
 const other={...attack,id:'a:twin_nose_starboard:1',mountId:'twin_nose_starboard',targetId:'c',order:2};
 const result=adjudicateVorchanShipTier({ships:units,attacks:[attack,other],rollJournal:[{attackId:attack.id,roll:1},{...roll,attackId:other.id}],initialDamage:initial});
 assert.equal(result.complete,true);
 assert.deepEqual(result.states.b,initial.b);
 assert.deepEqual(result.states.a,initial.a);
 assert.equal(result.states.c.tracks.plasma_forward.marked,9);
 assert.equal(result.outcomes.find(o=>o.attackId===attack.id).alreadyDestroyed,true);
 assert.equal(result.outcomes.find(o=>o.attackId===other.id).targetId,'c');
 assert.equal(result.criticalChecksDeferred,true);
});
