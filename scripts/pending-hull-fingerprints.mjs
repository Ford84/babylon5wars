import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {reviewFingerprint} from './verify-ship-activation.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
const ids=['centauri-altaron-v2-2e-v4','centauri-accelerator-primus-v1-2e-s5','centauri-accelerator-primus-v1-2e-s5-2206','centauri-kendari-upgraded-v2-2e-sf2','centauri-kendari-upgraded-v2-2e-sf2-2196','centauri-primus-maximus-v2-2e-v4','centauri-emperors-transport-v2-2e-sf','minbari-sharlin-v3-2e-sf','minbari-tinashi-v3-2e-sf'];
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const id of ids){
 const h=IMPORTED_SHIP_SOURCES.find(x=>x.id===id);
 if(!h)throw Error('Missing candidate '+id);
 const assets={schematic:h.scsImage,editable:h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg'),model:h.modelUrl};
 const hashes={};for(const [key,url] of Object.entries(assets))if(url)hashes[key]=hash(await readFile(new URL('../public'+url,import.meta.url)));
 const {activationEvidence,importContractVersion,verification,completeForAutomaticCombat,...raw}=h;
 const blockers=shipCapabilityReport({...raw,selectable:false,automaticCombatReady:false},{existing:HULL_PROFILES}).activation.blockers.map(x=>({path:x.path,message:x.message}));
 console.log('REVIEW '+JSON.stringify({id:h.id,dataRevision:h.dataRevision,sourceSha256:h.source.sha256,recordSha256:reviewFingerprint(h),assets:hashes,blockers}));
}
