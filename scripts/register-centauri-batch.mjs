// Historical ten-hull + Sitara archive registration is complete. Keep its
// original implementation on the historical branch for provenance.
// New ship-only batch imports use the same universal importer.
import {importShipBatch} from './import-ship.mjs';
if(!process.argv[2])throw Error('Usage: node scripts/register-centauri-batch.mjs <directory of individual bundles> [--apply]');
console.log(JSON.stringify(await importShipBatch(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));
