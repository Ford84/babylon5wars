import test from 'node:test';
import assert from 'node:assert/strict';
import {newSentriFlight,newRazikFlight} from '../shared/centauri-combat-data.mjs';
import {prepareFighterExchange,finishFighterExchange} from '../shared/fighter-combat.mjs';
import {commitFighterOrders} from '../shared/fighter-orders.mjs';
const geometry=()=>({allowed:true,range:20,direction:'forward'});
const flights=()=>[{...newSentriFlight(),id:'a',owner_id:'one',kind:'fighter-flight',status:'deployed'},{...newRazikFlight(),id:'b',owner_id:'two',kind:'fighter-flight',status:'deployed'}];
const orders=[{attackerId:'a',targetId:'b'}];
test('missed attack records firing turn and prevents repeat firing',()=>{
 const original=flights();
 const exchange=prepareFighterExchange(original,orders,geometry,()=>20,4);
 assert.equal(exchange.attacks[0].result.hits,0);
 const result=finishFighterExchange(exchange,()=>1);
 assert.equal(result.flights[0].weaponHistory.primary,4);
 assert.equal(original[0].weaponHistory,undefined);
 assert.throws(()=>commitFighterOrders(result.flights,{},'one',orders,geometry,4));
 assert.doesNotThrow(()=>commitFighterOrders(result.flights,{},'one',orders,geometry,5));
});
test('unknown weapon rejected before firing',()=>{
 assert.throws(()=>commitFighterOrders(flights(),{},'one',[{...orders[0],weaponId:'invalid'}],geometry,1));
});
