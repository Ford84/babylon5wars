import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const path='gpu-candidates/report.json',report=JSON.parse(await readFile(path,'utf8'));
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('gpu-candidates/comparisons',{recursive:true});
try{
 for(const row of report.reports.filter(r=>r.status==='candidate')){
  const page=await browser.newPage({viewport:{width:512,height:512}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:5173/tests/fixtures/gpu-comparison.html');await page.waitForFunction(()=>typeof window.compareGpu==='function');
   const result=await page.evaluate(({sourceUrl,candidateUrl,kind})=>window.compareGpu(sourceUrl,candidateUrl,kind),row);
   const name=row.kind+'-'+row.sourceUrl.split('/').at(-1).replace('.glb.gz','');
   row.views=[];
   for(const [i,v] of result.views.entries()){
    const {originalPng,candidatePng,...metrics}=v;row.views.push(metrics);
    for(const [side,png] of [['source',originalPng],['candidate',candidatePng]])await writeFile('gpu-candidates/comparisons/'+name+'-'+i+'-'+side+'.png',Buffer.from(png.split(',')[1],'base64'));
   }
   row.textureFootprint={source:result.sourceTextures,candidate:result.candidateTextures,gpu:result.gpu};
   row.browserPassed=errors.length===0&&row.views.every(v=>v.silhouetteIoU>=.97&&v.meanRgbDifference<=.04);
   if(row.kind==='texture'||row.kind==='combined')row.gpuCompressed=result.candidateTextures.length>0&&result.candidateTextures.every(t=>t.compressed&&t.mipBytes>0);
   if(errors.length)row.browserErrors=errors;
  }catch(e){row.browserPassed=false;row.browserErrors=[String(e)];}
  finally{await page.close();}
  console.log(JSON.stringify({source:row.sourceUrl,kind:row.kind,browserPassed:row.browserPassed,gpuCompressed:row.gpuCompressed,views:row.views,errors:row.browserErrors}));
  await writeFile(path,JSON.stringify(report,null,2));
 }
}finally{await browser.close();}
assert.ok(report.reports.some(r=>r.browserPassed),'No browser-verified GPU/mesh candidate');
