import {hullProfile,hullSystems} from '../../shared/hull-registry.mjs';
import {sheetRecord} from './ship-sheet-data.mjs';
const id=process.argv[2];
if(!id||process.argv.length!==3){console.error('Usage: node export-ship-sheet-data.mjs HULL_ID');process.exit(2);}
const hull=hullProfile(id);
if(!hull){console.error('Unknown hull: '+id);process.exit(1);}
console.log(JSON.stringify(sheetRecord(hull,hullSystems(id)),null,2));
