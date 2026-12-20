import {check,id,integer,record,copy,validateCampaign,member,campaignView,canonical,encodedState} from '../shared/campaign-state.mjs';
import {sha} from './auth.mjs';
const fingerprintOf=async canonicalCommand=>'sha256:'+await sha(canonicalCommand);
import {snapshotSelect as SELECT,pagedManifest,decodeCampaignStorage,encodeCampaignStorage,writeCampaignSnapshot,SnapshotIntegrityError} from './campaign-snapshot-storage.mjs';
const INSERT="INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)";
class CampaignError extends Error {constructor(code){super(code);this.name="CampaignError";this.code=code}}

function authorised(s,actorId){if(!member(s,actorId))throw new CampaignError("not-found");return s}

async function readCampaign(db,campaignId,actorId){
 // An older manifest can race cleanup of its superseded pages. Retry only
 // when the revision actually changed, never silently accept corrupt pages.
 let row=await db.prepare(SELECT).bind(campaignId).first();
 for(let attempt=0;attempt<4;attempt++){
  if(!row)throw new CampaignError("not-found");
  const parsed=JSON.parse(row.state_json);
  if(pagedManifest(parsed)&&(!Array.isArray(parsed.participants)||!member(parsed,actorId)))throw new CampaignError("not-found");
  try{const s=await decodeCampaignStorage(db,row,campaignId,parsed);
   if(s.id!==campaignId||s.revision!==row.revision)throw new CampaignError("corrupt-state");
   return authorised(s,actorId);
  }catch(e){if(!(e instanceof SnapshotIntegrityError))throw e;
   const latest=await db.prepare(SELECT).bind(campaignId).first();
   if(!latest||latest.revision===row.revision)throw new CampaignError("corrupt-state");
   row=latest;
  }
 }
 throw new CampaignError("stale-revision");
}

async function insertCampaign(db,s,actorId){validateCampaign(s);if(s.ownerId!==actorId)throw new CampaignError("forbidden");if(s.revision!==0||s.receipts.length||s.status!=="setup")throw new CampaignError("invalid-initial-state");
 // Internal server API only; never accept arbitrary snapshot JSON from HTTP.
 for(const p of s.participants){const user=await db.prepare("SELECT id FROM users WHERE id=?").bind(p.id).first();if(!user)throw new CampaignError("unknown-participant")}
 await db.prepare(INSERT).bind(s.id,s.revision,encodedState(s)).run();return campaignView(s,actorId)
}

async function loadCampaign(db,campaignId,actorId){return campaignView(await readCampaign(db,campaignId,actorId),actorId)}

function replay(s,actorId,commandId,canonicalCommand,fingerprint){const prior=s.receipts.find(r=>r.actorId===actorId&&r.commandId===commandId);if(!prior)return null;if(prior.fingerprint!==(prior.fingerprint.startsWith('sha256:')?fingerprint:canonicalCommand))throw new CampaignError("command-id-reused");return {duplicate:true,appliedRevision:prior.revision,view:campaignView(s,actorId)}}

async function applyCampaignCommand(db,{campaignId,actorId,expectedRevision,commandId,command},reduce){
 check(id(commandId)&&integer(expectedRevision)&&record(command)&&typeof command.type==="string"&&typeof reduce==="function","Invalid campaign command");
 const canonicalCommand=canonical(command);check(canonicalCommand.length<=8192,"Campaign command too large");
 const fingerprint=await fingerprintOf(canonicalCommand);
 const current=await readCampaign(db,campaignId,actorId);
 const duplicate=replay(current,actorId,commandId,canonicalCommand,fingerprint);if(duplicate)return duplicate;
 // Legacy receipts admitted by the old character cap remain replayable.
 check(new TextEncoder().encode(canonicalCommand).length<=8192,"Campaign command too large");
 if(current.revision!==expectedRevision)throw new CampaignError("stale-revision");
 if(current.status==="completed")throw new CampaignError("campaign-completed");
 const next=copy(current);
 // Only trusted synchronous server reducers may mutate authoritative state.
 const returned=reduce(next,copy(command),actorId);
 if(returned!==undefined)throw new CampaignError("invalid-reducer-return");
 if(next.id!==current.id||next.schemaVersion!==current.schemaVersion||next.revision!==current.revision||next.ownerId!==current.ownerId||canonical(next.participants)!==canonical(current.participants)||next.seed!==current.seed||canonical(next.receipts)!==canonical(current.receipts))throw new CampaignError("immutable-state");
  // Preserve every idempotency key and revision while compacting legacy receipt payloads.
 next.receipts=await Promise.all(next.receipts.map(async r=>r.fingerprint.startsWith('sha256:')?r:{...r,fingerprint:await fingerprintOf(r.fingerprint)}));
 next.revision=current.revision+1;next.receipts.push({actorId,commandId,fingerprint,revision:next.revision});
 const result=await writeCampaignSnapshot(db,next,current.revision,await encodeCampaignStorage(next));
 if(result.meta?.changes!==1){const latest=await readCampaign(db,campaignId,actorId);const prior=replay(latest,actorId,commandId,canonicalCommand,fingerprint);if(prior)return prior;throw new CampaignError("stale-revision")}
 return {duplicate:false,appliedRevision:next.revision,view:campaignView(next,actorId)};
}
export {CampaignError,insertCampaign,loadCampaign,applyCampaignCommand,readCampaign};
