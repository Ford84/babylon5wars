import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();
 const warnings=[];page.on('console',m=>{if(/font|OTS parsing/i.test(m.text()))warnings.push(m.text());});
 await page.goto('about:blank');
 for(const path of ['public/fonts/babylon5.ttf','/tmp/b5-font-diagnostic/normalised.ttf','/tmp/b5-font-diagnostic/normalised.woff2']){
  const start=warnings.length;
  const base64=(await readFile(path)).toString('base64');
  const result=await page.evaluate(async ({base64,path})=>{
   const raw=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   const face=new FontFace('Babylon5Diagnostic',raw.buffer);
   try{await face.load();document.fonts.add(face);return {path,status:face.status};}
   catch(e){return {path,status:face.status,error:String(e)};}
  },{base64,path});
  console.log('FONT CANDIDATE '+JSON.stringify({...result,warnings:warnings.slice(start)}));
 }
}finally{await browser.close();}
