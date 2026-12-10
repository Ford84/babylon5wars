import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDimensionalFleetChoice,prepareDimensionalStart,dimensionalPlayerProjection,dimensionalPersistenceStatements,dimensionalGame} from '../worker/dimensional-game.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
const h=hullProfile('vorlon-battle-destroyer-v2-2e-sf'),game={id:'g',revision:5,private_fleets:1,mode:'multiplayer',status:'setup',host_id:'a',map_preset:'standard',map_environment:'normal-space',terrain_type:'clear-space',terrain_hazards:[],deployment_mode:'free'},members=[{user_id:'a',role:'host'},{user_id:'b',role:'player'}];
const rows=[['a1','a',5,1,false],['b1','b',8,4,false],['ar','a',6,1,true],['br','b',7,4,true]].map(([id,owner_id,q,facing,reserve])=>({id,owner_id,label:id,q,r:10,facing,speed:0,public_state_json:'{}',private_state_json:JSON.stringify({trial:{libraryId:h.id,shipDataRevision:h.dataRevision,firstOneEra:'primordial',fighterFlights:{},dimensionalAgreement:'simultaneous',dimensionalReserve:reserve}})}));
const make=()=>prepareDimensionalStart({rows,members,game,body:{expectedRevision:5,dimensionalTrial:true},actorId:'a'});
test('dimensional admission requires independent matching private fleet choices',()=>{
 const s=make();assert.equal(s.boards.length,3);
 assert.throws(()=>prepareDimensionalStart({rows:rows.map((r,i)=>i===1?{...r,private_state_json:r.private_state_json.replace('simultaneous','refuge')}:r),members,game,body:{expectedRevision:5,dimensionalTrial:true},actorId:'a'}),/matching dimensional agreements/);
 assert.throws(()=>validateDimensionalFleetChoice(game,[{catalogId:h.id}],'simultaneous',[0]),/primary map/);
 assert.throws(()=>validateDimensionalFleetChoice({...game,private_fleets:0},[{catalogId:h.id}],'refuge',[]),/private multiplayer/);
});
test('two independent member projections, export and legacy event routes do not expose hostile reserves',async()=>{
 const state=make(),active={...game,status:'active',revision:6},stored={revision:6};
 for(const [userId,hidden] of [['a','br'],['b','ar']]){
  const view=dimensionalPlayerProjection(state,active,members,userId);assert.equal(view.localBoards.length,2);assert.ok(!JSON.stringify(view).includes('"'+hidden+'"'));
  for(const route of [undefined,'export','events','ship-image']){
   const response=await dimensionalGame({req:new Request('https://test.invalid'),game:active,members,user:{id:userId},route,state,stored});
   assert.ok(!JSON.stringify(await response.json()).includes('"'+hidden+'"'));assert.equal(response.status,route==='ship-image'?410:200);
  }
 }
 const db={prepare(sql){return {bind(...values){return {sql,values}}}}};
 const statements=dimensionalPersistenceStatements(db,{gameId:'g',state,revision:6,stored:null});
 assert.equal(statements.length,3);assert.ok(statements[2].sql.includes("private_state_json='{}'"));assert.ok(!statements.some(s=>s.sql.includes('INSERT INTO events')));
});
