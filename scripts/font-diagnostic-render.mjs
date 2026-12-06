import {chromium,webkit} from 'playwright';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
const [repo,dir]=process.argv.slice(2);
const css=await readFile(repo+'/src/style.css','utf8');
const declaration=css.match(/@font-face\{font-family:Babylon5;[^}]+\}/)?.[0];
assert.ok(declaration);
const candidates=[
 ['minimal',repo+'/public/fonts/babylon5.ttf'],
 ['normalised-ttf',dir+'/normalised.ttf'],
 ['normalised-woff2',dir+'/normalised.woff2'],
 ['unicode-ttf',dir+'/unicode-rebuilt.ttf'],
 ['unicode-woff2',dir+'/unicode-rebuilt.woff2'],
];
const bytes=Object.fromEntries(await Promise.all(candidates.map(async ([name,path])=>[name,await readFile(path)])));
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/fonts/babylon5.ttf'){res.writeHead(200,{'content-type':'font/ttf','cache-control':'no-store'});res.end(bytes.minimal);return;}
 res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
 res.end('<!doctype html><meta charset="utf-8"><style>'+declaration+' h1{font:400 26px Babylon5,Arial,sans-serif}</style><h1>Babylon 5 Wars</h1>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
let passed=true;
try{
 for(const [name,type] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await type.launch({headless:true});
  try{
   const page=await browser.newPage();
   const messages=[];page.on('console',m=>{if(/font|OTS/i.test(m.text()))messages.push(m.text());});
   await page.goto(url);
   const heading=await page.evaluate(async ()=>{
    const el=document.querySelector('h1');let error=null;
    try{await document.fonts.load('400 26px Babylon5',el.textContent);}catch(e){error=String(e);}
    await document.fonts.ready;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    ctx.font='26px Babylon5, Arial';const custom=ctx.measureText(el.textContent).width;
    ctx.font='26px Arial';const fallback=ctx.measureText(el.textContent).width;
    return {error,faces:[...document.fonts].map(f=>({family:f.family,status:f.status})),custom,fallback};
   });
   console.log('HEADING '+JSON.stringify({browser:name,...heading,messages:[...messages]}));
   let headingPass=!heading.error&&heading.faces.some(f=>f.family==='Babylon5'&&f.status==='loaded')&&heading.custom!==heading.fallback;
   if(name==='Chromium'){
    const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
    const {root}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'h1'});
    const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
    console.log('ACTUAL HEADING FONT '+JSON.stringify(fonts));
    headingPass=headingPass&&fonts.length>0&&fonts.every(f=>f.isCustomFont&&f.postScriptName==='Babylon5'&&f.glyphCount>0);
    await cdp.detach();
   }
   passed=passed&&headingPass;
   for(const [candidate] of candidates){
    const start=messages.length;
    const result=await page.evaluate(async ({candidate,base64})=>{
     const face=new FontFace('Candidate_'+candidate.replaceAll('-','_'),Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer);
     try{await face.load();document.fonts.add(face);return {status:face.status};}catch(e){return {status:face.status,error:String(e)};}
    },{candidate,base64:bytes[candidate].toString('base64')});
    console.log('FONT CANDIDATE '+JSON.stringify({browser:name,candidate,...result,messages:messages.slice(start)}));
    if(candidate==='minimal')passed=passed&&result.status==='loaded';
   }
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.close(resolve));}
assert.ok(passed,'Minimal repair did not pass both engines and actual heading rendering');
console.log('PASS isolated Chromium and WebKit font acceptance');
