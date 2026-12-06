import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const path='tactical-candidates/report.json',report=JSON.parse(await readFile(path,'utf8'));
const retained=process.argv.includes('--review-retained');
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('tactical-candidates/comparisons',{recursive:true});
try{
 for(const row of report.reports.filter(r=>r.status==='candidate'||(retained&&r.status==='retained'))){
  const page=await browser.newPage({viewport:{width:512,height:512}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:5173/tests/fixtures/tactical-comparison.html');
   await page.waitForFunction(()=>typeof window.compareTactical==='function');
   const views=await page.evaluate(({sourceUrl,candidateUrl})=>window.compareTactical(sourceUrl,candidateUrl),{...row,candidateUrl:row.status==='retained'?row.sourceUrl:row.candidateUrl});
   const name=row.sourceUrl.split('/').at(-1).replace('.glb.gz','');
   row.views=[];
   for(const [i,v] of views.entries()){
    const {originalPng,candidatePng,...metrics}=v;row.views.push(metrics);
    for(const [side,png] of [['source',originalPng],['tactical',candidatePng]])await writeFile('tactical-candidates/comparisons/'+name+'-'+i+'-'+side+'.png',Buffer.from(png.split(',')[1],'base64'));
   }
   row.browserPassed=errors.length===0&&row.views.every(v=>v.silhouetteIoU>=.94&&v.meanRgbDifference<=.12);
   if(errors.length)row.browserErrors=errors;
  }catch(e){row.browserPassed=false;row.browserErrors=[String(e)];}
  finally{await page.close();}
  console.log(JSON.stringify({sourceUrl:row.sourceUrl,browserPassed:row.browserPassed,views:row.views,errors:row.browserErrors}));
  await writeFile(path,JSON.stringify(report,null,2));
 }
}finally{await browser.close();}
if(retained)assert.ok(report.reports.length===1&&report.reports[0].browserPassed,'Requested model did not pass browser review');
else assert.ok(report.reports.some(r=>r.browserPassed),'No browser-verified tactical candidate');
