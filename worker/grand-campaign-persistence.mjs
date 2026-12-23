import {approveGrandService,bindGrandCatalogueIdentity} from '../shared/grand-campaign-service.mjs';
import {captureGrandStructures,prepareGrandStructuralMapping} from '../shared/grand-campaign-structures.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {applyCampaignCommand} from './campaign-persistence.mjs';
import {adjudicateGrandCustody} from '../shared/grand-campaign-custody.mjs';
import {scheduleGrandBattlefieldCleanup,advanceGrandBattlefieldCleanup} from '../shared/grand-campaign-battlefield-cleanup.mjs';
import {initialiseGrandOperations,validateGrandOperations,reconcileGrandVariantJob,buyGrandRepairPoints,startGrandOperation,cancelGrandOperation,advanceGrandOperations} from '../shared/grand-campaign-operations.mjs';
import {validateGrandCampaign,grandCampaignView,grandCampaignId,acceptGrandInvitation,applyTerritoryDecision} from '../shared/grand-campaign-state.mjs';

export class GrandStoreError extends Error {}
async function row(db,id,actor) {
  const r = await db.prepare('SELECT c.* FROM grand_campaigns c JOIN grand_campaign_members m ON m.campaign_id=c.id WHERE c.id=? AND m.user_id=?').bind(id,actor).first();
  if (!r) throw new GrandStoreError('not-found');
  const state = validateGrandCampaign(JSON.parse(r.state_json));
  if (state.id !== id || state.revision !== r.revision || !state.members.some(m => m.id === actor)) throw new GrandStoreError('corrupt-state');
  return {r,state};
}
export async function insertGrandCampaign(db,state,creationHash) {
  validateGrandCampaign(state);
  if (state.revision !== 0) throw new GrandStoreError('invalid-initial-state');
  for (const member of state.members) {
    if (!await db.prepare('SELECT id FROM users WHERE id=?').bind(member.id).first()) throw new GrandStoreError('unknown-member');
  }
  const existing = await db.prepare('SELECT creation_hash FROM grand_campaigns WHERE id=?').bind(state.id).first();
  if (existing) {
    if (existing.creation_hash !== creationHash) throw new GrandStoreError('command-id-reused');
    return loadGrandCampaign(db,state.id,state.ownerId);
  }
  try {
    await db.batch([
      db.prepare('INSERT INTO grand_campaigns(id,revision,state_json,creation_hash) VALUES(?,?,?,?)').bind(state.id,0,JSON.stringify(state),creationHash),
      ...state.members.map(m => db.prepare('INSERT INTO grand_campaign_members(campaign_id,user_id) VALUES(?,?)').bind(state.id,m.id))
    ]);
  } catch (e) {
    const raced = await db.prepare('SELECT creation_hash FROM grand_campaigns WHERE id=?').bind(state.id).first();
    if (!raced || raced.creation_hash !== creationHash) throw e;
  }
  return loadGrandCampaign(db,state.id,state.ownerId);
}
export async function loadGrandCampaign(db,id,actor) {
  return grandCampaignView((await row(db,id,actor)).state,actor);
}
export async function listGrandCampaigns(db,actor) {
  const rows = await db.prepare('SELECT c.state_json FROM grand_campaigns c JOIN grand_campaign_members m ON m.campaign_id=c.id WHERE m.user_id=? ORDER BY c.created_at DESC,c.id LIMIT 100').bind(actor).all();
  return rows.results.map(r => grandCampaignView(JSON.parse(r.state_json),actor)).filter(Boolean).map(v => ({id:v.id,name:v.name,revision:v.revision,invitation:!!v.invitation}));
}
export async function acceptGrandCampaign(db,id,actor,expectedRevision) {
  const {state} = await row(db,id,actor);
  const next = acceptGrandInvitation(state,actor);
  if (next === state) return grandCampaignView(state,actor);
  if (state.revision !== expectedRevision) throw new GrandStoreError('stale-revision');
  const result = await db.prepare('UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?').bind(next.revision,JSON.stringify(next),id,expectedRevision).run();
  if (result.meta.changes !== 1) throw new GrandStoreError('stale-revision');
  return grandCampaignView(next,actor);
}

// Internal only. A future adjudicator must authorise the ruling before calling.
export async function recordGrandTerritoryDecision(db,id,expectedRevision,decision) {
  const r = await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
  if (!r) throw new GrandStoreError('not-found');
  const state = validateGrandCampaign(JSON.parse(r.state_json));
  if (state.id !== id || state.revision !== r.revision) throw new GrandStoreError('corrupt-state');
  const next = applyTerritoryDecision(state,decision);
  if (next === state) return next.revision;
  if (state.revision !== expectedRevision) throw new GrandStoreError('stale-revision');
  const result = await db.prepare('UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?').bind(next.revision,JSON.stringify(next),id,expectedRevision).run();
  if (result.meta.changes !== 1) throw new GrandStoreError('stale-revision');
  return next.revision;
}

import {initialiseGrandEconomy,resolveGrandUpkeep,chargeGrandResource,ratifyGrandTrade} from '../shared/grand-campaign-economy.mjs';

