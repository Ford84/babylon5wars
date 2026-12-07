import {json,fail} from '../../../worker/http.mjs';
import {uuid} from '../../../worker/auth.mjs';
import {buildShipyardSnapshot,shipyardModels,SHIPYARD_LIMITS as limits} from './shipyard-snapshot.mjs';
const fields='design_id,revision,name,reference_id,model_id,review_state,created_at';
const summary=r=>({id:r.design_id,revision:r.revision,name:r.name,referenceId:r.reference_id,modelId:r.model_id,reviewState:r.review_state,createdAt:r.created_at,approved:false,selectable:false});
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
async function body(req){
 if(Number(req.headers.get('content-length'))>limits.requestBytes)throw new RangeError('Design request too large');
 const reader=req.body?.getReader();if(!reader)throw new RangeError('Design request required');
 const chunks=[];let count=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>limits.requestBytes){await reader.cancel();throw new RangeError('Design request too large');}chunks.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(count);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 return JSON.parse(new TextDecoder().decode(bytes));
}
const latest=async(db,owner,id)=>db.prepare('SELECT MAX(revision) AS revision FROM shipyard_revisions WHERE owner_id=? AND design_id=?').bind(owner,id).first();
async function proposal(req,{revisionRequired}){
 const b=await body(req);
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!['draft','modelId',...(revisionRequired?['expectedRevision']:[])].includes(k)))throw new RangeError('Invalid save request fields');
 if(revisionRequired&&(!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<1||b.expectedRevision>limits.revisions))throw new RangeError('Expected revision required');
 return {snapshot:buildShipyardSnapshot(b.draft,b.modelId??null),expected:b.expectedRevision};
}
export async function shipyardRoute({req,db,path,user}){
 const root='/api/shipyard';if(path!==root&&!path.startsWith(root+'/'))return null;
 const owner=user.id;
 if(path===root+'/models'&&req.method==='GET'){try{return json(shipyardModels(new URL(req.url).searchParams.get('race')??undefined));}catch(e){return fail(e.message,400);}}
 if(path===root&&req.method==='GET'){
  const rows=await db.prepare('SELECT '+fields+' FROM shipyard_revisions s WHERE owner_id=? AND revision=(SELECT MAX(t.revision) FROM shipyard_revisions t WHERE t.owner_id=s.owner_id AND t.design_id=s.design_id) ORDER BY created_at DESC,design_id LIMIT 50').bind(owner).all();
  return json(rows.results.map(summary));
 }
 if(path===root&&req.method==='POST'){
  let p;try{p=await proposal(req,{revisionRequired:false});}catch(e){return fail(e.message,400);}
  const s=p.snapshot,id=uuid(),r=await db.prepare('INSERT INTO shipyard_revisions(owner_id,design_id,revision,name,reference_id,model_id,review_state,snapshot_json) SELECT ?,?,1,?,?,?,?,? WHERE (SELECT COUNT(DISTINCT design_id) FROM shipyard_revisions WHERE owner_id=?)<?').bind(owner,id,s.draft.name,s.reference.id,s.modelId,s.reviewState,JSON.stringify(s),owner,limits.designs).run();
  if(r.meta.changes!==1)return fail('Personal design limit reached',409);
  const row=await db.prepare('SELECT '+fields+' FROM shipyard_revisions WHERE owner_id=? AND design_id=? AND revision=1').bind(owner,id).first();
  return json({record:summary(row),latestRevision:1,snapshot:s},201);
 }
 const match=path.slice(root.length).match(/^\/([^/]+)(?:\/revisions(?:\/(\d+))?)?$/);
 if(!match||!idPattern.test(match[1]))return fail('Design not found',404);
 const id=match[1],head=(await latest(db,owner,id))?.revision;
 if(head==null)return fail('Design not found',404);
 if(req.method==='GET'&&path.endsWith('/revisions')){
  const rows=await db.prepare('SELECT '+fields+' FROM shipyard_revisions WHERE owner_id=? AND design_id=? ORDER BY revision DESC').bind(owner,id).all();
  return json({latestRevision:head,revisions:rows.results.map(summary)});
 }
 if(req.method==='GET'){
  const revision=match[2]?Number(match[2]):head;
  const row=await db.prepare('SELECT * FROM shipyard_revisions WHERE owner_id=? AND design_id=? AND revision=?').bind(owner,id,revision).first();
  return row?json({record:summary(row),latestRevision:head,snapshot:JSON.parse(row.snapshot_json)}):fail('Revision not found',404);
 }
 if(req.method==='POST'&&path.endsWith('/revisions')){
  let p;try{p=await proposal(req,{revisionRequired:true});}catch(e){return fail(e.message,400);}
  if(p.expected!==head)return fail('Design changed; reopen the latest revision before saving',409);
  if(head>=limits.revisions)return fail('Revision limit reached; save a new design instead',409);
  const s=p.snapshot,n=head+1;
  // Single atomic conditional insert. No read-modify-write race or mutable snapshot.
  const result=await db.prepare('INSERT OR IGNORE INTO shipyard_revisions(owner_id,design_id,revision,name,reference_id,model_id,review_state,snapshot_json) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT MAX(revision) FROM shipyard_revisions WHERE owner_id=? AND design_id=?)=?').bind(owner,id,n,s.draft.name,s.reference.id,s.modelId,s.reviewState,JSON.stringify(s),owner,id,head).run();
  if(result.meta.changes!==1)return fail('Design changed; reopen the latest revision before saving',409);
  const row=await db.prepare('SELECT '+fields+' FROM shipyard_revisions WHERE owner_id=? AND design_id=? AND revision=?').bind(owner,id,n).first();
  return json({record:summary(row),latestRevision:n,snapshot:s},201);
 }
 return fail('Unsupported shipyard operation',405);
}
