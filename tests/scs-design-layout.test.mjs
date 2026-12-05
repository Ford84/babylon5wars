import test from 'node:test';
import assert from 'node:assert/strict';
import {designerBases,newDraft,materialiseDraft,quoteDraft,parseDraft,reconcileDraftLayout,weaponTemplates} from '../shared/ship-designer.mjs';
import {buildScsLayout,changeLayoutOverride,exportScsSvg,exportScsGeometry} from '../shared/scs-design-layout.mjs';
const id='centauri-primus-v3-2e-sf',fresh=()=>newDraft(id);
const load=d=>{const {design,base}=materialiseDraft(d);return {design,base,layout:buildScsLayout(design,base,d.layout)}};
test('source hulls preserve exact damage rectangles and complete track inventory',()=>{
 assert.ok(designerBases().length>0);
 for(const b of designerBases()){
  const {design,base,layout}=load(newDraft(b.id));
  assert.equal(layout.totalBoxes,design.scs.systems.reduce((n,s)=>n+s.boxes,0),b.id);
  assert.equal(layout.tracks.length,design.scs.systems.length,b.id);
  for(const s of base.scs.systems){
   const t=layout.tracks.find(t=>t.id===s.id);
   assert.equal(t.count,s.boxes,b.id+' '+s.id);
   if(s.damageBoxes?.length===s.boxes)assert.deepEqual(t.boxes.map(x=>x.rect),s.damageBoxes.map(x=>x.rect),b.id+' '+s.id);
  }
  assert.equal(layout.placedBoxes,layout.totalBoxes,b.id);assert.equal(layout.approved,false);
 }
});
test('moving original track translates rectangles, preserves price and original data',()=>{
 const d=fresh(),{layout,base}=load(d),t=layout.tracks.find(x=>x.id==='sensors'),before=JSON.stringify(base);
 d.layout=changeLayoutOverride([],t.id,{x:t.placement[0]+5,y:t.placement[1]+10});
 const moved=load(d).layout.tracks.find(x=>x.id===t.id);
 assert.equal(moved.origin,'translated');assert.equal(moved.boxes.length,t.boxes.length);
 for(let i=0;i<t.boxes.length;i++)for(let j=0;j<4;j++)assert.ok(Math.abs(moved.boxes[i].rect[j]-t.boxes[i].rect[j]-(j%2?10:5))<.011);
 assert.equal(quoteDraft(d).totalCP,830);assert.equal(JSON.stringify(base),before);assert.deepEqual(parseDraft(JSON.stringify(d)),d);
});
test('reflow and resize regenerate damage counts, never authorise a hull',()=>{
 const d=fresh(),before=load(d),s=before.design.scs.systems.find(s=>s.id==='sensors');
 d.operations.push({type:'edit-system',id:s.id,field:'boxes',value:s.boxes+3});d.layout=[{id:s.id,x:100,y:110,columns:4}];
 const {design,layout}=load(d),t=layout.tracks.find(t=>t.id===s.id);
 assert.equal(t.boxes.length,s.boxes+3);assert.equal(t.origin,'generated');assert.equal(t.boxes[0].rect[0],100);
 const out=exportScsGeometry(layout,design),track=out.systems.find(t=>t.id===s.id);
 assert.equal(track.rows.reduce((a,b)=>a+b,0),s.boxes+3);assert.equal(track.verified,false);
 assert.equal(out.approved,false);assert.equal(design.selectable,false);assert.equal(quoteDraft(d).totalCP,null);
});
test('new mount auto-placement and removed track override cleanup',()=>{
 const d=fresh(),t=weaponTemplates().find(t=>t.weaponId==='twin-array');d.operations.push({type:'add-mount',templateId:t.id,section:'forward'});
 const {layout}=load(d),mount=layout.tracks.find(t=>t.id==='draft_mount_0');
 assert.ok(mount.boxes);assert.equal(mount.count,t.boxes);assert.equal(mount.origin,'generated');
 d.layout=[{id:mount.id,x:mount.placement[0],y:mount.placement[1]}];
 const next=reconcileDraftLayout({...d,operations:[...d.operations,{type:'remove-system',id:mount.id}]});
 assert.deepEqual(next.layout,[]);assert.ok(!load(next).layout.tracks.some(t=>t.id===mount.id));
});
test('geometry audit detects overlapping squares, out of bounds and invalid overrides',()=>{
 const d=fresh(),{layout}=load(d),a=layout.tracks[0],b=layout.tracks[1];
 d.layout=[{id:a.id,x:50,y:50,columns:1},{id:b.id,x:50,y:50,columns:1}];
 assert.ok(load(d).layout.issues.some(i=>i.code==='overlapping-tracks'&&i.ids.includes(a.id)&&i.ids.includes(b.id)));
 d.layout=[{id:a.id,x:612,y:792,columns:1}];assert.ok(load(d).layout.issues.some(i=>i.code==='outside-page'&&i.ids.includes(a.id)));
 for(const bad of [[{id:'missing',x:0,y:0}],[{id:a.id,x:-1,y:0}],[{id:a.id,x:0,y:0,columns:0}],[{id:a.id,x:0,y:0},{id:a.id,x:5,y:5}]]){
  d.layout=bad;assert.throws(()=>materialiseDraft(d),/layout system|SCS position|SCS columns/);
 }
});
test('SVG standalone escaped draft; legacy draft imports remain valid',()=>{
 const d=fresh();delete d.layout;d.name='<Fleet & Design>';
 const parsed=parseDraft(JSON.stringify(d));assert.equal(quoteDraft(parsed).totalCP,830);
 const {design,layout}=load(parsed),svg=exportScsSvg(layout,design);
 assert.match(svg,/&lt;Fleet &amp; Design&gt;/);assert.match(svg,/UNAPPROVED DESIGN STUDY/);
 assert.doesNotMatch(svg,/<Fleet|<script|href=/);assert.equal((svg.match(/data-system-id=/g)||[]).length,layout.tracks.length);
});
