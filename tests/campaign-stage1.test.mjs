import test from 'node:test';
import {createCampaign,campaignView,campaignRoll,campaignEnabled,copy} from '../shared/campaign-state.mjs';
import {insertCampaign,loadCampaign,applyCampaignCommand} from '../worker/campaign-persistence.mjs';
const SELECT="SELECT revision,state_json FROM tactical_campaigns WHERE id=?", INSERT="INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)", UPDATE="UPDATE tactical_campaigns SET revision=?,state_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=?";
function fixture(){return createCampaign({id:"campaign-1",name:"Test campaign",ownerId:"p1",playerIds:["p2"],year:2259,seed:12345})}

function fakeDb(){
 const rows=new Map(),users=new Set(["p1","p2"]);
 return {prepare(sql){return {bind(...a){return {async first(){if(sql===SELECT)return rows.has(a[0])?copy(rows.get(a[0])):null;if(sql==="SELECT id FROM users WHERE id=?")return users.has(a[0])?{id:a[0]}:null;throw Error(sql)},async run(){if(sql===INSERT){if(rows.has(a[0]))throw Error("duplicate");rows.set(a[0],{revision:a[1],state_json:a[2]});return {meta:{changes:1}}}if(sql===UPDATE){const row=rows.get(a[2]);if(!row||row.revision!==a[3])return {meta:{changes:0}};rows.set(a[2],{revision:a[0],state_json:a[1]});return {meta:{changes:1}}}throw Error(sql)}}}}}};
}

function assert(ok,msg){if(!ok)throw Error(msg||"assertion failed")}

async function rejects(fn,code){try{await fn()}catch(e){if(code)assert(e.code===code,"Expected "+code+" got "+e.code);return}throw Error("Expected rejection")}

async function stageTests(){
 const s=fixture();assert(s.revision===0&&s.participants.length===2);
 await rejects(()=>createCampaign({id:"x",name:"x",ownerId:"p1",playerIds:["p1"],year:2259,seed:1}));
 s.orders.push({id:"secret",ownerId:"p2",mission:"ambush"});s.resources[1].ep=88;s.journal.push({type:"private",audience:["p2"],message:"secret"});
 const v=campaignView(s,"p1");assert(v.orders.length===0&&v.resources.length===1&&v.journal.length===0&&!("seed" in v)&&!("receipts" in v));
 const a=fixture(),b=fixture();for(let i=0;i<30;i++)assert(campaignRoll(a,10)===campaignRoll(b,10));assert(a.rolls.length===30);
 const resumed=copy(a);assert(campaignRoll(a,20)===campaignRoll(resumed,20));
 assert(!campaignEnabled()&&!campaignEnabled({TACTICAL_CAMPAIGN_ENABLED:"false"})&&campaignEnabled({TACTICAL_CAMPAIGN_ENABLED:"true"}));
 const db=fakeDb();await insertCampaign(db,fixture(),"p1");assert((await loadCampaign(db,"campaign-1","p2")).revision===0);
 await rejects(()=>loadCampaign(db,"campaign-1","outsider"),"not-found");
 const args={campaignId:"campaign-1",actorId:"p1",expectedRevision:0,commandId:"c1",command:{type:"fixture",ep:5}};
 const reducer=(state,cmd,actor)=>{state.resources.find(r=>r.id===actor).ep+=cmd.ep;campaignRoll(state,6)};
 const result=await applyCampaignCommand(db,args,reducer);assert(result.view.resources[0].ep===5&&result.appliedRevision===1);
 const duplicate=await applyCampaignCommand(db,args,reducer);assert(duplicate.duplicate&&duplicate.view.resources[0].ep===5);
 await rejects(()=>applyCampaignCommand(db,{...args,command:{type:"fixture",ep:9}},reducer),"command-id-reused");
 await rejects(()=>applyCampaignCommand(db,{...args,commandId:"c2"},reducer),"stale-revision");
 await rejects(()=>applyCampaignCommand(db,{...args,actorId:"outsider",expectedRevision:1},reducer),"not-found");
 await rejects(()=>applyCampaignCommand(db,{...args,commandId:"c3",expectedRevision:1},state=>{state.ownerId="p2"}),"immutable-state");
 await rejects(()=>applyCampaignCommand(db,{...args,commandId:"c4",expectedRevision:1},state=>{state.resources[0].ep=-1}));
 const race=await Promise.allSettled([applyCampaignCommand(db,{...args,commandId:"race-a",expectedRevision:1},reducer),applyCampaignCommand(db,{...args,commandId:"race-b",expectedRevision:1},reducer)]);
 assert(race.filter(r=>r.status==="fulfilled").length===1&&race.filter(r=>r.status==="rejected"&&r.reason.code==="stale-revision").length===1);
 assert((await loadCampaign(db,"campaign-1","p1")).resources[0].ep===10);
 return "Stage 1 fixture assertions passed (state, secrecy, deterministic RNG, reload, replay, stale revision, validation, CAS race)";
}
test('Stage 1 campaign state and persistence contract',stageTests);
