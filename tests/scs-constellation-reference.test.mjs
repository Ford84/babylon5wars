import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {listVectors,placeVector} from '../scripts/scs-vectors/index.mjs';
import review from '../docs/historical-scs/constellation/review.json' with {type:'json'};

const read=name=>readFileSync(new URL('../docs/historical-scs/constellation/original-'+name+'.svg',import.meta.url),'utf8');
const live=read('live'),outlined=read('schematic');
const metadata=/ data-(?:scs-vector|layer|paint|source-cell)="[^"]+"/g;
const paths=svg=>svg.match(/<path [^>]*data-scs-vector="[^"]+"[^>]*\/>/g)??[];

test('unannotated 2E/ST v4 geometry, images, labels and glyph positions reproduce the reviewed source',()=>{
 const digest=createHash('sha256').update(live.replace(metadata,'')).digest('hex');
 assert.equal(digest,review.reviewedEditableSha256);
 assert.equal((live.match(/<path /g)??[]).length,1405);
 assert.equal((live.match(/<image /g)??[]).length,2);
 assert.equal((live.match(/<text /g)??[]).length,186);
 assert.equal((live.match(/>40<\/tspan>/g)??[]).length,4);
 assert.doesNotMatch(live,/Confederation|\uFFFD/);
 for(const {family,samples} of review.requiredFonts){
  const runs=[...live.matchAll(/<text ([^>]+)><tspan [^>]+>(.*?)<\/tspan><\/text>/g)]
   .filter(m=>m[1].includes('font-family="'+family+'"')).map(m=>m[2]);
  for(const sample of samples)assert.ok(runs.some(run=>run.includes(sample)),family+' '+sample);
 }
 assert.doesNotMatch(outlined,/<text\b/);
 assert.equal((outlined.match(/<use /g)??[]).length,1824);
});

test('all source assemblies use the registered paint sequence in both editions',()=>{
 const paint=paths(live);
 assert.deepEqual(paths(outlined),paint);
 const ids=new Set(),boxes=new Map(),parts=new Map();
 for(const path of paint){
  const id=path.match(/data-scs-vector="([^"]+)"/)[1];
  const index=Number(path.match(/data-paint="(\d+)"/)[1]);
  assert.ok(!ids.has(index));
  ids.add(index);
  parts.set(id,(parts.get(id)??'')+path.replace(metadata,'').replace(' />','/>'));
  const cell=path.match(/data-source-cell="([^"]+)"/)?.[1];
  if(cell)boxes.set(cell,(boxes.get(cell)??0)+1);
 }
 const expected=listVectors().filter(x=>x.sheet==='constellation'&&!['damage-box','armour-circle','power-diamond'].includes(x.id));
 assert.equal(parts.size,36);
 assert.equal(boxes.size,402);
 for(const {id} of expected){
  const item=placeVector(id);
  assert.equal(item.source.sha256,review.sourceSha256);
  const registered=item.svg.replace(/^<g [^>]+>|<\/g>$/g,'').replaceAll(' />','/>');
  assert.equal(parts.get(id),registered,id);
  item.boxes.forEach((_,i)=>assert.equal(boxes.get(id+':'+(i+1)),2,id));
 }
});
