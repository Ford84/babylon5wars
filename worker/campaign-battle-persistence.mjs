import {reduceAftermath} from '../shared/campaign-aftermath.mjs';
import {CampaignError,readCampaign} from './campaign-persistence.mjs';
import {check,encodedState,copy,integer,campaignView} from '../shared/campaign-state.mjs';
import {encounterPlan,prepareCampaignBattle,finishedBattleHandoff} from '../shared/campaign-battle.mjs';
import {battlePersistenceStatements} from './battle-persistence.mjs';
import {sha} from './auth.mjs';

const result=(s,actor,link,duplicate)=>({gameId:link.gameId,encounterId:link.encounterId,duplicate,view:campaignView(s,actor)});
export async function launchCampaignBattle(db,{campaignId,actorId,encounterId,expectedRevision},engine){
 check(integer(expectedRevision),'Invalid expected revision');
 const current=await readCampaign(db,campaignId,actorId);
 const plan=encounterPlan(current,encounterId,actorId);
 if(plan.existing)return result(current,actorId,plan.existing,true);
 if(current.revision!==expectedRevision)throw new CampaignError('stale-revision');
 const gameId='campaign-battle-'+await sha(campaignId+':'+encounterId);
 const next=copy(current);
 const prepared=prepareCampaignBattle(next,encounterId,actorId,gameId,engine);
 const {battle,link,players}=prepared;next.revision=current.revision+1;
 const snapshot=encodedState(next);
 // All writes occur in a single atomic D1 batch. A trigger checks the
 // campaign revision and requested encounter, plus uniqueness protects retry.
 const events=[{turn:1,phase:battle.phase,type:'battle_started',scenario:battle.scenario,mapEnvironment:battle.mapEnvironment,mode:'multiplayer'},...battle.journal];
 battle.journal=[];
 const statements=[
  db.prepare("INSERT INTO games(id,title,host_id,status,map_preset,map_shape,model_id,mode,battle_year) VALUES(?,?,?,'setup','standard','axial','attack-cruiser-rc2','multiplayer',?)").bind(gameId,('Campaign encounter — '+current.name).slice(0,100),players[0].user_id,current.definition.year),
  db.prepare('INSERT INTO campaign_battle_links(campaign_id,encounter_id,game_id,expected_revision) VALUES(?,?,?,?)').bind(campaignId,encounterId,gameId,current.revision),
  ...players.map(p=>db.prepare('INSERT INTO memberships(game_id,user_id,role) VALUES(?,?,?)').bind(gameId,p.user_id,p.role)),
  ...battle.ships.map(ship=>db.prepare('INSERT INTO ships(id,game_id,owner_id,label,q,r,facing,speed,public_state_json,private_state_json) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(ship.id,gameId,ship.owner_id,ship.label,ship.q,ship.r,ship.facing,ship.speed,JSON.stringify(ship.public_state),JSON.stringify(ship.private_state))),
  ...battlePersistenceStatements(db,{gameId,state:battle,revision:1,stored:null,events,actorId}),
  db.prepare('UPDATE tactical_campaigns SET revision=?,state_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=?').bind(next.revision,snapshot,campaignId,current.revision)
 ];
 try{await db.batch(statements);}catch(e){
  const latest=await readCampaign(db,campaignId,actorId),retry=latest.battleLinks.find(b=>b.encounterId===encounterId&&b.unitMap.some(m=>m.ownerId===actorId));
  if(retry)return result(latest,actorId,retry,true);
  if(latest.revision!==current.revision)throw new CampaignError('stale-revision');
  throw e;
 }
 return result(next,actorId,link,false);
}
export async function readCampaignBattleHandoff(db,campaignId,actorId,encounterId){
 const s=await readCampaign(db,campaignId,actorId);
 const link=s.battleLinks.find(b=>b.encounterId===encounterId&&b.unitMap.some(m=>m.ownerId===actorId));
 if(!link)throw new CampaignError('not-found');
 const game=await db.prepare('SELECT id,status,revision FROM games WHERE id=?').bind(link.gameId).first();
 const stored=await db.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').bind(link.gameId).first();
 return finishedBattleHandoff(link,stored,game);
}
export async function campaignBattleStatus(db,campaignId,actorId,encounterId){
 const s=await readCampaign(db,campaignId,actorId);
 const link=s.battleLinks.find(b=>b.encounterId===encounterId&&b.unitMap.some(m=>m.ownerId===actorId));
 if(!link)throw new CampaignError('not-found');
 const game=await db.prepare('SELECT id,status,revision FROM games WHERE id=?').bind(link.gameId).first();
 if(!game)throw new CampaignError('not-found');
 // Never send raw tactical snapshots or opponent mappings to a client.
 return {gameId:link.gameId,encounterId,status:game.status,revision:game.revision,awaitingAftermath:game.status==='finished'&&link.status==='active',aftermathApplied:link.status==='resolved'};
}


// Read the immutable finished tactical revision, then CAS the campaign.
// A concurrent retry cannot apply the same casualties or recovery twice.
export async function applyCampaignAftermath(db,{campaignId,actorId,encounterId,expectedRevision},rules){
 check(integer(expectedRevision),'Invalid expected revision');
 const current=await readCampaign(db,campaignId,actorId);
 const link=current.battleLinks.find(b=>b.encounterId===encounterId&&b.unitMap.some(m=>m.ownerId===actorId));
 if(!link)throw new CampaignError('not-found');
 if(link.status==='resolved')return result(current,actorId,link,true);
 if(current.revision!==expectedRevision)throw new CampaignError('stale-revision');
 const handoff=await readCampaignBattleHandoff(db,campaignId,actorId,encounterId);
 const next=copy(current);reduceAftermath(next,handoff,actorId,rules);next.revision=current.revision+1;
 // Both the campaign and finished tactical revision must still match.
 const write=await db.prepare("UPDATE tactical_campaigns SET revision=?,state_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=? AND EXISTS (SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)").bind(next.revision,encodedState(next),campaignId,current.revision,link.gameId,handoff.battleRevision).run();
 if(write.meta?.changes!==1){
  const latest=await readCampaign(db,campaignId,actorId),prior=latest.battleLinks.find(b=>b.encounterId===encounterId&&b.unitMap.some(m=>m.ownerId===actorId));
  if(prior?.status==='resolved')return result(latest,actorId,prior,true);
  throw new CampaignError('stale-revision');
 }
 return result(next,actorId,next.battleLinks.find(b=>b.id===link.id),false);
}
export async function settleFinishedCampaignBattle(db,gameId,actorId,rules){
 const row=await db.prepare('SELECT campaign_id,encounter_id FROM campaign_battle_links WHERE game_id=?').bind(gameId).first();
 if(!row)return null;
 const s=await readCampaign(db,row.campaign_id,actorId);
 return applyCampaignAftermath(db,{campaignId:s.id,actorId,encounterId:row.encounter_id,expectedRevision:s.revision},rules);
}
