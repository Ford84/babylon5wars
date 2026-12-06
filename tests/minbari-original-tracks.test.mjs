import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=n=>JSON.parse(readFileSync(new URL('../ship-imports/'+n+'/source-tracks.json',import.meta.url),'utf8'));
test('original source tracks preserve distinct cells and all numbered mounts',()=>{
 for(const [name,count,mounts,flyerBoxes] of [['sharlin',927,25,64],['tinashi',464,11,32]]){
  const h=read(name),cells=new Set();assert.equal(h.totalShipBoxes,count);assert.equal(h.flyerBoxesSeparate,flyerBoxes);
  const numbers=h.systems.filter(s=>s.kind==='weapon').map(s=>s.mountNumber).sort((a,b)=>a-b);assert.deepEqual(numbers,Array.from({length:mounts},(_,i)=>i+1));
  for(const s of h.systems){assert.equal(s.boxes,s.rowCoordinates.reduce((n,r)=>n+r[2],0));for(const [x,y,n] of s.rowCoordinates)for(let i=0;i<n;i++){const k=[(x+i*h.cellSize).toFixed(2),y.toFixed(2)].join(',');assert.ok(!cells.has(k),k);cells.add(k);}}
  assert.equal(cells.size,count);
 }
});
