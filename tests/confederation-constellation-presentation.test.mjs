import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import hull from '../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {
  CONFEDERATION_SHEET,confederationPresentation,confederationCell,
  confederationMountBounds,confederationShieldLabels
} from '../shared/confederation-constellation-presentation.mjs';
import Controls from '../src/ConfederationConstellationControls.mjs';

const index=JSON.parse(readFileSync(new URL('../docs/historical-scs/constellation/confederation-migration-index.json',import.meta.url)));
const svg=readFileSync(new URL('../public'+CONFEDERATION_SHEET,import.meta.url),'utf8');
const source=readFileSync(new URL('../docs/historical-scs/constellation/confederation-master-stage10-3g-expanded.svg',import.meta.url));
const flatten=node=>node&&typeof node==='object'?[node,...[node.props?.children].flat(Infinity).flatMap(flatten)]:[];

test('the indexed source and registered systems match all rendered cells',()=>{
  assert.equal(createHash('sha256').update(source).digest('hex'),index.sourceSha256);
  assert.equal(index.systems.length,49);
  const cells=hull.scs.systems.flatMap(s=>s.damageBoxes);
  const drawn=[...svg.matchAll(/data-variant-cell="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(cells.length,725);
  assert.equal(drawn.length,725);
  assert.deepEqual(new Set(drawn),new Set(cells.map(c=>c.id)));
  for(const cell of cells){
    const b=confederationCell(cell.id);
    assert.ok(b&&b.every(Number.isFinite));
    assert.ok(b[0]>=105&&b[1]>=235&&b[2]<=500&&b[3]<=780);
  }
  assert.equal(confederationCell('missing'),undefined);
});

test('presentation is limited to the indexed revision and mount bounds',()=>{
  assert.equal(confederationPresentation(hull).sheet,CONFEDERATION_SHEET);
  assert.equal(confederationPresentation({...hull,dataRevision:2}),null);
  assert.equal(confederationPresentation({...hull,scsImage:'other.svg'}),null);
  for(const mount of hull.weaponMounts){
    const b=confederationMountBounds(mount.id);
    assert.ok(b&&b[2]>b[0]&&b[3]>b[1]);
    const system=hull.scs.systems.find(s=>s.id===mount.id);
    for(const cell of system.damageBoxes){
      const [x,y,r,d]=confederationCell(cell.id);
      assert.ok(x>=b[0]&&y>=b[1]&&r<=b[2]&&d<=b[3]);
    }
  }
  assert.deepEqual(Object.keys(confederationShieldLabels()).sort(),['aft','forward','port','starboard']);
});

test('controls update shield values and toggle the correct mount by pointer and keyboard',()=>{
  let selected;
  const damage={regenerativeShields:{strength:{forward:0,port:12,starboard:36,aft:7}}};
  const nodes=flatten(Controls({hull,damage,selected:null,onSelect:id=>selected=id}));
  const shields=nodes.filter(n=>n.props?.['data-confederation-shield']);
  assert.equal(shields.length,4);
  assert.ok(shields.find(n=>n.props['data-confederation-shield']==='forward').props.children);
  const mounts=nodes.filter(n=>n.props?.['data-confederation-mount']);
  assert.equal(mounts.length,24);
  mounts[0].props.onClick();
  assert.equal(selected,hull.weaponMounts[0].id);
  const active=flatten(Controls({hull,damage,selected,onSelect:id=>selected=id}))
    .find(n=>n.props?.['data-confederation-mount']===selected);
  assert.equal(active.props['aria-pressed'],true);
  let prevented=false;
  active.props.onKeyDown({key:'Enter',preventDefault:()=>prevented=true});
  assert.equal(selected,null);
  assert.equal(prevented,true);
  assert.equal(flatten(Controls({hull,damage,onSelect:()=>{},enabled:false}))
    .filter(n=>n.props?.['data-confederation-mount']).length,0);
});
