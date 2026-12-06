// Browser routing is deliberately narrower than acceptance evidence binding.
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {git,classifyChange,classifyPaths,changedMergeGateIds} from './acceptance-revision.mjs';
export const GROUPS=Object.freeze(['ship-scs','ship-centauri','ship-minbari','small-craft','interface','tactical','performance','api']);
export const FOCUSED_TESTS=Object.freeze(['acceptance-revision','ci-plan','ship-activation-registry','ship-capability-report','imported-ship-modules','ship-catalog','fleet-setup','fighter-catalog','worker-smoke','minbari-existing-batch'].map(x=>'tests/'+x+'.test.mjs'));
const SCS=/^public\/images\/[a-zA-Z0-9_-]+-(?:live|(?:v\d+-)?schematic)\.svg$/;
const MODEL=/^public\/models\/[a-zA-Z0-9_./-]+\.(?:glb(?:\.gz)?|stl)$/;
const MODEL_METADATA=new Set(['shared/model-imports.json','shared/tactical-variant-manifest.mjs','shared/gpu-variant-manifest.mjs']);
const CARD=new Set(['src/ShowcaseSheet.jsx','shared/showcase-sheets.mjs','shared/small-craft-card.mjs']);
export function planPaths(paths,{forceFull=false,mode=classifyPaths(paths)}={}){
 const full=()=>({mode:'full',route:'full',groups:[...GROUPS],converter:true,reason:'Shared, unknown, mixed or release inputs'});
 if(forceFull||!paths.length)return full();
 if(mode==='activation'||mode==='documentation')return {mode,route:mode,groups:[],converter:false,reason:'Only accepted metadata or inert documentation changed'};
 if(mode!=='full')return full();
 // Only these isolated, positively identified presentation changes narrow browser coverage.
 // Still run EVERY unit/API test, asset/activation verification and the release build.
 const runtime=paths.filter(p=>p!=='AGENTS.md'&&p!=='README.md'&&!/^docs\/[a-zA-Z0-9_./-]+\.md$/.test(p));
 if(runtime.length&&runtime.every(p=>SCS.test(p)))return {mode,route:'scs',groups:['ship-scs','ship-centauri','ship-minbari','small-craft','interface'],converter:true,reason:'Isolated ship artwork'};
 if(runtime.includes('shared/model-imports.json')&&runtime.some(p=>MODEL.test(p))&&runtime.every(p=>MODEL.test(p)||MODEL_METADATA.has(p)))return {mode,route:'model-import',groups:runtime.some(p=>p.includes('variant-manifest')||p.startsWith('public/models/tactical/')||p.startsWith('public/models/compressed/'))?['ship-scs','tactical','performance']:['ship-scs'],converter:false,reason:'Registered model changes; preview exact changed sources and check changed derivatives'};
 if(runtime.length&&runtime.some(p=>MODEL.test(p))&&runtime.every(p=>MODEL.test(p)||MODEL_METADATA.has(p)))return {mode,route:'model',groups:['ship-scs','ship-centauri','ship-minbari','small-craft','interface','tactical','performance'],converter:false,reason:'Isolated model assets'};
 if(runtime.length&&runtime.every(p=>CARD.has(p)))return {mode,route:'card',groups:['ship-scs','ship-centauri','ship-minbari','small-craft','interface'],converter:false,reason:'Isolated shared small craft/showcase presentation'};
 return full();
}
export function planRevision(base,event,options={}){
 if(event!=='pull_request'||!(/^[a-f0-9]{40}$/.test(base??'')))return planPaths([],{forceFull:true});
 try{
  const paths=git(['diff','--no-renames','--name-only','-z',base,'HEAD'],options).split('\0').filter(Boolean);
  const mode=classifyChange(base,'HEAD',options);
  if(mode==='activation'&&changedMergeGateIds(base,'HEAD',options).length)return planPaths([],{forceFull:true});
  // A metadata classification whose identity check failed cannot narrow coverage.
  return planPaths(paths,{mode,forceFull:mode==='full'&&classifyPaths(paths)!=='full'});
 }catch{return planPaths([],{forceFull:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [base,event]=process.argv.slice(2);console.log(JSON.stringify(planRevision(base,event)));
}
