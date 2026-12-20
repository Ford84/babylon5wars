import {json,fail,readBody} from './http.mjs';
import {sha} from './auth.mjs';
import {id,record,canonical,campaignEnabled} from '../shared/campaign-state.mjs';
import {testCampaignDefinition,testEconomicCampaignDefinition,testLogisticsCampaignDefinition,testProgressionCampaignDefinition,newSetup,reduceSetup} from '../shared/campaign-setup.mjs';
import {reduceProgression} from '../shared/campaign-progression.mjs';
import {reduceLogistics} from '../shared/campaign-logistics.mjs';
import {reduceEconomy} from '../shared/campaign-economy.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {CampaignError,insertCampaign,loadCampaign,applyCampaignCommand} from './campaign-persistence.mjs';

const exact=(o,keys)=>record(o)&&Object.keys(o).every(k=>keys.includes(k));
function seed(){return crypto.getRandomValues(new Uint32Array(1))[0]||1;}
export async function campaignRoute({req,env,db,path,user},rules){
 if(path!=='/api/campaigns'&&!path.startsWith('/api/campaigns/'))return null;
 if(!campaignEnabled(env))return fail('Tactical Campaign disabled',404);
 if(!user?.id)return fail('Sign in required',401);
 try{
  if(path==='/api/campaigns/opponent'&&req.method==='POST'){
   const b=await readBody(req);if(!exact(b,['name'])||typeof b.name!=='string'||!b.name.trim()||b.name.length>100)return fail('Enter the exact player name');
   const p=await db.prepare('SELECT id,display_name FROM users WHERE display_name=? COLLATE NOCASE AND id<>?').bind(b.name.trim(),user.id).first();
   return p?json({id:p.id,name:p.display_name}):fail('Player not found',404);
  }
  if(path==='/api/campaigns/catalog'&&req.method==='GET')return json(rules.catalog(new URL(req.url).searchParams.get('specialistReady')==='1',new URL(req.url).searchParams.get('missions')==='1'));
  if(path==='/api/campaigns/template'&&req.method==='GET'){
   const q=new URL(req.url).searchParams;
   return json(q.get('progression')==='1'?testProgressionCampaignDefinition():q.get('basic')==='1'?testCampaignDefinition():q.get('logistics')==='1'?testLogisticsCampaignDefinition():q.get('economy')==='1'?testEconomicCampaignDefinition():testProgressionCampaignDefinition());
  }
  if(path==='/api/campaigns'&&req.method==='GET'){
   const result=await db.prepare("SELECT c.id,c.revision,json_extract(c.state_json,'$.name') AS name,json_extract(c.state_json,'$.status') AS status FROM tactical_campaigns c WHERE EXISTS (SELECT 1 FROM json_each(c.state_json,'$.participants') p WHERE json_extract(p.value,'$.id')=?) ORDER BY c.created_at DESC,c.id LIMIT 100").bind(user.id).all();return json(result.results);
  }
  if(path==='/api/campaigns'&&req.method==='POST'){
   const b=await readBody(req);if(!exact(b,['commandId','opponentId','scenario'])||!id(b.commandId)||!id(b.opponentId))return fail('Invalid campaign creation request');
   const scenario=b.scenario??testProgressionCampaignDefinition();const fingerprint=await sha(canonical({opponentId:b.opponentId,scenario}));const campaignId='campaign-'+await sha(user.id+':'+b.commandId);
   const existing=async()=>{const row=await db.prepare("SELECT json_extract(state_json,'$.setup.creationFingerprint') AS fingerprint FROM tactical_campaigns WHERE id=?").bind(campaignId).first();if(!row)return null;if(row.fingerprint!==fingerprint){const legacy=b.scenario===undefined?await sha(canonical({opponentId:b.opponentId,scenario:testCampaignDefinition()})):null;if(row.fingerprint!==legacy)return fail('Creation command ID already used',409);}return json(await loadCampaign(db,campaignId,user.id));};
   const prior=await existing();if(prior)return prior;
   const s=newSetup({campaignId,ownerId:user.id,opponentId:b.opponentId,seed:seed(),scenario,creationFingerprint:fingerprint});
   try{return json(await insertCampaign(db,s,user.id),201);}catch(e){const replay=await existing();if(replay)return replay;throw e;}
  }
  const match=path.match(/^\/api\/campaigns\/([A-Za-z0-9_-]+)(\/(?:setup|movement|battle|aftermath|economy|logistics|progression))?$/);if(!match||!id(match[1]))return fail('Campaign route not found',404);const campaignId=match[1];
  if(!match[2]&&req.method==='GET')return json(await loadCampaign(db,campaignId,user.id));
  if(match[2]==='/aftermath'&&req.method==='POST'){
   const b=await readBody(req);if(!exact(b,['encounterId','expectedRevision'])||!id(b.encounterId))return fail('Invalid aftermath request');
   const {applyCampaignAftermath}=await import('./campaign-battle-persistence.mjs');
   try{return json(await applyCampaignAftermath(db,{campaignId,actorId:user.id,encounterId:b.encounterId,expectedRevision:b.expectedRevision},rules));}catch(e){if(e instanceof RangeError)return fail('Aftermath blocked: battle unfinished or unsupported condition',409);throw e;}
  }
  if(match[2]==='/aftermath')return fail('Campaign route not found',404);
  if(match[2]==='/battle'){
   const {launchCampaignBattle,campaignBattleStatus}=await import('./campaign-battle-persistence.mjs');
   if(req.method==='GET'){const encounterId=new URL(req.url).searchParams.get('encounterId');if(!id(encounterId))return fail('Invalid encounter ID');return json(await campaignBattleStatus(db,campaignId,user.id,encounterId));}
   if(req.method==='POST'){const b=await readBody(req);if(!exact(b,['encounterId','expectedRevision'])||!id(b.encounterId))return fail('Invalid battle launch request');const {campaignBattleEngine}=await import('./campaign-battle-engine.mjs');try{return json(await launchCampaignBattle(db,{campaignId,actorId:user.id,encounterId:b.encounterId,expectedRevision:b.expectedRevision},campaignBattleEngine));}catch(e){if(e instanceof RangeError)return fail('Encounter launch blocked: unsupported or invalid campaign battle capability',409);throw e;}}
   return fail('Campaign route not found',404);
  }
  if(match[2]&&req.method==='POST'){
   const b=await readBody(req);if(!exact(b,['commandId','expectedRevision','command'])||!record(b.command))return fail('Invalid setup command');
   const commandRules=match[2]==='/logistics'&&b.command.type==='prepare-carrier'?{...rules,prepareCarrier:(await import('./campaign-battle-engine.mjs')).prepareCampaignCarrier}:rules;
   const applied=await applyCampaignCommand(db,{campaignId,actorId:user.id,expectedRevision:b.expectedRevision,commandId:b.commandId,command:b.command},(s,c,a)=>match[2]==='/movement'?reduceMovement(s,c,a,rules):match[2]==='/economy'?reduceEconomy(s,c,a,rules):match[2]==='/logistics'?reduceLogistics(s,c,a,commandRules):match[2]==='/progression'?reduceProgression(s,c,a,rules):reduceSetup(s,c,a,rules));
   if(match[2]==='/movement'&&b.command.type==='encounter-decision'&&b.command.choice==='fight'){
    // A committed decision remains durable even if the tactical engine
    // cannot launch yet. Explicit /battle retry is idempotent.
    try{
     const {launchCampaignBattle}=await import('./campaign-battle-persistence.mjs');
     const {campaignBattleEngine}=await import('./campaign-battle-engine.mjs');
     const launched=await launchCampaignBattle(db,{campaignId,actorId:user.id,encounterId:b.command.encounterId,expectedRevision:applied.view.revision},campaignBattleEngine);
     return json({...applied,view:launched.view,battleId:launched.gameId});
    }catch(e){return json({...applied,battleLaunchPending:true,battleLaunchReason:e instanceof CampaignError&&e.code==='stale-revision'?'Campaign changed; retry battle launch':'Battle launch requires further validation or an unsupported campaign capability'});}
   }
   return json(applied);
  }
  return fail('Campaign route not found',404);
 }catch(e){if(e instanceof CampaignError)return fail(e.code,e.code==='not-found'?404:e.code==='forbidden'?403:e.code==='unknown-participant'?400:409);if(e instanceof RangeError||e instanceof SyntaxError||e.message==='Request too large')return fail(e.message,400);throw e;}
}
