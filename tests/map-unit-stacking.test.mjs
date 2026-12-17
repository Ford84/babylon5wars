import test from 'node:test';
import assert from 'node:assert/strict';
import {mapUnitLayout} from '../shared/map-unit-layout.mjs';
import {actingOrderUnit,orderUnitLabel} from '../src/order-unit.mjs';

test('shared hexes stack largest first with stable ties and unchanged game positions',()=>{
 const units=[{id:'small',q:3,r:10,size:3},{id:'large',q:3,r:10,size:30},{id:'medium-b',q:3,r:10,size:12},{id:'medium-a',q:3,r:10,size:12},{id:'marker',kind:'jump-point',q:3,r:10,size:1}];
 const original=structuredClone(units);
 const layout=mapUnitLayout(units,30,20,undefined,u=>u.size);
 const byId=Object.fromEntries(layout.map(x=>[x.unit.id,x]));
 assert.deepEqual(['large','medium-a','medium-b','small'].map(id=>byId[id].stackIndex),[0,1,2,3]);
 assert.ok(byId.small.stackHeight>byId['medium-b'].stackHeight);
 assert.equal(byId.marker.shared,false);
 assert.deepEqual(units,original);
 assert.deepEqual(mapUnitLayout([...units].reverse(),30,20,undefined,u=>u.size).map(x=>[x.unit.id,x.stackIndex]).sort(),layout.map(x=>[x.unit.id,x.stackIndex]).sort());
});
test('acting unit follows orders independently of map selection and ownership',()=>{
 const ships=[{id:'a',owner_id:'me'},{id:'b',owner_id:'me'},{id:'enemy',owner_id:'other'}];
 const detail={needsAction:true,game:{status:'active',phase_id:'power'},ships,unitPhaseLocks:{a:true}};
 assert.equal(actingOrderUnit(detail,'me','a').id,'b');
 assert.equal(actingOrderUnit({...detail,unitPhaseLocks:{}},'me','b').id,'b');
 assert.equal(actingOrderUnit({...detail,needsAction:false},'me','b'),null);
 assert.equal(actingOrderUnit({...detail,game:{...detail.game,phase_id:'movement'},movingUnitId:'enemy'},'me','b'),null);
 const shuttle={id:'s',owner_id:'me'};
 assert.equal(actingOrderUnit({...detail,game:{...detail.game,phase_id:'movement'},movingUnitId:'s',shuttles:[shuttle]},'me').id,'s');
});
test('generic unit labels resolve to the registered ship name',()=>{
 assert.equal(orderUnitLabel({label:'Unit name',public_state:{libraryId:'vorchan'}},()=>({name:'Vorchan Warship'})),'Vorchan Warship');
 assert.equal(orderUnitLabel({label:'First Vorchan'}),'First Vorchan');
});
