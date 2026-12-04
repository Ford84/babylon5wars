#!/usr/bin/env node
// Install reviewed replacement artwork and matching exact source coordinates.
// Run: node apply-to-repository.mjs /path/to/babylon5wars [--apply]
// Dry run is the default. Does not enable ships or change weapon rules.
import {readFile,writeFile,copyFile,stat} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const bundle=dirname(fileURLToPath(import.meta.url));
const checkout=process.argv[2];if(!checkout)throw Error('Specify the repository checkout directory');
const root=resolve(checkout),apply=process.argv.includes('--apply'),recordFile=resolve(root,'shared/kendari-ventrus-sources.mjs');
const [original,dataRaw,auditRaw,hashRaw,browserRaw]=await Promise.all([readFile(recordFile,'utf8'),readFile(resolve(bundle,'damage-tracks.json'),'utf8'),readFile(resolve(bundle,'audit.json'),'utf8'),readFile(resolve(bundle,'asset-sha256.json'),'utf8'),readFile(resolve(bundle,'browser-audit.json'),'utf8')]);
const tracks=JSON.parse(dataRaw),audit=JSON.parse(auditRaw),hashes=JSON.parse(hashRaw),browser=JSON.parse(browserRaw);
const fontAudit=JSON.parse(await readFile(resolve(bundle,'font-audit.json'),'utf8')),modelAudit=JSON.parse(await readFile(resolve(bundle,'model-audit.json'),'utf8'));
const modelPath='public/models/ships/centauri-kendari-ventrus.glb.gz',modelBytes=await readFile(resolve(bundle,modelPath)),modelRaw=gunzipSync(modelBytes);
if(createHash('sha256').update(modelBytes).digest('hex')!==modelAudit.gzipSha256||createHash('sha256').update(modelRaw).digest('hex')!==modelAudit.sourceSha256||modelRaw.subarray(0,4).toString()!=='glTF'||modelRaw.readUInt32LE(4)!==2||modelRaw.readUInt32LE(8)!==modelRaw.length)throw Error('Invalid shared GLB');
const fonts={'City':'city-medium.ttf','Badloc ICG':'Badloc ICG.ttf','Engravers Gothic BT':'EngraversGothic BT Regular.ttf','Omni Black':'OmniBlackRegular.ttf','OCR-A BT':'OCR-a___.ttf','City Medium Italic':'City MediumItalic.ttf'};
for(const a of fontAudit)for(const [f,sha] of Object.entries(a.fontSHA256)){if(!Object.hasOwn(fonts,f)||createHash('sha256').update(await readFile(resolve(root,'public/fonts',fonts[f]))).digest('hex')!==sha)throw Error('Exact project font mismatch '+f);}
if(fontAudit.length!==4||browser.length!==8||browser.some(x=>!x.allCentresAligned||x.artwork==='live'&&(!x.svgWhitelistPassed||Object.keys(x.actualCustomFonts??{}).length!==5)))throw Error('Missing full font and browser audit');
const anchor='export const KENDARI_VENTRUS_SOURCES=Object.freeze(';const i=original.indexOf(anchor),end=original.lastIndexOf(');');if(i<0||end<0)throw Error('Unexpected registry source format');
const records=JSON.parse(original.slice(i+anchor.length,end));
const ids={kendari:'centauri-kendari-v3-2e-wcr','kendari-refit':'centauri-kendari-v3-2e-wcr-1966',ventrus:'centauri-ventrus-v1-2e-v6','ventrus-refit':'centauri-ventrus-v1-2e-v6-2007'};
const plans=[];
for(const {ship:slug,hullDamageBoxes,shuttleDamageBoxes,sourceSHA256} of audit){
 const h=records.find(x=>x.id===ids[slug]);const t=tracks[slug];
 if(!h||!t||h.source.sha256!==sourceSHA256||h.selectable!==false||h.automaticCombatReady!==false)throw Error('Unexpected source identity or activation status: '+slug);
 if(!browser.some(x=>x.ship===slug&&x.artwork==='live'&&x.allCentresAligned&&x.svgWhitelistPassed))throw Error('Missing local inline SVG evidence: '+slug);
 if(h.damageDiagram.totalBoxes!==hullDamageBoxes||h.scs.systems.length!==Object.keys(t).filter(k=>!k.startsWith('shuttle_')).length)throw Error('System totals disagree: '+slug);
 const seen=new Set();
 for(const s of h.scs.systems){const newTrack=t[s.id];if(!newTrack||s.boxes!==newTrack.boxes)throw Error('Unexpected component track count: '+slug+' '+s.id);for(const b of newTrack.damageBoxes){const [x,y,X,Y]=b.rect,key=b.rect.join(',');if(x<0||y<0||X>612||Y>792||X<=x||Y<=y||seen.has(key))throw Error('Invalid or duplicate rect '+b.id);seen.add(key);}Object.assign(s,structuredClone(newTrack),{auditSource:'Exact original PDF vector damage-square coordinates; printed refit components translated without scaling.'});}
 if(seen.size!==hullDamageBoxes)throw Error('Hull total mismatch');
 for(const m of h.weaponMounts){if(m.damageBoxes!==t[m.id]?.boxes)throw Error('Weapon/mount mismatch '+m.id);}
 const shuttles=[t.shuttle_1.damageBoxes,t.shuttle_2.damageBoxes];if(shuttles.flat().length!==shuttleDamageBoxes||shuttles.some(t=>t.length!==h.hangar.shuttleDamageBoxes))throw Error('Shuttle track mismatch');
 h.smallCraftDamageTracks.ordinaryShuttles=structuredClone(shuttles);h.damageDiagram.status='exact-source-vector-geometry';h.damageDiagram.smallCraftBoxes=shuttleDamageBoxes;
 h.modelUrl='/models/ships/centauri-kendari-ventrus.glb.gz';h.modelFormat='glb-gzip';h.modelConfig=structuredClone(modelAudit.modelConfig);h.modelDeferred=false;delete h.mapToken;
 h.verification={...h.verification,reviewArtwork:false,localInlineArtworkVerified:true,sourceVectorTracksVerified:true,exactProjectFontsVerified:true,modelAssetVerified:true,browserVerified:false,readyForCombat:false,warnings:['Faithful source-vector reproduction, with original refit components translated. Exact project fonts and static/live square centres verified in browser smoke; full in-game acceptance pending.','Shared Library Kendari/Ventrus GLB attached; game scale and facing require acceptance.','Hull gameplay acceptance required before enabling.']};
 for(const filename of [basename(h.scsImage),basename(h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg'))]){
  const from=resolve(bundle,'public/images',filename),to=resolve(root,'public/images',filename),bytes=await readFile(from);
  if(createHash('sha256').update(bytes).digest('hex')!==hashes[filename])throw Error('Asset checksum mismatch '+filename);
  if(!(await stat(to)).isFile())throw Error('Expected existing placeholder '+to);
  plans.push({from,to});
 }
}
if(records.length!==4||plans.length!==8)throw Error('Unexpected number of ship records or SVGs');
if(apply){for(const {from,to} of plans)await copyFile(from,to);await copyFile(resolve(bundle,modelPath),resolve(root,modelPath));await writeFile(recordFile,original.slice(0,i+anchor.length)+JSON.stringify(records)+original.slice(end));}
console.log(JSON.stringify({applied:apply,ships:records.map(h=>({id:h.id,hullDamageBoxes:h.damageDiagram.totalBoxes,selectable:h.selectable})),replacedAssets:plans.map(p=>p.to),model: modelPath,next:'Run npm run audit:assets, npm test, npm run build. Do not enable until in-game acceptance.'},null,2));