// Server-only boundary for the strategic scheduler and future authorised orders.
// No HTTP endpoint accepts these operations directly.
export async function applyGrandEconomyOperation(db,id,expectedRevision,operation) {
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 if((state.operations||state.battlefieldCleanup)&&operation?.type==='upkeep')throw new GrandStoreError('coordinated-turn-required');
 let next;
 switch(operation?.type){
  case 'initialise':
   if(state.economy)throw new GrandStoreError('economy-already-initialised');
   next=initialiseGrandEconomy(state,operation.definition);next.revision++;break;
  case 'upkeep': next=resolveGrandUpkeep(state,operation.turn);break;
  case 'charge': next=chargeGrandResource(state,operation.expense);break;
  case 'ratify-trade': next=ratifyGrandTrade(state,operation.agreement);break;
  default: throw new GrandStoreError('invalid-operation');
 }
 if(next===state)return state.revision;
 validateGrandCampaign(next);
 if(state.revision!==expectedRevision||next.revision!==expectedRevision+1)throw new GrandStoreError('stale-revision');
 const result=await db.prepare('UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?')
  .bind(next.revision,JSON.stringify(next),id,expectedRevision).run();
 if(result.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return next.revision;
}

import {initialiseGrandColonies,advanceGrandColonies,applyGrandColonyRuling,chooseGrandGrowth} from '../shared/grand-campaign-colonies.mjs';
import {initialiseGrandResearch,advanceGrandResearch,grandResearchCommand} from '../shared/grand-campaign-research.mjs';
import {initialiseGrandVisibility,applyGrandVisibilityRuling,knownGrandSystems} from '../shared/grand-campaign-visibility.mjs';
import {initialiseGrandDiplomacy,advanceGrandDiplomacy,grandDiplomacyCommand,resolveGrandFirstContact,settleGrandContact,scheduleGrandAmbassadorTravel,deliverGrandCargo} from '../shared/grand-campaign-diplomacy.mjs';
import {initialiseGrandGeography,advanceGrandGeography,changeGrandGateAccess,orderGrandGateWorks,quoteGrandBeaconRoute,linkGrandBeacons,recordGrandGateTransit} from '../shared/grand-campaign-geography.mjs';
import {initialiseGrandIndustry,placeGrandFactoryOrder,changeGrandFactoryStatus,advanceGrandIndustry} from '../shared/grand-campaign-industry.mjs';

// Trusted scheduler boundary. Economic income and industry are committed together.
function resolveGrandStrategicBoundary(state,turn){
 let next=resolveGrandUpkeep(state,turn);
 next=advanceGrandIndustry(next,turn);
 if(next.operations)next=advanceGrandOperations(next,turn);
 if(next.battlefieldCleanup)next=advanceGrandBattlefieldCleanup(next,turn);
 if(next.geography)next=advanceGrandGeography(next,turn);
 if(next.diplomacy)next=advanceGrandDiplomacy(next,turn);
 if(next.research)next=advanceGrandResearch(next,turn);
 if(next.colonies)next=advanceGrandColonies(next,turn);
 return next;
}
export async function advanceGrandCampaignTurn(db,id,expectedRevision,turn) {
 const state=await trustedGrandState(db,id);
 if(state.clock)throw new GrandStoreError('clock-coordination-required');
 let next=resolveGrandStrategicBoundary(state,turn);
 if(next===state)return state.revision;
 next.revision=state.revision+1;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}
// Recheck the settled tactical evidence for jobs completed by this boundary.
function grandOperationGuards(id,before,after){
 const completed=(after.operations?.jobs??[]).filter(j=>j.status==='completed'&&
  before.operations?.jobs.some(x=>x.id===j.id&&x.status==='working'));
 let sql='',args=[];
 for(const j of completed){
  const life=after.assetLifecycle.jobs.find(x=>x.id===j.id);
  const review=after[life.kind+'Records'].cases.find(x=>x.id===life.caseId);
  const link=after.tacticalRecords.links.find(x=>x.id===review.linkId);
  sql+=` AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled' AND t.final_revision=?
    AND c.revision=t.final_revision AND json_extract(c.state_json,'$.status')='completed')`;
  args.push(id,link.id,review.sourceRevision);
  for(const b of link.result.battles){
   sql+=` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
    WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`;
   args.push(b.gameId,b.revision);
  }
 }
 return {sql,args};
}
// Recheck battlefield evidence on both scheduling and completion.
function grandCleanupGuards(id,before,after){
 const changed=(after.battlefieldCleanup?.jobs??[]).filter(j=>{
  const old=before.battlefieldCleanup?.jobs.find(x=>x.id===j.id);
  return !old||old.status!==j.status;
 });
 let sql='',args=[];
 for(const j of changed){
  sql+=` AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled' AND t.final_revision=?
    AND c.revision=t.final_revision AND json_extract(c.state_json,'$.status')='completed')
   AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
    WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`;
  args.push(id,j.linkId,j.sourceRevision,j.gameId,j.battleRevision);
 }
 return {sql,args};
}
function grandCustodyGuards(id,before,after){
 const transfers=(after.custody?.transfers??[]).filter(t=>!before.custody?.transfers.some(x=>x.id===t.id));
 let sql='',args=[];
 for(const t of transfers){
  const l=after.tacticalRecords.links.find(x=>x.id===t.linkId);
  sql+=` AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled' AND t.final_revision=?
    AND c.revision=t.final_revision AND json_extract(c.state_json,'$.status')='completed')`;
  args.push(id,l.id,t.sourceRevision);
  for(const b of l.result.battles){
   sql+=` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
    WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`;
   args.push(b.gameId,b.revision);
  }
 }
 return {sql,args};
}
function grandServiceGuards(id,before,after){
 const newBindings=(after.serviceRecords?.bindings??[]).filter(b=>!before.serviceRecords?.bindings?.some(x=>x.unitId===b.unitId&&x.sourceJobId===b.sourceJobId));
 const changed=(after.serviceRecords?.reviews??[]).filter(r=>(r.status==='approved'&&
  before.serviceRecords?.reviews.find(x=>x.id===r.id)?.status!=='approved')||
  newBindings.some(b=>r.sourceKind==='job'&&r.sourceId===b.sourceJobId&&r.unitId===b.unitId));
 let sql='',args=[];
 for(const r of changed){
  const l=after.tacticalRecords.links.find(x=>x.id===r.linkId);
  sql+=` AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled' AND t.final_revision=?
    AND c.revision=t.final_revision AND json_extract(c.state_json,'$.status')='completed')`;
  args.push(id,l.id,r.sourceRevision);
  for(const b of l.result.battles){
   sql+=` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
    WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`;
   args.push(b.gameId,b.revision);
  }
 }
 return {sql,args};
}
async function saveGrandIndustry(db,id,state,next,expectedRevision) {
 validateGrandCampaign(next);
 if(state.revision!==expectedRevision||next.revision!==expectedRevision+1)throw new GrandStoreError('stale-revision');
 const operations=grandOperationGuards(id,state,next),cleanup=grandCleanupGuards(id,state,next),custody=grandCustodyGuards(id,state,next),service=grandServiceGuards(id,state,next);
 const guard={sql:operations.sql+cleanup.sql+custody.sql+service.sql,args:[...operations.args,...cleanup.args,...custody.args,...service.args]};
 const result=await db.prepare('UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?'+guard.sql)
  .bind(next.revision,JSON.stringify(next),id,expectedRevision,...guard.args).run();
 if(result.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return next.revision;
}
// Actor identity is resolved from the persisted membership, never from the request.
export async function submitGrandIndustryCommand(db,id,actor,expectedRevision,command) {
 const {state}=await row(db,id,actor);
 const member=state.members.find(m=>m.id===actor);
 if(member.status!=='accepted'||!state.industry)throw new GrandStoreError('not-found');
 const next=command.type==='build'
  ?placeGrandFactoryOrder(state,member.empireId,command.order)
  :command.type==='status'?changeGrandFactoryStatus(state,member.empireId,command.change):null;
 if(!next)throw new GrandStoreError('invalid-operation');
 if(next!==state)await saveGrandIndustry(db,id,state,next,expectedRevision);
 return grandCampaignView(next,actor);
}
// Explicit migration for older snapshots. Definitions are supplied by trusted code.
export async function initialiseGrandCampaignIndustry(db,id,expectedRevision,definition) {
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=initialiseGrandIndustry(state,definition);next.revision++;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}

// Gate commands use the authenticated member's empire, never a supplied owner.
export async function submitGrandGeographyCommand(db,id,actor,expectedRevision,command){
 const {state}=await row(db,id,actor);
 const member=state.members.find(m=>m.id===actor);
 if(member.status!=='accepted'||!state.geography)throw new GrandStoreError('not-found');
 const next=command.type==='access'?changeGrandGateAccess(state,member.empireId,command.change):
  command.type==='works'?orderGrandGateWorks(state,member.empireId,command.change):null;
 if(!next)throw new GrandStoreError('invalid-operation');
 if(next!==state)await saveGrandIndustry(db,id,state,next,expectedRevision);
 return grandCampaignView(next,actor);
}
// Quotes contain only the caller's applicable fees and public lane topology.
export async function getGrandRouteQuote(db,id,actor,from,to){
 const {state}=await row(db,id,actor);
 const member=state.members.find(m=>m.id===actor);
 if(member.status!=='accepted'||!state.geography)throw new GrandStoreError('not-found');
 const known=knownGrandSystems(state,member.empireId);
 if(!known.has(from)||!known.has(to))throw new GrandStoreError('not-found');
 return quoteGrandBeaconRoute(state,member.empireId,from,to,known);
}
export async function initialiseGrandCampaignGeography(db,id,expectedRevision,definition){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=initialiseGrandGeography(state,definition);next.revision++;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}

// Internal only. The future movement adjudicator validates locations, timing
// and fleet membership before recording transit. Link rulings require scenario authority.
export async function recordGrandGeographyRuling(db,id,expectedRevision,ruling){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision||!state.geography)throw new GrandStoreError('corrupt-state');
 let next;
 if(ruling?.type==='link')next=linkGrandBeacons(state,ruling.link);
 else if(ruling?.type==='transit')next=recordGrandGateTransit(state,ruling.empireId,ruling.transit);
 else throw new GrandStoreError('invalid-operation');
 if(next===state)return state.revision;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}

export async function submitGrandDiplomacyCommand(db,id,actor,expectedRevision,command){
 const {state}=await row(db,id,actor);
 const member=state.members.find(m=>m.id===actor);
 if(member.status!=='accepted'||!state.diplomacy)throw new GrandStoreError('not-found');
 const next=grandDiplomacyCommand(state,member.empireId,command);
 if(next!==state)await saveGrandIndustry(db,id,state,next,expectedRevision);
 return grandCampaignView(next,actor);
}
// Trusted encounter and travel adjudication only. No HTTP endpoint accepts rulings.
export async function recordGrandDiplomacyRuling(db,id,expectedRevision,ruling){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision||!state.diplomacy)throw new GrandStoreError('corrupt-state');
 let next;
 if(ruling?.type==='contact')next=resolveGrandFirstContact(state,ruling.contact);
 else if(ruling?.type==='contact-resolved')next=settleGrandContact(state,ruling.resolution);
 else if(ruling?.type==='cargo-delivered')next=deliverGrandCargo(state,ruling.delivery);
 else if(ruling?.type==='travel')next=scheduleGrandAmbassadorTravel(state,ruling.empireId,ruling.travel);
 else throw new GrandStoreError('invalid-operation');
 if(next===state)return state.revision;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}
