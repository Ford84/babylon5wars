import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import worker from '../worker/index.mjs';
import {requiredActors} from '../shared/automated-battle.mjs';
import {defaultCommand} from './fixtures/vorlon-heavy-fighter-guided.mjs';
test('two authenticated owners independently stage, start, command and reload dimensional combat through real Worker routes and migrations',async()=>{
 const sqlite=new DatabaseSync(':memory:');
 try{
  for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
  const prepare=sql=>{const q=sqlite.prepare(sql);let args=[];const run=()=>({meta:{changes:Number(q.run(...args).changes)}});return {bind(...a){args=a;return this},async first(){return q.get(...args)||null},async all(){return {results:q.all(...args)}},async run(){return run()},runSync:run}};
  const env={DB:{prepare,async batch(statements){sqlite.exec('BEGIN');try{const r=statements.map(s=>s.runSync());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},ASSETS:{fetch(){throw Error('Unexpected asset')}}};
  const call=async(path,{method='GET',token,body,status=200}={})=>{const response=await worker.fetch(new Request('https://test.invalid/api'+path,{method,headers:{...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env),data=await response.json();assert.equal(response.status,status,path+' '+JSON.stringify(data).slice(0,600));return data};
  const post=(path,token,body,status=200)=>call(path,{method:'POST',token,body,status});
  const accounts=[];
  for(const name of ['FO9 host','FO9 guest','FO9 outsider']){const password='local-test-password-1234';await post('/register',null,{name,password},201);accounts.push(await post('/login',null,{name,password}));}
  const [a,b,out]=accounts,created=await post('/games',a.token,{title:'FO9 persistence',privateFleets:true},201),path='/games/'+created.id;
  const invitation=await post(path+'/invite',a.token,{});await post('/invitations/redeem',b.token,{token:invitation.token});
  const detail=token=>call(path,{token}),h='vorlon-battle-destroyer-v2-2e-sf';
  for(const [side,owner] of [a,b].entries()){const d=await detail(owner.token),entries=[0,1].map(i=>({ownerId:owner.user.id,catalogId:h,q:side?8+i:5+i,r:10,facing:side?4:1,speed:0,fighterFlights:{}}));await post(path+'/private-fleet',owner.token,{expectedRevision:d.game.revision,entries,dimensionalMode:'simultaneous',reserveIndices:[1]},201);}
  let before=await detail(a.token);assert.equal(before.ships.length,2);
  await post(path+'/start',a.token,{expectedRevision:before.game.revision,dimensionalTrial:true});
  const stored=()=>JSON.parse(sqlite.prepare('SELECT state_json FROM battle_states WHERE game_id=?').get(created.id).state_json);
  const first=stored(),primary=first.topology.primaryLocationId,ar=first.topology.units.find(u=>u.ownerId===a.user.id&&u.locationId!==primary),br=first.topology.units.find(u=>u.ownerId===b.user.id&&u.locationId!==primary);
  for(const [owner,hidden] of [[a,br],[b,ar]]){const d=await detail(owner.token);assert.equal(d.localBoards.length,2);assert.ok(!JSON.stringify(d).includes(hidden.id));assert.ok(!JSON.stringify(await call(path+'/export',{token:owner.token})).includes(hidden.id));assert.deepEqual(await call(path+'/events',{token:owner.token}),[]);await call(path+'/ship-image',{token:owner.token,status:410});await post(path+'/battle-command',owner.token,{expectedRevision:d.game.revision,command:{locationId:hidden.locationId,type:'power'}},400);}
  await call(path,{token:out.token,status:403});
  const mirrors=sqlite.prepare('SELECT * FROM ships WHERE game_id=?').all(created.id);assert.ok(mirrors.every(x=>x.private_state_json==='{}'&&x.public_state_json==='{}'&&x.label==='Private dimensional vessel'));
  // Each request reopens the persisted checkpoint; clients never receive it.
  let steps=0,announced=false,oldRevision=(await detail(a.token)).game.revision;
  while(stored().turn===1&&stored().status==='active'&&steps++<300){
   const s=stored(),board=s.boards.find(x=>requiredActors(x.battle).length);assert.ok(board);
   const actor=requiredActors(board.battle)[0],owner=accounts.find(x=>x.user.id===actor),d=await detail(owner.token);let cmd=defaultCommand(board.battle,actor);
   const ship=board.battle.ships.find(x=>x.owner_id===a.user.id);
   if(!announced&&actor===a.user.id&&board.locationId===primary&&ship&&board.battle.phase==='jump_formation'){cmd={type:'jump',shipId:ship.id,open:true,q:ship.q,r:ship.r,facing:ship.facing,transition:{mode:'proximity',dimension:'hyperspace',locationId:ar.locationId,q:10,r:16,facing:1}};announced=true;}
   await post(path+'/battle-command',owner.token,{expectedRevision:d.game.revision,command:{...cmd,locationId:board.locationId}});
  }
  const end=stored();assert.ok(announced);assert.equal(end.turn,2);assert.equal(end.status,'active');assert.equal(end.boards.find(x=>x.locationId===ar.locationId).battle.ships.filter(x=>x.owner_id===a.user.id).length,2);
  const d=await detail(a.token);assert.equal(d.turn,2);assert.ok(d.localBoards.some(x=>x.locationId===ar.locationId&&x.ships.filter(u=>u.owner_id===a.user.id).length===2));
  await post(path+'/battle-command',a.token,{expectedRevision:oldRevision,command:{type:'power',locationId:ar.locationId}},409);
  assert.equal(stored().turn,2);
 }finally{sqlite.close();}
});
