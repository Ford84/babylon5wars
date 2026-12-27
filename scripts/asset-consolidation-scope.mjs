import {execFileSync} from 'node:child_process';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
const allowed=new Set(["scripts/ci-plan.mjs","scripts/validate-fast-change.mjs",".github/workflows/regression.yml","scripts/asset-consolidation-scope.mjs",".github/workflows/asset-reverse-audit.yml","scripts/historical-scs-typography.mjs","scripts/public-artwork-aliases.mjs","src/style.css","public/fonts/babylon5.ttf","tests/babylon5-font.test.mjs","tests/historical-artwork-aliases.test.mjs","tests/import-artwork-aliases.test.mjs","tests/public-artwork-aliases.test.mjs","vite.config.mjs"]);
export function isAssetConsolidation(base,paths){
 try{
  const old=p=>execFileSync('git',['show',base+':'+p],{maxBuffer:32*1024*1024});
  let aliases=0;
  for(const p of paths){
   if(allowed.has(p))continue;
   if(!/^(public\/images|ship-imports[^/]*|fighter-imports[^/]*|artwork-review|docs\/historical-scs|docs\/import-drafts)\/.*\.svg$/.test(p)||!lstatSync(p).isSymbolicLink())return false;
   if(!realpathSync(p).startsWith(resolve('public/images')+sep)||!old(p).equals(readFileSync(p)))return false;
   aliases++;
  }
  return aliases>0&&old('public/fonts/babylon5.ttf').equals(readFileSync('public/fonts/B5______.ttf'))&&old('src/style.css').toString().replace('/fonts/babylon5.ttf','/fonts/B5______.ttf')===readFileSync('src/style.css','utf8');
 }catch{return false;}
}
