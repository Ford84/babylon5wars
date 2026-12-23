import test from 'node:test';
import assert from 'node:assert/strict';
import {hexPositions,mapBounds,gateSegments,turnSignal,parseUnitMap,ownedSystems,commandPath} from '../src/grand-campaign-ui.mjs';
test('map uses only supplied known systems and linked visible gates',()=>{
 const g={systems:[{id:'a',q:0,r:0},{id:'b',q:2,r:0}],gates:[{id:'ga',systemId:'a'},{id:'gb',systemId:'b'},{id:'hidden',systemId:'x'}],
  lanes:[{id:'visible',a:'ga',b:'gb'},{id:'hidden-lane',a:'ga',b:'hidden'}]};
 const p=hexPositions(g);assert.equal(p.length,2);assert.equal(gateSegments(g,p).length,1);
 assert.ok(!mapBounds(p).includes('NaN'));assert.equal(mapBounds([]),'-2 -2 4 4');
});
test('request helpers preserve identities and reject duplicate mappings',()=>{
 assert.deepEqual(parseUnitMap('a=x, b=y'),[{unitId:'a',tacticalUnitId:'x'},{unitId:'b',tacticalUnitId:'y'}]);
 assert.throws(()=>parseUnitMap('a=x, b=x'));assert.throws(()=>parseUnitMap('a=x,'));
 assert.deepEqual(turnSignal({turnBoard:{turn:2}},'ready','id'),{id:'id',type:'ready',turn:2});
 assert.throws(()=>turnSignal({},'ready','id'));
 assert.equal(commandPath('grand-id','turn'),'/grand-campaigns/grand-id/turn');
 assert.deepEqual(ownedSystems({empireId:'a',systems:[{id:'x',ownerEmpireId:'a'},{id:'y',ownerEmpireId:'b'}]}).map(x=>x.id),['x']);
});
