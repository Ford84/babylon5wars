// Report only. This script does not manufacture source or browser review evidence.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {reviewFingerprint} from './verify-ship-activation.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';
const ids=["minbari-ashinta-v2-2e-sf","minbari-grey-sharlin-v2-2e-sf","minbari-neshatan-v2-2e-sf","minbari-rolentha-v2-2e-sf2","minbari-sharaal-v2-2e-sf","minbari-tigarin-v4-2e-v4","minbari-tradana-v1-2e-s3","minbari-trolata-v4-2e-v4"];
ids.push(...["minbari-esharan-v2-2e-sf","minbari-retlata-v2-2e-sf2","minbari-rogata-v2-2e-sf","minbari-shargoti-v2-2e-sf","minbari-torotha-v2-2e-sf","minbari-troligan-v2-2e-sf"]);
const hash=async url=>createHash('sha256').update(await readFile(new URL('../public'+url,import.meta.url))).digest('hex');
for(const id of ids){const h=IMPORTED_SHIP_SOURCES.find(x=>x.id===id);if(!h)throw Error(id);const {importContractVersion,activationEvidence,verification,completeForAutomaticCombat,...raw}=h;const editable=h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');if(editable===h.scsImage)throw Error('Editable SCS must have its own path: '+id);const report=shipCapabilityReport({...raw,selectable:false,automaticCombatReady:false},{existing:HULL_PROFILES});console.log('CANDIDATE_FINGERPRINT '+JSON.stringify({id,revision:h.dataRevision,sourceSha256:h.source.sha256,recordSha256:reviewFingerprint(h),assets:{schematic:await hash(h.scsImage),editable:await hash(editable),model:await hash(h.modelUrl)},blockers:report.activation.blockers}));}
