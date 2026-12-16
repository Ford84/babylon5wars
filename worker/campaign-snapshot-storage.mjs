// Lossless, revision-bound pages. Keep the inline representation for old saves
// and small new saves. SQL listing/encounter guards use only the small manifest.
import {check,integer,record,validateCampaign,canonical} from '../shared/campaign-state.mjs';
import {sha} from './auth.mjs';
export const INLINE_BYTES=450000,PAGE_BYTES=400000,MAX_SNAPSHOT_BYTES=12000000;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
export const snapshotSelect='SELECT revision,state_json FROM tactical_campaigns WHERE id=?';
const pagesSelect='SELECT page_no,payload FROM campaign_snapshot_pages WHERE campaign_id=? AND revision=? ORDER BY page_no';
const pageInsert='INSERT INTO campaign_snapshot_pages(campaign_id,revision,page_no,payload,handoff_game_id,handoff_revision) VALUES(?,?,?,?,?,?)';
const update='UPDATE tactical_campaigns SET revision=?,state_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=?';
const handoffGuard=" AND EXISTS (SELECT 1 FROM games g JOIN battle_states b ON b.game_id=g.id WHERE g.id=? AND g.status='finished' AND g.revision=? AND b.revision=g.revision)";
export class SnapshotIntegrityError extends Error{constructor(){super('Invalid campaign snapshot pages');this.name='SnapshotIntegrityError';}}
const integrity=ok=>{if(!ok)throw new SnapshotIntegrityError();};
export const pagedManifest=x=>record(x)&&Object.hasOwn(x,'_storage');
function header(s){
 return {id:s.id,revision:s.revision,schemaVersion:s.schemaVersion,name:s.name,status:s.status,participants:s.participants,
 ...(s.setup?{setup:{creationFingerprint:s.setup.creationFingerprint}}:{}),
 ...(s.movement?{movement:{encounters:s.movement.encounters.map(e=>({id:e.id,status:e.status}))}}:{})};
}
export async function encodeCampaignStorage(s){
 validateCampaign(s);const text=JSON.stringify(s),bytes=encoder.encode(text);
 check(bytes.length<=MAX_SNAPSHOT_BYTES,'Campaign storage safety limit reached');
 if(bytes.length<=INLINE_BYTES)return {stateJson:text,pages:[]};
 const pages=[];for(let start=0;start<bytes.length;){
  let end=Math.min(start+PAGE_BYTES,bytes.length);
  if(end<bytes.length)while((bytes[end]&0xc0)===0x80)end--;
  pages.push(decoder.decode(bytes.subarray(start,end)));start=end;
 }
 const manifest={...header(s),_storage:{version:1,pageCount:pages.length,byteCount:bytes.length,digest:await sha(text)}};
 return {stateJson:JSON.stringify(manifest),pages};
}
export async function decodeCampaignStorage(db,row,campaignId,parsed=JSON.parse(row.state_json)){
 if(!pagedManifest(parsed))return validateCampaign(parsed);
 const m=parsed._storage;
 integrity(record(m)&&m.version===1&&integer(m.pageCount,2)&&m.pageCount<=Math.ceil(MAX_SNAPSHOT_BYTES/(PAGE_BYTES-3))&&integer(m.byteCount,INLINE_BYTES+1)&&m.byteCount<=MAX_SNAPSHOT_BYTES&&typeof m.digest==='string'&&/^[a-f0-9]{64}$/.test(m.digest)&&parsed.id===campaignId&&parsed.revision===row.revision);
 const {results}=await db.prepare(pagesSelect).bind(campaignId,row.revision).all();
 integrity(Array.isArray(results)&&results.length===m.pageCount&&results.every((p,i)=>p.page_no===i&&typeof p.payload==='string'&&p.payload.length>0&&encoder.encode(p.payload).length<=PAGE_BYTES));
 const text=results.map(p=>p.payload).join('');
 integrity(encoder.encode(text).length===m.byteCount&&await sha(text)===m.digest);
 const s=validateCampaign(JSON.parse(text)),{_storage,...metadata}=parsed;
 integrity(canonical(metadata)===canonical(header(s)));
 return s;
}
// Page insertion triggers check the old revision and (for aftermath) the
// finished tactical revision. The parent update and all pages share a batch.
export function campaignSnapshotStatements(db,s,expectedRevision,encoded,handoff=null){
 check(s.revision===expectedRevision+1,'Invalid snapshot revision');
 const guardArgs=handoff?[handoff.gameId,handoff.battleRevision]:[];
 return [...encoded.pages.map((payload,i)=>db.prepare(pageInsert).bind(s.id,s.revision,i,payload,...(handoff?guardArgs:[null,null]))),
  db.prepare(update+(handoff?handoffGuard:'')).bind(s.revision,encoded.stateJson,s.id,expectedRevision,...guardArgs)];
}
export async function writeCampaignSnapshot(db,s,expectedRevision,encoded,handoff=null){
 const statements=campaignSnapshotStatements(db,s,expectedRevision,encoded,handoff);
 if(!encoded.pages.length)return statements[0].run();
 try{const result=await db.batch(statements);return result.at(-1);}
 catch(e){if(String(e).includes('campaign snapshot revision conflict'))return {meta:{changes:0}};throw e;}
}
