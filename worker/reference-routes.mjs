import {json,fail,readBody} from './http.mjs';
import {powerBudget,ewAllocation,initiative,initiativeOrder} from '../shared/preturn.mjs';
export async function referenceRoute({req,db,path}){
 if(path==='/api/rules/preturn'&&req.method==='POST'){
  const b=await readBody(req);if(!['power','ew','initiative','initiative-order'].includes(b.operation))return fail('Unknown rules operation');
  try{const result=b.operation==='power'?powerBudget(b.input):b.operation==='ew'?ewAllocation(b.input):b.operation==='initiative'?initiative(b.input):initiativeOrder(b.input.units);
   return json({operation:b.operation,result,authoritative:false,note:'Calculation only; values must be verified against the SCS. No game state modified.'});
  }catch(e){if(e instanceof RangeError||e instanceof TypeError)return fail('Invalid rules input: '+e.message);throw e;}
 }
 if(path==='/api/scs/templates'&&req.method==='GET'){
  const rows=await db.prepare('SELECT id,faction,name,model,sheet_revision,source_publication,source_page FROM scs_templates WHERE faction=? ORDER BY name,model').bind('Centauri Republic').all();return json(rows.results);
 }
 // Retired legacy template creation; retain reads and stored rows for save compatibility.
 if(path==='/api/scs/templates'&&req.method==='POST')return fail('Legacy SCS template imports are retired. Use the versioned ship bundle importer.',410);
 if(path.startsWith('/api/scs/templates/')&&req.method==='GET'){
  const id=path.slice('/api/scs/templates/'.length);
  if(!/^[a-f0-9-]{36}$/i.test(id))return fail('Invalid template ID');
  const record=await db.prepare('SELECT definition_json FROM scs_templates WHERE id=?').bind(id).first();
  if(!record)return fail('SCS not found',404);
  return json({definition:JSON.parse(record.definition_json)});
 }
 return null;
}