export async function initialiseGrandCampaignDiplomacy(db,id,expectedRevision,definition){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=initialiseGrandDiplomacy(state,definition);next.revision++;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}

// Trusted administrative disclosures only. Never accept audience changes from a player.
export async function recordGrandVisibilityRuling(db,id,expectedRevision,ruling){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=applyGrandVisibilityRuling(state,ruling);
 if(next===state)return state.revision;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}
export async function initialiseGrandCampaignVisibility(db,id,expectedRevision){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=initialiseGrandVisibility(state);next.revision++;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}

export async function submitGrandResearchCommand(db,id,actor,expectedRevision,command){
 const {state}=await row(db,id,actor);
 const member=state.members.find(m=>m.id===actor);
 if(member.status!=='accepted'||!state.research)throw new GrandStoreError('not-found');
 const next=grandResearchCommand(state,member.empireId,command);
 if(next!==state)await saveGrandIndustry(db,id,state,next,expectedRevision);
 return grandCampaignView(next,actor);
}
export async function initialiseGrandCampaignResearch(db,id,expectedRevision,definition){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=initialiseGrandResearch(state,definition);next.revision++;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}

export async function submitGrandColonyChoice(db,id,actor,expectedRevision,command){
 const {state}=await row(db,id,actor);
 const member=state.members.find(m=>m.id===actor);
 if(member.status!=='accepted'||!state.colonies)throw new GrandStoreError('not-found');
 const next=chooseGrandGrowth(state,member.empireId,command);
 if(next!==state)await saveGrandIndustry(db,id,state,next,expectedRevision);
 return grandCampaignView(next,actor);
}
// Founding, control changes and exceptional civic events require adjudication.
export async function recordGrandColonyRuling(db,id,expectedRevision,ruling){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision||!state.colonies)throw new GrandStoreError('corrupt-state');
 const next=applyGrandColonyRuling(state,ruling);
 if(next===state)return state.revision;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}
