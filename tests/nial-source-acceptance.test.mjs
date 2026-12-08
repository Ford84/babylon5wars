import test from 'node:test';
import assert from 'node:assert/strict';
import {NIAL_SOURCE as n} from '../shared/nial-fighter-source.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {newFighterFlight,resolveFighterVolleys,fighterFlightStatus} from '../shared/centauri-combat-data.mjs';
import {newFighterMovement,moveFighter} from '../shared/small-craft-movement.mjs';
import {fighterAttackModifiers} from '../shared/fighter-targeting.mjs';
import {newRazikFlight} from '../shared/centauri-combat-data.mjs';
import {resolveFighterCritical,fighterOperationalStats} from '../shared/fighter-support.mjs';
import {jammerBlocksLink} from '../shared/advanced-defences.mjs';
const f=()=>({...newFighterFlight(n.id),id:'n',owner_id:'p1',kind:'fighter-flight',status:'deployed',speed:3,facing:1,motionFacing:0,q:0,r:0});
test('original Nial FCS: Minbari carrier can purchase four six-craft flights',()=>{
 const h={faction:'Minbari',hangar:{fighters:24}};
 assert.deepEqual(fighterOptionsForCarrier(h).map(x=>x.id),[n.id,'minbari-tishat-v2-2e-sf','minbari-tishann-v1-r1']);
 const p=fighterPurchase(h,{[n.id]:4});
 assert.equal(p.count,24);assert.equal(p.points,2544);assert.equal(p.flights.length,4);
 assert.throws(()=>fighterPurchase(h,{[n.id]:5}));
 assert.equal(fighterOptionsForCarrier({...h,faction:'Centauri Republic'}).some(x=>x.id===n.id),false);
});
test('Nial has fourteen boxes and armour four applied to every linked volley',()=>{
 const r=resolveFighterVolleys(f(),{slot:1,direction:'forward',volleys:[7,7,7],linked:true});
 assert.equal(r.flight.fighters[0].damage,9);
 assert.equal(fighterFlightStatus(r.flight).activeCount,6);
 const d=resolveFighterVolleys(r.flight,{slot:1,direction:'aft',volleys:[9]});
 assert.equal(d.flight.fighters[0].destroyed,true);
 assert.equal(fighterFlightStatus(d.flight).activeCount,5);
});
test('Nial actual profile activates gravitic movement and jammer defence',()=>{
 const a=f(),b={...newRazikFlight(),id:'b',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:3,r:0,facing:4};
 newFighterMovement(a,2);assert.equal(moveFighter(a,{type:'speed',change:2}).speed,5);
 assert.equal(moveFighter(a,{type:'turn',steps:1,retainPivot:true}).facing,2);
 assert.equal(jammerBlocksLink(b,a,2),true);
 a.jinking=4;const p=fighterAttackModifiers({attacker:b,target:a,weapon:{rangePenaltyPerHex:-2},range:3,defence:8,targetSizeIndex:2});
 assert.equal(p.rangePenalty,-12);assert.equal(p.ew.targetJinking,0);
});

test('actual Nial critical disables jammer but preserves gravitic movement and Minbari penetration',()=>{
 const nial=f(),peer={...f(),id:'peer',owner_id:'p2'},enemy={...newRazikFlight(),id:'enemy',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:3,r:0,facing:4};
 assert.equal(jammerBlocksLink(peer,nial,2),false);
 assert.equal(jammerBlocksLink(enemy,nial,2),true);
 nial.fighters[0].lastDamagedTurn=2;
 const r=resolveFighterCritical(nial,2,()=>12);
 assert.equal(r.result.effect,'special');
 assert.equal(jammerBlocksLink(enemy,r.flight,2),false);
 assert.equal(fighterOperationalStats(r.flight).specialRules.graviticDrive,true);
});
