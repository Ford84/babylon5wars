import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../docs/historical-scs/constellation/',import.meta.url);
const read=n=>readFileSync(new URL(n,root),'utf8');
const spec=JSON.parse(read('confederation-variant-spec.json'));
const library=JSON.parse(read('confederation-primary-vector-library.json'));
const svg=read('confederation-primary-layout-draft.svg');
test('primary variant preserves all 291 source-sized cells and unique identifiers',()=>{
 const ids=[...svg.matchAll(/data-variant-cell="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,291);assert.equal(new Set(ids).size,291);
 for(const c of library){assert.equal(c.boxes,spec.systems[c.id][0]);assert.equal(c.armour,spec.systems[c.id][1]);for(let i=1;i<=c.boxes;i++)assert.ok(ids.includes(c.id+':'+i));}
});
test('primary ratings and power agree with source audit',()=>{
 for(const [id,rating,power] of [['engine',14,56],['sensors',9,6],['hangar',6,null],['regen_generator',4,36]]){
 assert.match(svg,new RegExp('data-variant-rating="'+id+'"[^>]*>'+rating+'<'));
 if(power!==null){assert.match(svg,new RegExp('data-variant-power="'+id+'"[^>]*>'+power+'<'));assert.ok(svg.includes('data-variant-power-diamond="'+id+'"'));}
 }
 assert.ok(svg.includes('Engravers Gothic BT'));
});
test('cardinal shield projections remain separate and total 144',()=>{
 assert.deepEqual(spec.projectors.map(p=>[p.start,p.end,p.coverageDegrees]),[[315,45,90],[45,135,90],[135,225,90],[225,315,90]]);
 assert.equal(spec.projectors.reduce((n,p)=>n+p.capacity,0),144);
});

test('propulsion draft preserves all 248 unique damage cells',()=>{
 const propulsion=read('confederation-propulsion-layout-draft.svg');
 const ids=[...propulsion.matchAll(/data-variant-cell="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,248);assert.equal(new Set(ids).size,248);
 for(const [id,n] of [['warp_1',45],['warp_2',45],['warp_3',45],['warp_4',45],['aft_thrust_1',20],['aft_thrust_2',20],['jump_aft_centre',28]]){
 assert.equal(spec.systems[id][0],n);
 for(let i=1;i<=n;i++)assert.ok(ids.includes(id+':'+i));
 }
 assert.equal(spec.systems.jump_aft_centre[1],5);
 assert.equal(spec.jumpDelay,24);
});

test('weapon draft matches all installed mounts, firing arcs and 110 damage cells',async()=>{
 const {default:hull}=await import('../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs');
 const weapons=read('confederation-weapons-layout-draft.svg');
 const ids=[...weapons.matchAll(/data-variant-cell="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,110);assert.equal(new Set(ids).size,110);
 assert.equal([...weapons.matchAll(/data-mount-number="/g)].length,24);
 for(const m of hull.weaponMounts){
 assert.ok(weapons.includes('data-mount-number="'+m.mountNumber+'"'));
 assert.ok(weapons.includes('data-variant-arc="'+m.id+'" data-start="'+m.arc.start+'" data-end="'+m.arc.end+'" data-coverage="'+m.arc.coverageDegrees+'"'));
 for(let i=1;i<=m.damageBoxes;i++)assert.ok(ids.includes(m.id+':'+i));
 }
 assert.equal([...weapons.matchAll(/data-power="(\d+)"/g)].reduce((n,m)=>n+Number(m[1]),0),112);
});

test('shield draft separates 76 equipment cells from four numerical facing indicators',()=>{
 const shields=read('confederation-shields-layout-draft.svg');
 const ids=[...shields.matchAll(/data-variant-cell="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,76);assert.equal(new Set(ids).size,76);
 for(let i=0;i<4;i++){
 const p=spec.projectors[i];
 for(const [id,n] of [[p.id,7],['hybrid_'+i,12]])for(let j=1;j<=n;j++)assert.ok(ids.includes(id+':'+j));
 assert.ok(shields.includes('data-variant-arc="'+p.id+'" data-start="'+p.start+'" data-end="'+p.end+'" data-coverage="90"'));
 assert.ok(shields.includes('data-variant-arc="hybrid_'+i+'" data-start="'+((270+i*90)%360)+'" data-end="'+((90+i*90)%360)+'" data-coverage="180"'));
 assert.ok(shields.includes('data-shield-current="'+p.face+'">36<'));
 assert.ok(shields.includes('data-shield-max="'+p.face+'">/36<'));
 }
 assert.equal([...shields.matchAll(/data-variant-facing="/g)].length,4);
 assert.ok(ids.every(id=>!id.startsWith('shield-facing')));
});

test('statistics and hit charts match the existing hull and audited specification',async()=>{
 const {default:hull}=await import('../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs');
 const stats=JSON.parse(read('confederation-sheet-statistics.json'));
 assert.equal(stats.points,1175);assert.equal(stats.serviceYear,2247);
 assert.deepEqual(stats.turnCost,hull.turnCost);assert.deepEqual(stats.turnDelay,hull.turnDelay);
 assert.deepEqual(stats.hitCharts,hull.hitCharts);
 for(const rows of Object.values(stats.hitCharts))assert.deepEqual(rows.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i)),Array.from({length:20},(_,i)=>i+1));
 assert.equal(Object.keys(stats.systemLabels).length,49);
 assert.equal(stats.weaponMounts.length,24);
});