export async function initialiseGrandCampaignColonies(db,id,expectedRevision,definition){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const state=validateGrandCampaign(JSON.parse(r.state_json));
 if(state.id!==id||state.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=initialiseGrandColonies(state,definition);next.revision++;
 return saveGrandIndustry(db,id,state,next,expectedRevision);
}

// The tactical store validates the full snapshot and enforces participant access.
import {readCampaign,CampaignError} from './campaign-persistence.mjs';
import {initialiseGrandTacticalRecords,registerGrandTacticalUnit,proposeGrandTacticalLink,
 answerGrandTacticalLink,settleGrandTacticalLink} from '../shared/grand-campaign-tactical-records.mjs';

async function tacticalSnapshot(db,id,actor){
 try{return await readCampaign(db,id,actor);}
 catch(e){if(e instanceof CampaignError&&e.code==='not-found')throw new GrandStoreError('not-found');throw e;}
}
async function writeTacticalRecord(db,id,state,next,expected,statement=null){
 validateGrandCampaign(next);
 if(state.revision!==expected||next.revision!==expected+1)throw new GrandStoreError('stale-revision');
 const update=db.prepare('UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?')
  .bind(next.revision,JSON.stringify(next),id,expected);
 if(!statement){const r=await update.run();if(r.meta.changes!==1)throw new GrandStoreError('stale-revision');return;}
 try{const results=await db.batch([statement,update]);
  if(results[1].meta.changes!==1)throw new GrandStoreError('stale-revision');
 }catch(e){
  if(String(e).includes('grand tactical revision conflict')||String(e).includes('UNIQUE constraint failed'))
   throw new GrandStoreError('stale-revision');
  throw e;
 }
}
// Trusted scenario setup only. No player endpoint can register identities.
export async function registerGrandCampaignTacticalUnit(db,id,expected,unit){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const s=validateGrandCampaign(JSON.parse(r.state_json));
 if(s.id!==id||s.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=registerGrandTacticalUnit(s,unit);
 if(next!==s)await writeTacticalRecord(db,id,s,next,expected);
 return next.revision;
}
export async function submitGrandTacticalRecordCommand(db,id,actor,expected,cmd){
 const {state:s}=await row(db,id,actor);
 const m=s.members.find(x=>x.id===actor);
 if(m.status!=='accepted'||!s.tacticalRecords)throw new GrandStoreError('not-found');
 if(cmd.type==='prepare-structure'){
  if(s.revision!==expected||!grandCampaignId(cmd.id)||!grandCampaignId(cmd.campaignId))throw new GrandStoreError('stale-revision');
  const current=await tacticalSnapshot(db,cmd.campaignId,actor);
  const mappings=structuredClone(cmd.unitMap);
  // Validate the complete mapping before committing the tactical snapshot.
  prepareGrandStructuralMapping(s,actor,structuredClone(current),mappings);
  await applyCampaignCommand(db,{campaignId:current.id,actorId:actor,expectedRevision:current.revision,
   commandId:'grand_'+cmd.id,command:{type:'grand-structural-preparation',grandId:id,revision:expected,mappings}},
   draft=>{prepareGrandStructuralMapping(s,actor,draft,mappings);});
  return grandCampaignView(s,actor);
 }

 const link=cmd.type==='answer'?s.tacticalRecords.links.find(l=>l.id===cmd.linkId):null;
 if(cmd.type==='answer'&&!link)throw new GrandStoreError('not-found');
 const campaignId=cmd.type==='propose'?cmd.campaignId:link?.campaignId;
 if(!campaignId||!['propose','answer'].includes(cmd.type))throw new GrandStoreError('invalid-operation');
 const c=await tacticalSnapshot(db,campaignId,actor);
 const next=cmd.type==='propose'?proposeGrandTacticalLink(s,m.empireId,cmd,c):answerGrandTacticalLink(s,m.empireId,cmd,c);
 if(next!==s){
  const activated=next.tacticalRecords.links.find(l=>l.status==='active'&&
   !s.tacticalRecords.links.some(old=>old.id===l.id&&old.status==='active'));
  const stmt=activated?db.prepare('INSERT INTO grand_campaign_tactical_links(grand_campaign_id,link_id,tactical_campaign_id,source_revision,expected_grand_revision,status) VALUES(?,?,?,?,?,?)')
   .bind(id,activated.id,c.id,activated.sourceRevision,expected,'active'):null;
  await writeTacticalRecord(db,id,s,next,expected,stmt);
 }
 return grandCampaignView(next,actor);
}
// Internal settlement only. Battle revisions and the completed snapshot are read
// from storage; requests cannot supply outcomes or adjudicate results.
export async function settleGrandCampaignTacticalRecord(db,id,actor,expected,linkId){
 const {state:s}=await row(db,id,actor);
 if(s.members.find(m=>m.id===actor)?.status!=='accepted')throw new GrandStoreError('not-found');
 const l=s.tacticalRecords?.links.find(x=>x.id===linkId);
 if(!l)throw new GrandStoreError('not-found');
 const c=await tacticalSnapshot(db,l.campaignId,actor);
 const battles=[];
 for(const b of c.battleLinks){
  const r=await db.prepare('SELECT g.revision,g.status,s.revision AS state_revision FROM games g JOIN battle_states s ON s.game_id=g.id WHERE g.id=?').bind(b.gameId).first();
  if(!r||r.status!=='finished'||r.revision!==b.battleRevision||r.state_revision!==r.revision)
   throw new GrandStoreError('stale-revision');
  battles.push({gameId:b.gameId,revision:r.revision});
 }
 const settled=settleGrandTacticalLink(s,linkId,c,battles);
 const next=settled===s?s:captureGrandStructures(settled,linkId,c,hullProfile);
 if(next!==s){
  const stmt=db.prepare("UPDATE grand_campaign_tactical_links SET status='settled',final_revision=?,battles_json=?,expected_grand_revision=? WHERE grand_campaign_id=? AND link_id=? AND status='active'")
   .bind(c.revision,JSON.stringify(battles),expected,id,linkId);
  await writeTacticalRecord(db,id,s,next,expected,stmt);
 }
 return next.revision;
}

// Explicit upgrade for legacy saves. Existing snapshots are never silently rewritten.
export async function initialiseGrandCampaignTacticalRecords(db,id,expected){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const s=validateGrandCampaign(JSON.parse(r.state_json));
 if(s.id!==id||s.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 const next=initialiseGrandTacticalRecords(s);next.revision++;
 await writeTacticalRecord(db,id,s,next,expected);return next.revision;
}

import {initialiseGrandAdministration,recordGrandAdministration} from '../shared/grand-campaign-administration.mjs';
import {initialiseGrandClock,certifyGrandTacticalTurn} from '../shared/grand-campaign-clock.mjs';

async function trustedGrandState(db,id){
 const r=await db.prepare('SELECT revision,state_json FROM grand_campaigns WHERE id=?').bind(id).first();
 if(!r)throw new GrandStoreError('not-found');
 const s=validateGrandCampaign(JSON.parse(r.state_json));
 if(s.id!==id||s.revision!==r.revision)throw new GrandStoreError('corrupt-state');
 return s;
}
// Trusted administration and scheduler entry points. No player route accepts rulings.
export async function initialiseGrandCampaignAdministration(db,id,expected){
 const s=await trustedGrandState(db,id),n=initialiseGrandAdministration(s);n.revision++;
 return saveGrandIndustry(db,id,s,n,expected);
}
export async function recordGrandCampaignAdministration(db,id,expected,ruling){
 if(ruling?.type==='battle-experience')throw new GrandStoreError('verified-battle-required');
 if(ruling?.type==='case-open'&&['restoration','conversion','salvage'].includes(ruling.kind))throw new GrandStoreError('asset-review-required');

 const s=await trustedGrandState(db,id);
 if(ruling?.type==='case-close'&&(s.restorationRecords?.cases.some(c=>c.id===ruling.caseId)||s.conversionRecords?.cases.some(c=>c.id===ruling.caseId)||s.salvageRecords?.cases.some(c=>c.id===ruling.caseId)))
  throw new GrandStoreError('asset-review-required');
 const n=recordGrandAdministration(s,ruling);
 if(n===s)return s.revision;
 return saveGrandIndustry(db,id,s,n,expected);
}
export async function initialiseGrandCampaignClock(db,id,expected){
 const s=await trustedGrandState(db,id),n=initialiseGrandClock(s);n.revision++;
 return saveGrandIndustry(db,id,s,n,expected);
}
export async function certifyGrandCampaignTacticalTurn(db,id,expected,receipt){
 const s=await trustedGrandState(db,id);
 if(s.clock?.sources?.length)throw new GrandStoreError('battle-clock-coordination-required');
 const n=certifyGrandTacticalTurn(s,receipt,resolveGrandStrategicBoundary);
 if(n===s)return s.revision;
 return saveGrandIndustry(db,id,s,n,expected);
}


import {bindGrandBattleClock,applyGrandBattleClock} from '../shared/grand-campaign-battle-clock.mjs';

async function battleClockObservation(db,id,gameId){
 const r=await db.prepare(`SELECT g.id,g.turn,g.status,g.revision,b.revision AS snapshot_revision,
  json_extract(b.state_json,'$.turn') AS snapshot_turn,
  json_extract(b.state_json,'$.status') AS snapshot_status
  FROM games g JOIN battle_states b ON b.game_id=g.id
  JOIN campaign_battle_links l ON l.game_id=g.id
  JOIN grand_campaign_tactical_links t ON t.tactical_campaign_id=l.campaign_id
  WHERE t.grand_campaign_id=? AND g.id=?`).bind(id,gameId).first();
 if(!r||r.revision!==r.snapshot_revision||r.turn!==r.snapshot_turn||r.status!==r.snapshot_status||
  !['active','finished'].includes(r.status))throw new GrandStoreError('battle-clock-source-unavailable');
 return {gameId:r.id,turn:r.turn,revision:r.revision,status:r.status};
}
// Recheck source revisions in the same statement that commits the clock.
async function saveBattleClock(db,id,s,n,observations){
 validateGrandCampaign(n);
 if(n.revision!==s.revision+1)throw new GrandStoreError('stale-revision');
 const guard=observations.map(()=>` AND EXISTS(SELECT 1 FROM games g
  JOIN battle_states b ON b.game_id=g.id JOIN campaign_battle_links l ON l.game_id=g.id
  JOIN grand_campaign_tactical_links t ON t.tactical_campaign_id=l.campaign_id
  WHERE t.grand_campaign_id=? AND g.id=? AND g.revision=? AND b.revision=g.revision
   AND g.turn=? AND g.status=? AND json_extract(b.state_json,'$.turn')=g.turn
   AND json_extract(b.state_json,'$.status')=g.status)`).join('');
 const args=observations.flatMap(o=>[id,o.gameId,o.revision,o.turn,o.status]);
 const operations=grandOperationGuards(id,s,n),cleanup=grandCleanupGuards(id,s,n);
 const r=await db.prepare('UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?'+guard+operations.sql+cleanup.sql)
  .bind(n.revision,JSON.stringify(n),id,s.revision,...args,...operations.args,...cleanup.args).run();
 if(r.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return n.revision;
}
// Trusted scenario binding. A handover requires a finished and fully synced source.
export async function bindGrandCampaignBattleClock(db,id,expected,gameId){
 const s=await trustedGrandState(db,id);
 if(s.revision!==expected)throw new GrandStoreError('stale-revision');
 const o=await battleClockObservation(db,id,gameId);
 const last=s.clock?.sources?.at(-1);
 const previous=last&&last.gameId!==gameId?await battleClockObservation(db,id,last.gameId):null;
 const n=bindGrandBattleClock(s,o,previous);
 if(n===s)return s.revision;
 return saveBattleClock(db,id,s,n,previous?[o,previous]:[o]);
}
// Internal reconciliation. No caller supplies a turn number or a result.
export async function syncGrandCampaignBattleClock(db,id){
 const s=await trustedGrandState(db,id),last=s.clock?.sources?.at(-1);
 if(!last)return s.revision;
 const o=await battleClockObservation(db,id,last.gameId);
 const n=applyGrandBattleClock(s,o,resolveGrandStrategicBoundary);
 if(n===s)return s.revision;
 return saveBattleClock(db,id,s,n,[o]);
}
// Invoked after an authenticated game request. The binding must already exist.
export async function syncGrandBattleClockForGame(db,gameId,actor){
 const rows=await db.prepare(`SELECT g.id FROM grand_campaigns g
  JOIN grand_campaign_members m ON m.campaign_id=g.id
  WHERE m.user_id=? AND json_extract(g.state_json,'$.clock.sources[#-1].gameId')=?`).bind(actor,gameId).all();
 for(const r of rows.results)await syncGrandCampaignBattleClock(db,r.id);
}


import {grandBattleExperiencePlan,applyGrandBattleExperience} from '../shared/grand-campaign-battle-experience.mjs';
import {backfillGrandTacticalCrewRoster} from '../shared/grand-campaign-tactical-records.mjs';
import {sha} from './auth.mjs';

// Trusted, evidence-based migration for older links without an activation roster.
export async function backfillGrandCampaignCrewRoster(db,id,expected,linkId,roster,authorityRef){
 const s=await trustedGrandState(db,id);
 const n=backfillGrandTacticalCrewRoster(s,linkId,roster,authorityRef);
 return saveGrandIndustry(db,id,s,n,expected);
}
// Internal adjudication only. The caller supplies reviewed exceptional facts and
// recorded rolls. Participation and winners come from the validated stored result.
export async function adjudicateGrandCampaignBattleExperience(db,id,actor,expected,linkId,assessments){
 const {state:s}=await row(db,id,actor);
 if(s.members.find(m=>m.id===actor)?.status!=='accepted')throw new GrandStoreError('not-found');
 const l=s.tacticalRecords?.links.find(x=>x.id===linkId);
 if(!l||l.status!=='settled')throw new GrandStoreError('not-found');
 const c=await tacticalSnapshot(db,l.campaignId,actor);
 const plan=grandBattleExperiencePlan(s,linkId,c,assessments);
 const receipts=[];
 for(const p of plan)receipts.push({
  id:'xp-'+await sha(JSON.stringify([id,linkId,p.gameId,p.crewId])),
  authorityRef:'battle-'+await sha(p.gameId)
 });
 for(const b of l.result.battles){
  const evidence=await db.prepare(`SELECT g.revision FROM games g JOIN battle_states b ON b.game_id=g.id
   WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision`).bind(b.gameId,b.revision).first();
  if(!evidence)throw new GrandStoreError('stale-revision');
 }
 const n=applyGrandBattleExperience(s,linkId,plan,receipts);
 if(n===s)return s.revision;
 validateGrandCampaign(n);
 if(s.revision!==expected)throw new GrandStoreError('stale-revision');
 const guards=l.result.battles.map(()=>` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
  WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`).join('');
 const args=l.result.battles.flatMap(b=>[b.gameId,b.revision]);
 const r=await db.prepare(`UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?
  AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled'
    AND t.final_revision=? AND c.revision=t.final_revision
    AND json_extract(c.state_json,'$.status')='completed')`+guards)
  .bind(n.revision,JSON.stringify(n),id,expected,id,linkId,c.revision,...args).run();
 if(r.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return n.revision;
}


import {initialiseGrandRestorationRecords,recordGrandRestorationReview} from '../shared/grand-campaign-restoration-records.mjs';
// Explicit legacy initialisation and trusted review. Neither changes unit condition.
export async function initialiseGrandCampaignRestorationRecords(db,id,expected){
 const s=await trustedGrandState(db,id),n=initialiseGrandRestorationRecords(s);n.revision++;
 return saveGrandIndustry(db,id,s,n,expected);
}
export async function reviewGrandCampaignRestorationRecord(db,id,expected,command){
 const s=await trustedGrandState(db,id),n=recordGrandRestorationReview(s,command);
 const caseRecord=n.restorationRecords.cases.find(x=>x.id===command.caseId);
 const l=n.tacticalRecords.links.find(x=>x.id===caseRecord.linkId);
 // Recheck the settled source and its battle revisions in the write itself.
 const guards=l.result.battles.map(()=>` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
  WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`).join('');
 const args=l.result.battles.flatMap(b=>[b.gameId,b.revision]);
 if(n===s)return s.revision;
 if(s.revision!==expected)throw new GrandStoreError('stale-revision');
 const r=await db.prepare(`UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?
  AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled'
    AND t.final_revision=? AND c.revision=t.final_revision
    AND json_extract(c.state_json,'$.status')='completed')`+guards)
  .bind(n.revision,JSON.stringify(n),id,expected,id,l.id,caseRecord.sourceRevision,...args).run();
 if(r.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return n.revision;
}


import {initialiseGrandConversionRecords,recordGrandConversionReview} from '../shared/grand-campaign-conversion-records.mjs';
// Explicit legacy initialisation and trusted review. Neither changes unit condition.
export async function initialiseGrandCampaignConversionRecords(db,id,expected){
 const s=await trustedGrandState(db,id),n=initialiseGrandConversionRecords(s);n.revision++;
 return saveGrandIndustry(db,id,s,n,expected);
}
export async function reviewGrandCampaignConversionRecord(db,id,expected,command){
 const s=await trustedGrandState(db,id),n=recordGrandConversionReview(s,command);
 const caseRecord=n.conversionRecords.cases.find(x=>x.id===command.caseId);
 const l=n.tacticalRecords.links.find(x=>x.id===caseRecord.linkId);
 // Recheck the settled source and its battle revisions in the write itself.
 const guards=l.result.battles.map(()=>` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
  WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`).join('');
 const args=l.result.battles.flatMap(b=>[b.gameId,b.revision]);
 if(n===s)return s.revision;
 if(s.revision!==expected)throw new GrandStoreError('stale-revision');
 const r=await db.prepare(`UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?
  AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled'
    AND t.final_revision=? AND c.revision=t.final_revision
    AND json_extract(c.state_json,'$.status')='completed')`+guards)
  .bind(n.revision,JSON.stringify(n),id,expected,id,l.id,caseRecord.sourceRevision,...args).run();
 if(r.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return n.revision;
}



import {initialiseGrandSalvageRecords,recordGrandSalvageReview} from '../shared/grand-campaign-salvage-records.mjs';
// Explicit legacy initialisation and trusted review. Neither changes unit condition.
export async function initialiseGrandCampaignSalvageRecords(db,id,expected){
 const s=await trustedGrandState(db,id),n=initialiseGrandSalvageRecords(s);n.revision++;
 return saveGrandIndustry(db,id,s,n,expected);
}
export async function reviewGrandCampaignSalvageRecord(db,id,expected,command){
 const s=await trustedGrandState(db,id),n=recordGrandSalvageReview(s,command);
 const caseRecord=n.salvageRecords.cases.find(x=>x.id===command.caseId);
 const l=n.tacticalRecords.links.find(x=>x.id===caseRecord.linkId);
 // Recheck the settled source and its battle revisions in the write itself.
 const guards=l.result.battles.map(()=>` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
  WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`).join('');
 const args=l.result.battles.flatMap(b=>[b.gameId,b.revision]);
 if(n===s)return s.revision;
 if(s.revision!==expected)throw new GrandStoreError('stale-revision');
 const r=await db.prepare(`UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?
  AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled'
    AND t.final_revision=? AND c.revision=t.final_revision
    AND json_extract(c.state_json,'$.status')='completed')`+guards)
  .bind(n.revision,JSON.stringify(n),id,expected,id,l.id,caseRecord.sourceRevision,...args).run();
 if(r.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return n.revision;
}




import {recordGrandTurnSignal} from '../shared/grand-campaign-turn-board.mjs';
export async function submitGrandTurnSignal(db,id,actor,expected,command){
 const {state:s}=await row(db,id,actor),m=s.members.find(x=>x.id===actor);
 if(m.status!=='accepted')throw new GrandStoreError('not-found');
 const next=recordGrandTurnSignal(s,m.empireId,command);
 if(next!==s)await saveGrandIndustry(db,id,s,next,expected);
 return grandCampaignView(next,actor);
}

import {recordGrandLifecycle} from '../shared/grand-campaign-lifecycle.mjs';
// Trusted strategic scheduler only. Certificates and terms must be reviewed
// outside the player API. Recheck source revisions in the same write.
export async function applyGrandCampaignLifecycle(db,id,expected,command){
 const s=await trustedGrandState(db,id);
 if(command?.terms?.disposition==='recover')throw new GrandStoreError('scheduler-required');
 if(s.operations&&(command?.kind&&['restoration','conversion'].includes(command.kind)||
  s.assetLifecycle?.jobs.some(j=>j.id===command.jobId&&['restoration','conversion'].includes(j.kind))))
  throw new GrandStoreError('scheduler-required');
 if(s.operations?.jobs.some(j=>j.id===command.jobId))throw new GrandStoreError('scheduler-owned-job');
 const n=recordGrandLifecycle(s,command);
 if(n===s)return s.revision;
 return saveGuardedGrandLifecycle(db,id,s,n,expected,command.jobId);
}
async function saveGuardedGrandLifecycle(db,id,s,n,expected,jobId){
 if(s.revision!==expected)throw new GrandStoreError('stale-revision');
 validateGrandCampaign(n);
 const job=n.assetLifecycle.jobs.find(j=>j.id===jobId);
 const review=n[job.kind+'Records'].cases.find(c=>c.id===job.caseId);
 const link=n.tacticalRecords.links.find(l=>l.id===review.linkId);
 const guards=link.result.battles.map(()=>` AND EXISTS(SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id
  WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)`).join('');
 const args=link.result.battles.flatMap(b=>[b.gameId,b.revision]);
 const r=await db.prepare(`UPDATE grand_campaigns SET revision=?,state_json=? WHERE id=? AND revision=?
  AND EXISTS(SELECT 1 FROM grand_campaign_tactical_links t JOIN tactical_campaigns c ON c.id=t.tactical_campaign_id
   WHERE t.grand_campaign_id=? AND t.link_id=? AND t.status='settled'
    AND t.final_revision=? AND c.revision=t.final_revision
    AND json_extract(c.state_json,'$.status')='completed')`+guards)
  .bind(n.revision,JSON.stringify(n),id,expected,id,link.id,review.sourceRevision,...args).run();
 if(r.meta.changes!==1)throw new GrandStoreError('stale-revision');
 return n.revision;
}

// Trusted scheduler boundary. No player endpoint accepts scenario evidence or
// facility definitions directly.
export async function applyGrandCampaignOperation(db,id,expected,command){
 const s=await trustedGrandState(db,id);
 let n;
 switch(command?.type){
  case 'initialise': n=initialiseGrandOperations(s,command.definition);break;
  case 'buy-points': n=buyGrandRepairPoints(s,command);break;
  case 'review-variant': n=reconcileGrandVariantJob(s,command);break;
  case 'start': n=startGrandOperation(s,command);break;
  case 'cancel': n=cancelGrandOperation(s,command);break;
  default: throw new GrandStoreError('invalid-operation');
 }
 if(n===s)return s.revision;
 if(command.type==='start'||command.type==='cancel')
  return saveGuardedGrandLifecycle(db,id,s,n,expected,command.jobId);
 return saveGrandIndustry(db,id,s,n,expected);
}

// Trusted adjudication boundary. No player route accepts cleanup inventories.
export async function applyGrandCampaignBattlefieldCleanup(db,id,expected,command){
 const s=await trustedGrandState(db,id),n=scheduleGrandBattlefieldCleanup(s,command);
 if(n===s)return s.revision;
 return saveGrandIndustry(db,id,s,n,expected);
}

// Trusted adjudication only. Recipient and valuation are never player inputs.
export async function applyGrandCampaignCustody(db,id,expected,command){
 const s=await trustedGrandState(db,id),n=adjudicateGrandCustody(s,command);
 if(n===s)return s.revision;
 return saveGrandIndustry(db,id,s,n,expected);
}

// Trusted service certification. No player route accepts readiness evidence.
export async function applyGrandCampaignService(db,id,expected,command){
 const s=await trustedGrandState(db,id);
 if(!s.serviceRecords)throw new GrandStoreError('service-review-unavailable');
 const n=approveGrandService(s,command);
 if(n===s)return s.revision;
 return saveGrandIndustry(db,id,s,n,expected);
}

// Trusted metadata review; no player route accepts catalogue attestations.
export async function bindGrandCampaignCatalogue(db,id,expected,command){
 const s=await trustedGrandState(db,id),profile=hullProfile(command?.catalogId);
 const n=bindGrandCatalogueIdentity(s,command,profile);
 if(n===s)return s.revision;
 return saveGrandIndustry(db,id,s,n,expected);
}
