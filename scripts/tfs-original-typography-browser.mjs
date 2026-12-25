import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const page=await browser.newPage({viewport:{width:650,height:830}});
 await page.goto('http://127.0.0.1:5173/');
 const css=readFileSync('src/style.css','utf8');
 const aliases=['City-Medium','EngraversGothicBT-Regular','BadlocICG','OmniBlack','OCR-A'];
 const faces=(css.match(/@font-face\s*\{[^}]+\}/g)||[]).filter(s=>aliases.some(a=>s.includes('font-family:"'+a+'"')));
 assert.equal(faces.length,5);
 const dir='browser-screens/tfs-blockade-runner';mkdirSync(dir,{recursive:true});
 for(const [name,count] of [['blockade-runner',119],['system-monitor',160]]){
 const svg=readFileSync('docs/tfs/vector-source/tfs-'+name+'-editable.svg','utf8');
 await page.setContent('<style>'+faces.join('\n')+'body{margin:0;background:white}</style>'+svg);
 const report=await page.evaluate(async aliases=>{
 const result=[];
 for(const family of aliases){
 const loaded=await document.fonts.load('12px "'+family+'"');
 result.push({family,loaded:loaded.length>0&&loaded.every(f=>f.status==='loaded'),used:document.querySelectorAll('[font-family="'+family+'"]').length});
 }
 await document.fonts.ready;
 return {fonts:result,textElements:document.querySelectorAll('svg text').length};
 },aliases);
 assert.equal(report.textElements,count);
 for(const f of report.fonts){assert.ok(f.loaded,f.family+' failed to load');assert.ok(f.used,f.family+' unused');}
 await page.locator('svg').first().screenshot({path:dir+'/'+name+'-original-fonts.png'});
 writeFileSync(dir+'/'+name+'-font-report.json',JSON.stringify(report,null,2));
 console.log(name,JSON.stringify(report));
 }
} finally {await browser.close();}
