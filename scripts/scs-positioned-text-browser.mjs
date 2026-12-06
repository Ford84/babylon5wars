import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {shipRaceId} from '../shared/ship-races.mjs';
const engine=process.argv.includes('--webkit')?'webkit':process.argv.includes('--chrome')?'chrome':'chromium';
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const warnings=[];page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))warnings.push(m.text())});
 await page.goto('http://127.0.0.1:5173/');
 const space=await page.evaluate(async()=>{
  const faces=await document.fonts.load('500 48px City',' \u00a0');
  const c=document.createElement('canvas');c.width=128;c.height=100;const ctx=c.getContext('2d');ctx.font='500 48px City';
  const ink=s=>{ctx.clearRect(0,0,128,100);ctx.fillText(s,10,60);const d=ctx.getImageData(0,0,128,100).data;return d.some((v,i)=>i%4===3&&v!==0)};
  return {faces:faces.length,space:ink(' '),nbsp:ink('\u00a0'),digit:ink('1'),spaceWidth:ctx.measureText(' ').width,nbspWidth:ctx.measureText('\u00a0').width};
 });
 assert.ok(space.faces>0);assert.equal(space.space,false);assert.equal(space.nbsp,false);assert.equal(space.digit,true);assert.equal(space.spaceWidth,space.nbspWidth);
 for(const slug of ['vorchan','primus','ashinta','sharlin']){
  const model=SHOWCASE_MODELS.find(m=>showcaseSheet(m)?.url?.match(new RegExp('/'+slug+'-v\\d+-schematic\\.svg$')));
  assert.ok(model,slug);
  await page.locator('#model-race-choice').selectOption(shipRaceId(model));
  await page.locator('#vorchan-model-choice').selectOption(model.id);
  await page.getByTestId('model-scs-preview').click();
  const art=page.locator('g.scs-font-artwork');await art.waitFor({state:'attached',timeout:60000});
  const original=showcaseSheet(model).url.replace(/-v\d+-schematic\.svg$/,'-live.svg');
  const report=await art.evaluate(async(el,url)=>{
   const source=new DOMParser().parseFromString(await(await fetch(url)).text(),'image/svg+xml');
   const targets=t=>/^(?:\s*\d+(?:\s*[-–]\s*\d+)?:\s*|Turn Cost:)/.test(t.textContent)&&/^City(?: Medium)?$/.test(t.getAttribute('font-family')??'');
   const src=[...source.querySelectorAll('text')],actual=[...el.querySelectorAll('text')];
   const positions=t=>[...t.children].flatMap(s=>{const xs=(s.getAttribute('x')??'').trim().split(/\s+/);return Array.from(s.textContent,(ch,i)=>({ch,x:xs[i]}))});
   const mismatches=[];let ranges=0,turn=0,hidden=0;
   for(let i=0;i<src.length;i++){
    const a=src[i],b=actual[i];if(!b){mismatches.push('Missing text '+i);continue;}
    if(a.textContent!==b.textContent)mismatches.push('Changed label '+a.textContent);
    if(!targets(a))continue;
    if(a.textContent.startsWith('Turn Cost:'))turn++;else ranges++;
    if(JSON.stringify(positions(a))!==JSON.stringify(positions(b)))mismatches.push('Changed positions '+a.textContent);
    for(const s of b.querySelectorAll('[data-scs-spacing]')){
     hidden++;
     if(!/^[ \t\u00a0\uFFFD]+$/.test(s.textContent)||getComputedStyle(s).fill!=='none'||getComputedStyle(s).stroke!=='none')mismatches.push('Printable placeholder '+s.textContent);
    }
   }
   return {ranges,turn,hidden,mismatches};
  },original);
  assert.ok(report.ranges>0&&report.turn>0&&report.hidden>0,JSON.stringify(report));
  assert.deepEqual(report.mismatches,[]);
  console.log('PASS '+engine+' '+slug+' '+JSON.stringify(report));
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.locator('dialog.showcase-scs-modal').waitFor({state:'detached'});
 }
 assert.deepEqual(warnings,[]);
 console.log('PASS City whitespace and positioned SCS labels '+engine);
}finally{await browser.close();}
