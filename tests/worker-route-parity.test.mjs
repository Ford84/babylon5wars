import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {HYPERSPACE_VISUAL_DEFAULTS} from '../shared/hyperspace-visual-settings.mjs';
import worker from '../worker/index.mjs';
const base='https://battle.test';
async function exercise(implementation){
 // Both implementations are modern Workers; baseline comes from the exact PR base tree.
 const isCandidate=implementation===worker;
 const sqlite=new DatabaseSync(':memory:'),trace=[],results=[],images=new Map(),aliases=new Map();
 const label=(value,name)=>{if(typeof value==='string')aliases.set(value,name);};
 function normalize(value){
  if(typeof value==='string'){
   if(aliases.has(value))return aliases.get(value);
   for(const [k,v] of aliases)if(value.includes(k))value=value.split(k).join(v);
   return value.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,'<uuid>').replace(/\b\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?Z?/g,'<timestamp>');
  }
  if(Array.isArray(value))return value.map(normalize);
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[normalize(k),normalize(v)]));
  return value;
 }
 try{
  for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
  const prepare=sql=>{
   trace.push(['prepare',sql]);const stmt=sqlite.prepare(sql);let args=[];
   const run=()=>{trace.push(['run',sql]);const result=stmt.run(...args);return {meta:{changes:Number(result.changes)}};};
   return {bind(...a){args=a;return this;},async first(){trace.push(['first',sql]);return stmt.get(...args)||null;},async all(){trace.push(['all',sql]);return {results:stmt.all(...args)};},async run(){return run();},runSync:run};
  };
  const env={DB:{prepare,async batch(stmts){trace.push(['batch',stmts.length]);sqlite.exec('BEGIN');try{const rows=stmts.map(s=>s.runSync());sqlite.exec('COMMIT');return rows;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},ASSETS:{fetch(req){trace.push(['asset',new URL(req.url).pathname]);return new Response('static');}},SHIP_IMAGES:{async put(key,body,{httpMetadata}){trace.push(['image-put']);images.set(key,{body,httpMetadata});},async get(key){trace.push(['image-get']);return images.get(key);}}};
  async function call(name,path,{method='GET',token,body,headers={},raw,status=200,capture}={}){
   const start=trace.length;
   const response=await implementation.fetch(new Request(base+path,{method,headers:{...(token?{authorization:'Bearer '+token}:{}),...(body!==undefined?{'content-type':'application/json'}:{}),...headers},...(raw!==undefined?{body:raw}:body!==undefined?{body:JSON.stringify(body)}:{})}),env);
   const contentType=response.headers.get('content-type')||'',data=contentType.includes('application/json')?await response.json():Array.from(new Uint8Array(await response.arrayBuffer()));
   assert.equal(response.status,status,name+': '+JSON.stringify(data).slice(0,500));capture?.(data);
  results.push({name,status:response.status,headers:['content-type','cache-control','x-content-type-options'].map(k=>[k,response.headers.get(k)]),body:normalize(data),sql:trace.slice(start)});
   return data;
  }
  const post=(name,path,token,body,status=200)=>call(name,path,{method:'POST',token,body,status});
  await call('static','/index.html');
  await call('health','/api/health');
  await call('diagnostics','/api/diagnostics');
  await call('public phases','/api/phases');
  await call('unknown ship','/api/ships/catalog/nonexistent',{status:404});
  await call('anonymous game list','/api/games',{status:401});
  await call('origin before register','/api/register',{method:'POST',headers:{origin:'https://elsewhere.test'},body:{name:'Unwanted',password:'long-password-123'},status:403});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM users').get().n,0);
  await post('invalid registration','/api/register',null,{name:'X',password:'short'},400);
  const password='test-password-12345';
  const accounts={};
  for(const name of ['Host Player','Guest Player','Third Player']){
   const registration=await call('register '+name,'/api/register',{method:'POST',body:{name,password},status:201,capture:d=>label(d.id,name+'-id')});
   const stored=sqlite.prepare('SELECT password_hash FROM users WHERE id=?').get(registration.id).password_hash;
   assert.match(stored,/^pbkdf2:100000:[0-9a-f]{32}:[0-9a-f]{64}$/);
   const logged=await call('login '+name,'/api/login',{method:'POST',body:{name:name.toUpperCase(),password},capture:d=>label(d.token,name+'-token')});
   assert.equal(logged.user.id,registration.id);
   accounts[name]={id:registration.id,token:logged.token};
  }
  const h=accounts['Host Player'],g=accounts['Guest Player'],x=accounts['Third Player'];
  await post('duplicate name','/api/register',null,{name:'HOST PLAYER',password},409);
  await call('me','/api/me',{token:h.token});
  await call('wrong token','/api/me',{token:'fake',status:401});
  for(let i=0;i<5;i++)await post('bad password '+i,'/api/login',null,{name:'Third Player',password:'bad'},401);
  await post('locked login','/api/login',null,{name:'Third Player',password},429);
  await call('empty lobby','/api/games',{token:h.token});
  await post('invalid mode','/api/games',h.token,{mode:'invented'},400);
  const created=await call('create rectangular battle','/api/games',{method:'POST',token:h.token,body:{title:'Parity',mapPreset:'standard-rect'},status:201,capture:d=>label(d.id,'battle-id')});
  const game='/api/games/'+created.id;
  const details=await call('host staging',game,{token:h.token,capture:d=>{assert.equal(d.game.terrain_type,'clear-space');assert.deepEqual(d.game.terrain_hazards,[]);assert.equal(d.game.battle_year,null);}});assert.equal(details.game.map_preset,'standard-rect');assert.equal(created.opponentBehaviour,'passive');assert.equal(created.battleYear,null);assert.equal(details.game.opponent_behaviour,'passive');assert.equal(sqlite.prepare('SELECT battle_year FROM games WHERE id=?').get(created.id).battle_year,null);
  await call('nonmember snapshot',game,{token:x.token,status:403});
  await call('nonmember known revision',game+'?knownRevision='+details.game.revision,{token:x.token,status:403});
  await call('nonhost delete',game,{method:'DELETE',token:x.token,status:403});
  await call('member list','/api/games',{token:h.token});
  const invitation=await call('host invite',game+'/invite',{method:'POST',token:h.token,body:{},capture:d=>label(d.token,'invitation-token')});
  await post('invalid invite','/api/invitations/redeem',g.token,{token:42},400);
  await post('redeem','/api/invitations/redeem',g.token,{token:invitation.token});
  await post('redeem replay','/api/invitations/redeem',x.token,{token:invitation.token},404);
  await post('guest cannot invite',game+'/invite',g.token,{},403);
  const joined=await call('setup known revision still returns membership',game+'?knownRevision='+details.game.revision,{token:g.token});
  assert.equal(joined.members.length,2);assert.equal(joined.unchanged,undefined);
  await post('guest settings rejected',game+'/setup',g.token,{expectedRevision:joined.game.revision,mapPreset:'standard',modelId:'attack-cruiser-rc2'},403);
  await post('stale settings rejected',game+'/setup',h.token,{expectedRevision:joined.game.revision-1,mapPreset:'standard',modelId:'attack-cruiser-rc2'},409);
  await call('host settings',game+'/setup',{method:'POST',token:h.token,body:{expectedRevision:joined.game.revision,mapPreset:'standard',modelId:'attack-cruiser-rc2',terrainType:'nebula',terrainHazards:[{id:'parity-asteroid',type:'asteroid',hexes:[{q:1,r:1}]}]},capture:d=>{assert.equal(d.terrainType,'nebula');assert.deepEqual(d.terrainHazards,[{id:'parity-asteroid',type:'asteroid',hexes:[{q:1,r:1}]}]);}});
  const next=await call('changed setup snapshot',game,{token:h.token,capture:d=>{assert.equal(d.game.terrain_type,'nebula');assert.deepEqual(d.game.terrain_hazards,[{id:'parity-asteroid',type:'asteroid',hexes:[{q:1,r:1}]}]);}});
  const fleet=await call('trial fleet',game+'/trial-vorchan',{method:'POST',token:h.token,body:{expectedRevision:next.game.revision,shipCatalogId:'centauri-vorchan-v3-2e-sf'},status:201,capture:d=>d.shipIds.forEach((id,i)=>label(id,'ship-'+i))});
  const ship=fleet.shipIds[0],png=Uint8Array.of(137,80,78,71,13,10,26,10);
  await call('guest cannot overwrite host image',game+'/ship-image?shipId='+ship,{method:'PUT',token:g.token,raw:png,headers:{'content-type':'image/png','content-length':String(png.length)},status:403});
  await call('host image upload',game+'/ship-image?shipId='+ship,{method:'PUT',token:h.token,raw:png,headers:{'content-type':'image/png','content-length':String(png.length)}});
  const image=await call('guest image read',game+'/ship-image?shipId='+ship,{token:g.token});assert.deepEqual(image,Array.from(png));
  await call('nonmember image read',game+'/ship-image?shipId='+ship,{token:x.token,status:403});
  await call('host setup export',game+'/export',{token:h.token});
  await call('guest setup export',game+'/export',{token:g.token,status:403});
  await call('events',game+'/events',{token:g.token});
  await call('bad event cursor',game+'/events?before=',{token:g.token,status:400});
  const ready=await call('ready staging',game,{token:h.token});
  await post('start battle',game+'/start',h.token,{expectedRevision:ready.game.revision});
  const active=await call('active host snapshot',game,{token:h.token});
  assert.equal(active.automated,true);
  await call('active guest snapshot',game,{token:g.token});
  await call('active unchanged member',game+'?knownRevision='+active.game.revision,{token:g.token});
  await call('active unchanged nonmember',game+'?knownRevision='+active.game.revision,{token:x.token,status:403});
  await post('retired command',game+'/manual-combat-resolution',h.token,{},410);
  await post('stale power',game+'/battle-command',h.token,{expectedRevision:active.game.revision-1,command:{type:'power'}},409);
  await post('host power',game+'/battle-command',h.token,{expectedRevision:active.game.revision,command:{type:'power'}});
  await call('active guest after power',game,{token:g.token});
  await call('guest cannot delete',game,{method:'DELETE',token:g.token,status:403});
  await call('host delete',game,{method:'DELETE',token:h.token});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM games WHERE id=?').get(created.id).n,0);
  await call('deleted game no membership',game,{token:g.token,status:403});
  const solo=await call('solo create','/api/games',{method:'POST',token:h.token,body:{mode:'solo-test'},status:201,capture:d=>label(d.id,'solo-id')});
  const soloPath='/api/games/'+solo.id;
  await post('solo invite refused',soloPath+'/invite',h.token,{},409);
  const soloView=await call('solo snapshot',soloPath,{token:h.token});assert.equal(soloView.members.filter(m=>m.role==='passive').length,1);
  await call('solo delete',soloPath,{method:'DELETE',token:h.token});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM users WHERE id=?').get('passive:'+solo.id).n,0);
  // Both modern Workers must preserve AI creation and validation.
  {
   const basic=await post('basic AI create','/api/games',h.token,{mode:'solo-test',opponentBehaviour:'basic'},201);
   assert.equal(basic.opponentBehaviour,'basic');
   assert.equal(sqlite.prepare('SELECT opponent_behaviour FROM games WHERE id=?').get(basic.id).opponent_behaviour,'basic');
   const view=await call('basic AI snapshot','/api/games/'+basic.id,{token:h.token});
   assert.equal(view.game.opponent_behaviour,'basic');assert.equal(view.members.find(m=>m.role==='passive').display_name,'Basic Combat AI');assert.deepEqual(view.ships,[]);
   await post('reject multiplayer AI','/api/games',h.token,{mode:'multiplayer',opponentBehaviour:'basic'},400);
   await call('basic AI delete','/api/games/'+basic.id,{method:'DELETE',token:h.token});
  }
  // Candidate-only API: exercise real authentication, migration, authorisation,
  // persistence and revision guards without excluding any pre-existing route.
  if(isCandidate){
   const n=results.length,path='/api/hyperspace-visuals',editor=path+'/editor';
   const initial=await call('public hyperspace defaults',path);
   assert.deepEqual(initial,{settings:HYPERSPACE_VISUAL_DEFAULTS,revision:0});
   env.HYPERSPACE_EDITOR_USER_IDS=h.id;
   const body={settings:{...initial.settings,intensity:1.1},expectedRevision:0};
   await call('anonymous editor read',editor,{status:401});
   await call('anonymous publish',editor,{method:'PUT',body,status:401});
   assert.equal((await call('ordinary editor read',editor,{token:g.token})).canEdit,false);
   await call('ordinary publish denied',editor,{method:'PUT',token:g.token,body,status:403});
   assert.equal((await call('publisher editor read',editor,{token:h.token})).canEdit,true);
   await call('cross origin publish denied',editor,{method:'PUT',token:h.token,body,headers:{origin:'https://elsewhere.test'},status:403});
   await call('out of range publish denied',editor,{method:'PUT',token:h.token,body:{...body,settings:{...body.settings,speed:99}},status:400});
   assert.equal(sqlite.prepare('SELECT revision FROM hyperspace_visual_settings WHERE id=1').get().revision,0);
   const published=await call('publish hyperspace visuals',editor,{method:'PUT',token:h.token,body});
   assert.equal(published.revision,1);
   await call('stale publish denied',editor,{method:'PUT',token:h.token,body,status:409});
   const row=sqlite.prepare('SELECT settings_json,revision FROM hyperspace_visual_settings WHERE id=1').get();
   assert.equal(row.revision,1);assert.deepEqual(JSON.parse(row.settings_json),body.settings);
   assert.deepEqual(await call('public published visuals',path),{settings:body.settings,revision:1});
   console.log('PASS '+(results.length-n)+' candidate-only hyperspace API checks');
   results.splice(n); // The baseline predates this endpoint; all its checks above remain exact.
  }
  await post('logout','/api/logout',h.token,{});
  await call('logged out session','/api/me',{token:h.token,status:401});
  sqlite.prepare("UPDATE sessions SET expires_at=datetime('now','-1 day') WHERE user_id=?").run(g.id);
  await call('expired session','/api/me',{token:g.token,status:401});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM games').get().n,0);
  return results;
 }finally{sqlite.close();}
}
test('modular Worker route contract: account, session, lobby, membership, staging, image, battle and deletion',async()=>{
 const actual=await exercise(worker);assert.ok(actual.length>=50);
 console.log('PASS '+actual.length+' real authenticated and unauthenticated route checks');
 if(process.env.B5W_PARITY_BASE_WORKER){
  const {default:baseline}=await import(pathToFileURL(process.env.B5W_PARITY_BASE_WORKER).href);
  const expected=await exercise(baseline);
  assert.equal(actual.length,expected.length);
  // The jump-point release intentionally extends only full active battle snapshots.
  // Verify the new fields in this no-reinforcements/no-forced-jump scenario,
  // then compare every other field (including status, headers and SQL) exactly.
  const extendedSnapshots=new Set(['active host snapshot','active guest snapshot','active guest after power']);
  for(let i=0;i<actual.length;i++){
   const candidate=actual[i],prior=expected[i];
   if(extendedSnapshots.has(candidate.name)){
    assert.equal(candidate.body.forcedJumpPending,null,candidate.name+' forced jump state');
    assert.deepEqual(candidate.body.jumpReinforcements,[],candidate.name+' reinforcement state');
    const body={...candidate.body};
    for(const key of ['forcedJumpPending','jumpReinforcements'])if(!Object.hasOwn(prior.body,key))delete body[key];
    assert.deepEqual({...candidate,body},prior,'Route parity: '+candidate.name);
   }else assert.deepEqual(candidate,prior,'Route parity: '+candidate.name);
  }
  console.log('PASS '+actual.length+' base/candidate route comparisons including HTTP status, headers, response and ordered SQL statements');
 }
});
