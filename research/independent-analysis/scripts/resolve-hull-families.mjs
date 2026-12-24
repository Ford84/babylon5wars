import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv[2]||'research/independent-analysis/datasets';
const rows=JSON.parse(readFileSync(dir+'/hulls-resolved.json','utf8'));
const byId=new Map(rows.map(h=>[h.id,h]));
assert.equal(byId.size,rows.length);
const edges=[],unresolved=[],conflicts=[];
for(const h of rows){
 const parents=[...new Set([h.variantOf,h.historicalRefitOf].filter(v=>typeof v==='string'&&v))];
 for(const p of parents){const e={child:h.id,parent:p,evidence:[...(h.variantOf===p?['variantOf']:[]),...(h.historicalRefitOf===p?['historicalRefitOf']:[])]};(byId.has(p)?edges:unresolved).push(e);}
 if(parents.length>1)conflicts.push({id:h.id,parents});
}
const groups=new Map(rows.map(h=>[h.id,h.id]));
function root(id){while(groups.get(id)!==id)id=groups.get(id);return id;}
for(const e of edges){const a=root(e.child),b=root(e.parent);if(a!==b)groups.set(a,b);}
const families=new Map();
for(const h of rows){const r=root(h.id);if(!families.has(r))families.set(r,[]);families.get(r).push(h.id);}
const candidates=[...families.values()].map(members=>({members:members.sort(),status:members.length>1?'explicit-link-group':'unlinked-not-confirmed-family'})).sort((a,b)=>a.members[0].localeCompare(b.members[0]));
const report={scope:'Explicit registry relationships only; unlinked records are not confirmed independent families. Multiple parents require review.',configurationCount:rows.length,explicitEdges:edges,unresolvedParents:unresolved,multipleParents:conflicts,provisionalGroups:candidates,counts:{groups:candidates.length,multiMember:candidates.filter(g=>g.members.length>1).length,unlinked:candidates.filter(g=>g.members.length===1).length}};
assert.equal(candidates.reduce((n,g)=>n+g.members.length,0),rows.length);
writeFileSync(dir+'/hulls-family-links.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({counts:report.counts,unresolved,conflicts,edges},null,2));
