import test from 'node:test';
import assert from 'node:assert/strict';
import {newDraft,materialiseDraft,quoteDraft,parseDraft,reconcileDraftLayout,weaponTemplates,designerBases} from '../design/ship-designer.mjs';
import {buildCombatDraft,compileCombatDraft,draftArc,previewArc,assignHit,setDraftArc,resetDraftArc,validateCombatOverrides} from '../scs/scs-combat-draft.mjs';
import {damageSystemCandidates} from '../../../shared/vorchan-damage.mjs';
import {physicalMountArc} from '../../../shared/weapon-targeting.mjs';
const fresh=()=>newDraft('centauri-primus-v3-2e-sf');
const load=d=>{const {design,base}=materialiseDraft(d);return {design,base,state:buildCombatDraft(design,base,d.combat)}};
test('reference arcs and all source d20 rows use authoritative resolver',()=>{
 for(const ref of designerBases()){
  const {base,state}=load(newDraft(ref.id));
  for(const a of state.arcs)if(a.origin==='source')assert.deepEqual(a.arc,base.weaponMounts.find(m=>m.id===a.id).arc);
  for(const [section,rows] of Object.entries(state.charts)){
   assert.equal(rows.length,20);
   for(const [i,row] of rows.entries()){
    const token=base.hitCharts[section].find(([lo,hi])=>i+1>=lo&&i+1<=hi)?.[2];
    assert.equal(row.token,token??null);
    if(token&&token!=='primary')assert.deepEqual(row.ids,damageSystemCandidates(token,section,base.id));
   }
  }
  assert.deepEqual(state.sideChoice,['port','starboard'].filter(s=>!base.hitCharts?.[s]));
  assert.equal(state.approved,false);
 }
});
test('arc proposals wrap, support full coverage and match actual targeting preview',()=>{
 for(const start of Array.from({length:12},(_,i)=>i*30))for(const width of [60,120,180,240,300,360]){
  const arc=draftArc(start,width);assert.equal(arc.end,(start+width)%360);assert.equal(arc.verified,false);
  for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++)if(q||r){
   assert.equal(previewArc(arc,q,r),physicalMountArc({shooter:{q:0,r:0,facing:0},target:{q,r},arc:{...arc,verified:true}}).allowed);
  }
 }
 assert.throws(()=>draftArc(15,120),/increments/);assert.throws(()=>draftArc(0,0),/increments/);
});
test('arc edits round trip, restore original and never become priced or verified',()=>{
 const d=fresh(),{base}=load(d),m=base.weaponMounts[0],before=JSON.stringify(base);
 d.combat=setDraftArc(d.combat,m.id,300,120);
 const {state}=load(d),a=state.arcs.find(a=>a.id===m.id);
 assert.equal(a.origin,'draft');assert.equal(a.arc.end,60);assert.equal(a.arc.verified,false);
 assert.equal(quoteDraft(d).totalCP,null);assert.equal(quoteDraft(d).subtotalCP,830);
 assert.deepEqual(parseDraft(JSON.stringify(d)),d);
 assert.equal(JSON.stringify(base),before);
 d.combat=resetDraftArc(d.combat,m.id);assert.deepEqual(load(d).state.arcs.find(a=>a.id===m.id).arc,m.arc);
 assert.equal(quoteDraft(d).totalCP,830);
});
test('hit chart group and primary redirect compile into contiguous d20 coverage',()=>{
 const d=fresh();const {design}=load(d),ids=design.scs.systems.filter(s=>s.section==='forward'&&s.kind==='weapon').slice(0,2).map(s=>s.id);assert.equal(ids.length,2);
 d.combat=assignHit(d.combat,'forward',1,3,{ids});
 d.combat=assignHit(d.combat,'forward',4,5,{primary:true});
 const {state,base}=load(d),out=compileCombatDraft(state,base.id);
 assert.deepEqual(out.hitCharts.forward[0],[1,3,'draft_hit_1']);assert.deepEqual(out.hitLocationOverrides.forward.draft_hit_1,ids);
 assert.deepEqual(out.hitCharts.forward[1],[4,5,'primary']);
 for(const chart of Object.values(out.hitCharts)){let n=1;for(const [lo,hi] of chart){assert.equal(lo,n);n=hi+1}assert.equal(n,21)}
 assert.equal(out.approved,false);assert.equal(quoteDraft(d).totalCP,null);
 assert.ok(out.weaponArcs.every(a=>!a.arc||a.arc.verified===false));
 assert.deepEqual(parseDraft(JSON.stringify(d)),d);
});
test('invalid ranges, nonexistent targets, cross-section edits and recursive primary rejected',()=>{
 const d=fresh(),{design,base}=load(d);
 assert.throws(()=>assignHit({},'forward',0,4,{primary:true}),/range/);
 for(const [section,assignment] of [['forward',{ids:['missing']}],['forward',{ids:['sensors']}],['primary',{primary:true}],['forward',{ids:[]}],['forward',{ids:['forward_structure','forward_structure']}]])
  assert.throws(()=>validateCombatOverrides(design,base,assignHit({},section,1,1,assignment)));
 assert.throws(()=>validateCombatOverrides(design,base,{arcs:[{id:'missing',start:0,width:60}]}),/arc mount/);
 assert.throws(()=>validateCombatOverrides(design,base,{charts:{forward:[]}}),/coverage/);
});
test('added mounts need arcs and hit coverage; removed mounts purge overrides',()=>{
 const d=fresh(),t=weaponTemplates().find(t=>t.weaponId==='twin-array');d.operations.push({type:'add-mount',templateId:t.id,section:'forward'});
 let state=load(d).state;const id='draft_mount_0';
 assert.ok(state.issues.some(i=>i.code==='missing-arc'&&i.id===id));assert.ok(state.issues.some(i=>i.code==='unreachable-system'&&i.id===id));
 d.combat=setDraftArc(d.combat,id,300,120);d.combat=assignHit(d.combat,'forward',1,1,{ids:[id]});
 state=load(d).state;assert.ok(!state.issues.some(i=>i.id===id));
 const next=reconcileDraftLayout({...d,operations:[...d.operations,{type:'remove-system',id}]});
 assert.equal(next.combat.arcs.length,0);assert.equal(next.combat.charts.forward[0],null);assert.equal(load(next).state.arcs.some(a=>a.id===id),false);
});
test('replacement invalidates inherited hit candidates; legacy drafts still open',()=>{
 const d=fresh(),{base}=load(d),m=base.weaponMounts[0],t=weaponTemplates().find(t=>t.weaponId==='twin-array');
 d.operations.push({type:'replace-mount',id:m.id,templateId:t.id,section:m.section});
 const {state}=load(d);assert.ok(state.issues.some(i=>i.code==='unresolved-hit'&&i.section===m.section));assert.ok(state.issues.some(i=>i.code==='missing-arc'&&i.id===m.id));
 const legacy=fresh();delete legacy.combat;assert.equal(quoteDraft(parseDraft(JSON.stringify(legacy))).totalCP,830);
});
