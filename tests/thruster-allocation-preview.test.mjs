import test from 'node:test';
import assert from 'node:assert/strict';
import {largeAllocationSpace,representativeThrusterAllocations} from '../shared/thruster-allocation-preview.mjs';
import {manoeuvreIncrementalEngineCost} from '../shared/thruster-criticals.mjs';
test('large six-thruster Planet-Killer allocation space produces bounded legal representatives',()=>{
 const ids=Array.from({length:6},(_,i)=>'t'+i),ledger=Object.fromEntries(ids.map(id=>[id,{rating:6,used:0}]));
 assert.equal(largeAllocationSpace([ids],36),true);
 const a=representativeThrusterAllocations([ids],36,ledger);
 assert.ok(a.length>0&&a.length<=2);
 assert.ok(a.some(x=>ids.every(id=>x[id]===6)));
 for(const x of a){assert.equal(Object.values(x).reduce((n,v)=>n+v,0),36);assert.ok(Object.values(x).every(v=>v<=12));}
});
test('minimum cost respects damage, prior use and both odd splits',()=>{
 const ledger={a:{rating:2,used:1},b:{rating:3,used:0},c:{rating:2,used:0}},effects={a:{efficiencyLosses:2},b:{outletFailures:1}};
 const a=representativeThrusterAllocations([['a','b'],['c']],5,ledger,effects);
 assert.ok(a.length>0&&a.length<=4);
 const all=[];for(let x=0;x<=3;x++)for(let y=0;y<=6;y++)for(let z=0;z<=4;z++)if(x+y+z===5&&Math.abs(x+y-z)<=1)all.push({a:x,b:y,c:z});
 assert.equal(Math.min(...a.map(x=>manoeuvreIncrementalEngineCost(x,ledger,effects))),Math.min(...all.map(x=>manoeuvreIncrementalEngineCost(x,ledger,effects))));
 assert.deepEqual(representativeThrusterAllocations([['a'],['c']],20,ledger,effects),[]);
});
test('small distributions keep the original enumerator',()=>assert.equal(largeAllocationSpace([['a','b'],['c']],4),false));
