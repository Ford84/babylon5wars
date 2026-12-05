import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import worker from '../worker/index.mjs';
import {sha} from '../worker/auth.mjs';
import {withBattleHulls} from '../worker/battle-hull-scope.mjs';
import {designerBases,newDraft,materialiseDraft} from '../shared/ship-designer.mjs';
import {buildShipyardSnapshot} from '../shared/shipyard-snapshot.mjs';
import {compileTestHull} from '../shared/shipyard-test-hull.mjs';
import {hullProfile,hullSystems} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
const review={confirmed:true,combatPoints:900,reviewNote:'Reviewed geometry and conventional armour refit for experimental test.'};
function candidate(){
 const errors=[];
 for(const b of designerBases()){
  try{
   const d=newDraft(b.id),{design}=materialiseDraft(d),s=design.scs.systems.find(s=>s.kind==='weapon');
   d.name='Experimental Armour Refit';d.operations.push({type:'edit-system',id:s.id,field:'armour',value:s.armour+1});
   const snapshot=buildShipyardSnapshot(d),h=compileTestHull(snapshot,{...review,designId:'fixture',revision:1});
   return {d,h,s,snapshot};
  }catch(e){errors.push(b.id+': '+e.message)}
 }
 throw Error('No eligible source-topology refit: '+errors.join('; '));
}
async function fixture(t){
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const env={DB:{prepare(sql){const q=sqlite.prepare(sql);let args=[];const run=()=>({meta:{changes:Number(q.run(...args).changes)}});return {bind(...values){args=values;return this},async first(){return q.get(...args)??null},async all(){return {results:q.all(...args)}},async run(){return run()},runSync:run}},async batch(stmts){sqlite.exec('BEGIN');try{const result=stmts.map(s=>s.runSync());sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}}},ASSETS:{fetch:()=>new Response('asset')}};
 for(const user of ['owner','other']){sqlite.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').run(user,user,'fixture');sqlite.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 day'))").run(await sha(user),user);}
 async function call(path,method='GET',body,who='owner'){const res=await worker.fetch(new Request('https://test.local/api'+path,{method,headers:{authorization:'Bearer '+who,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);return {status:res.status,body:await res.json()}}
 return {call,sqlite};
}
test('reviewed source-topology refit compiles, damage tracks and scopes are independent',async()=>{
 const {h,s,snapshot}=candidate();assert.equal(h.scs.systems.find(x=>x.id===s.id).armour,s.armour+1);
 assert.equal(h.experimentalTest.official,false);assert.equal(hullProfile(h.id),null);
 await Promise.all([withBattleHulls([h],async()=>{await Promise.resolve();assert.equal(hullProfile(h.id),h);const c=newCondition(h.id);assert.ok(c.damage.tracks[s.id]);c.damage.tracks[s.id].marked=1;assert.equal(scsDamageMarkers(c.damage,h.id).length,1);}),withBattleHulls([],async()=>{await Promise.resolve();assert.equal(hullProfile(h.id),null);assert.equal(hullSystems(h.id).length,0);})]);
 assert.equal(hullProfile(h.id),null);
 assert.throws(()=>compileTestHull(snapshot,{...review,confirmed:false,designId:'fixture',revision:1}),/review/);
 const changed=structuredClone(snapshot);changed.draft.enhancements=[{rule:'elite_crew'}];assert.throws(()=>compileTestHull(changed,{...review,designId:'fixture',revision:1}),/standard crew/);
});
test('owner approval, pinned solo battle start and power command; later revisions cannot alter battle',async t=>{
 const {call,sqlite}=await fixture(t),{d}=candidate(),save=await call('/shipyard','POST',{draft:d});assert.equal(save.status,201,JSON.stringify(save.body));
 const p='/shipyard/'+save.body.record.id+'/revisions/1';
 assert.equal((await call(p+'/solo-test','POST',{confirmed:true})).status,409);assert.equal((await call(p+'/balance-input')).status,409);
 assert.equal((await call(p+'/approval','POST',review,'other')).status,404);
 const a=await call(p+'/approval','POST',review);assert.equal(a.status,201,JSON.stringify(a.body));
 assert.equal((await call(p+'/approval','POST',review)).status,409);const input=await call(p+'/balance-input');assert.equal(input.status,200);assert.equal(input.body.hull.combatPoints,900);assert.equal((await call(p+'/balance-input','GET',undefined,'other')).status,404);
 assert.equal((await call(p+'/solo-test','POST',{confirmed:true},'other')).status,404);
 const launched=await call(p+'/solo-test','POST',{confirmed:true});assert.equal(launched.status,201,JSON.stringify(launched.body));const g='/games/'+launched.body.gameId;
 let detail=(await call(g)).body;assert.equal(detail.game.shipyard_test,1);assert.equal(detail.ships.length,2);const h=detail.customHulls[0];assert.equal(h.combatPoints,900);assert.equal(h.dataRevision,1);
 assert.equal((await call('/ships/catalog/'+encodeURIComponent(h.id))).status,404);
 assert.equal((await call(g,'GET',undefined,'other')).status,403);
 assert.equal((await call(g+'/fleet-setup','POST',{})).status,409);
 const revised=await call('/shipyard/'+save.body.record.id+'/revisions','POST',{draft:{...d,name:'Second revision'},expectedRevision:1});assert.equal(revised.status,201);
 const started=await call(g+'/start','POST',{expectedRevision:detail.game.revision});assert.equal(started.status,200,JSON.stringify(started.body));
 detail=(await call(g)).body;assert.equal(detail.game.status,'active');assert.deepEqual(detail.customHulls[0],h);const player=detail.ships.find(s=>s.owner_id==='owner');assert.equal(player.public_state.libraryId,h.id);assert.equal(player.public_state.combatPoints,900);
 const power=await call(g+'/battle-command','POST',{expectedRevision:detail.game.revision,command:{type:'power'}});assert.equal(power.status,200,JSON.stringify(power.body));
 const next=(await call(g)).body;assert.deepEqual(next.customHulls[0],h);assert.ok(next.ships.find(s=>s.owner_id==='owner').public_state.damage.tracks);
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM shipyard_battle_hulls').get().n,1);
});
