import {hullProfile,hullSystems} from '../../shared/hull-registry.mjs';
import {placementRecord} from './placement-source.mjs';
const [id,system]=process.argv.slice(2);
try{
 if(!id||!system||process.argv.length!==4)throw new Error('Expected hull ID and system ID');
 const hull=hullProfile(id);
 if(!hull)throw new Error('Unknown hull: '+id);
 console.log(JSON.stringify(placementRecord(hull,hullSystems(id),system)));
}catch(e){console.error(e.message);process.exit(1);}
