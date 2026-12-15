import test from 'node:test';
import assert from 'node:assert/strict';
import {settleCampaignCraft} from '../shared/campaign-craft-aftermath.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
const ship=(id,owner_id,withdrawn=false)=>({id,owner_id,withdrawn});
const flight=(id,owner_id,carrierId,status,count)=>({...newSentriFlight(count),id,owner_id,carrierId,status});
test('field holder recovers damaged dropout only into available space; overflow remains a separate recovery record',()=>{
 const carrier=ship('a','p1'),aboard=flight('aboard','p1','a','aboard',1),incoming=flight('deployed','p1','lost-carrier','deployed',3);
 Object.assign(incoming.fighters[0],{damage:2,droppedOut:true,pilot:'injured'});
 incoming.fighters[2].destroyed=true;
 const b={turn:5,fighterFlights:[aboard,incoming],shuttles:[]};
 const r=settleCampaignCraft(b,[carrier],'p1',(b,ship)=>b.fighterFlights.filter(f=>f.carrierId===ship.id).reduce((n,f)=>n+f.fighters.length,0)<2?{}:null);
 assert.equal(r.find(x=>x.craftId==='deployed'&&x.slot===1).disposition,'recovered');
 assert.equal(r.find(x=>x.craftId==='deployed'&&x.slot===2).disposition,'recovered-awaiting-transport');
 assert.equal(r.find(x=>x.craftId==='deployed'&&x.slot===3).disposition,'destroyed');
 const f=b.fighterFlights.find(f=>f.id==='deployed-aftermath-1');
 assert.equal(f.carrierId,'a');assert.equal(f.fighters[0].damage,2);assert.equal(f.fighters[0].pilot,'injured');assert.equal(f.fighters[0].repairing,true);
 assert.equal(b.fighterFlights.reduce((n,f)=>n+f.fighters.length,0),2);
});
test('defeated escape carrier rescues pilot when no compatible slot is available; captives are not restored',()=>{
 const escaping=ship('b','p2',true),deployed=flight('d','p2','b','deployed',1),captured=flight('c','p2','b','captured',1);
 const b={turn:5,fighterFlights:[deployed,captured],shuttles:[{id:'s',owner_id:'p2',carrierId:'b',status:'aboard',damage:1}]};
 const r=settleCampaignCraft(b,[escaping],'p1',()=>null);
 assert.equal(r.find(x=>x.craftId==='d').disposition,'pilot-rescued');assert.equal(r.find(x=>x.craftId==='c').disposition,'captured');
 assert.equal(b.fighterFlights.length,0);assert.equal(b.shuttles.length,1);assert.equal(b.shuttles[0].damage,1);
});
test('unrecovered craft cannot be recreated after the destruction of their carrier',()=>{
 const f=flight('d','p2','lost','deployed',1);
 const b={turn:5,fighterFlights:[f],shuttles:[{id:'s',owner_id:'p2',carrierId:'lost',status:'destroyed'}]};
 const r=settleCampaignCraft(b,[ship('a','p1')],'p1',()=>({}));
 assert.equal(r.find(x=>x.craftId==='d').disposition,'unrecovered');assert.equal(r.find(x=>x.craftId==='s').disposition,'destroyed');
 assert.equal(b.fighterFlights.length,0);assert.equal(b.shuttles.length,0);
});
