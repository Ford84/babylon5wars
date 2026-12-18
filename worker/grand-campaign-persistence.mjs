import {validateGrandCampaign,grandCampaignView,acceptGrandInvitation,applyTerritoryDecision} from '../shared/grand-campaign-state.mjs';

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
