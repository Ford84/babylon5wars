// Research-only; authoritative combat engine with real ballistic orders and inertial movement.
import {readFile,writeFile,unlink,mkdir} from 'node:fs/promises';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {getBuiltinShip} from '../../shared/ship-catalog.mjs';
const base=new URL('../../modules/starship-designer/simulation/shipyard-balance.mjs',import.meta.url), temp=new URL('./.phase4-ballistic-'+process.pid+'.mjs',base);
let src=await readFile(base,'utf8');
function change(old,next){if(src.split(old).length!==2)throw Error('Unexpected lab source: '+old);src=src.replace(old,next);}
change("if(!int(index,0,c.pairs*2-1)||!hull.experimentalTest||hullProfile(hull.id)!==hull||reference.id!==hull.experimentalTest.referenceId||reference.dataRevision!==hull.experimentalTest.referenceRevision)throw new RangeError('Missing scoped approved hull or matching reference');","if(!int(index,0,c.pairs*2-1)||hull.experimentalTest||reference.experimentalTest||hullProfile(hull.id)!==hull||hullProfile(reference.id)!==reference)throw new RangeError('Not an official registered pair');");
change("const sum=a=>a.reduce((s,x)=>s+x,0);", "let settings={speed:0,mines:true}; export function configureResearch(x){settings=x;} const sum=a=>a.reduce((s,x)=>s+x,0);");
change("import {boardContains,MAP_PRESETS} from '../../../shared/battle-setup.mjs';","import {boardContains,MAP_PRESETS} from '../../../shared/battle-setup.mjs';\nimport {unitLaunchOptions} from '../../../shared/ballistic-battle.mjs';");
change("if(command.type==='fire')return chooseFire(ctx);",`if(command.type==='ballistic-launch'){
 const unit=s.ships.find(x=>x.id===command.shipId),target=ships.find(x=>x.owner_id!==actorId&&x.private_state?.trial&&!effectiveCondition(trial(x),s.turn).shipDestroyed);
 if(!unit||!target)return command;
 const options=unitLaunchOptions(unit,ships,s.turn,{map:MAP_PRESETS[s.mapPreset]});
 const orders=options.flatMap(o=>o.proximity?(settings.mines&&o.hexTargets?.some(h=>h.q===target.q&&h.r===target.r)?[{mountId:o.mountId,salvos:[],targetHex:{q:target.q,r:target.r}}]:[]):o.targets.some(t=>t.id===target.id)?[{mountId:o.mountId,salvos:[{targetId:target.id,count:1,mode:'normal'}]}]:[]);
 return {...command,orders};
 }
 if(command.type==='fire')return chooseFire(ctx);`);
change("...p,speed:0,private_state:", "...p,speed:settings.speed,private_state:");
change("combatFlow:'guided',operations:false,interactiveDice:false","combatFlow:'guided',operations:true,interactiveDice:false");
change("let actions=0;", "let actions=0,events={mineReveals:0,mineRecipientEvents:0,mineRecipients:0,mineRawRecipientDamage:0,shipMoves:0,ballisticEvents:0},mineJournal=[];");
change("if(event.type==='weapons_fired')",`if(event.type==='energy_mine_target_revealed'){events.mineReveals++;mineJournal.push(event);}
   if(event.type==='energy_mine_roll')mineJournal.push(event);
   if(event.type==='energy_mine_damage_resolved'){events.mineRecipientEvents++;events.mineRecipients+=(event.recipients??[]).length;events.mineRawRecipientDamage+=(event.recipients??[]).reduce((n,r)=>n+(r.damage??0),0);mineJournal.push(event);}
   if(event.type==='ship_moved'&&event.action==='advance')events.shipMoves++;
   if(event.type.startsWith('ballistic_'))events.ballisticEvents++;
   if(event.type==='weapons_fired')`);
change("winner,actions,...metrics};","winner,actions,events,mineJournal,...metrics};");
await mkdir('phase4-validation-results',{recursive:true});
await writeFile(temp,src,{flag:'wx'});
try{
const {balanceConfig,simulateBalanceDuel,summariseBalance,configureResearch}=await import(temp.href);
const a=hullProfile('narn-gquan-v3-2e-sf'),b=hullProfile('centauri-kendari-upgraded-v2-2e-sf2');
if([a,b].some(h=>!h||!getBuiltinShip(h.id)?.selectable||!getBuiltinShip(h.id)?.automaticCombatReady||h.experimentalTest)||a.combatPoints!==b.combatPoints)throw Error('Missing active exact-CP hull pair');
const results=[];
for(const scenario of [{speed:0,range:6},{speed:0,range:12},{speed:1,range:12}])for(const mines of [false,true]){
 configureResearch({...scenario,mines});const config=balanceConfig({seed:7342,pairs:4,turns:3,range:scenario.range});const trials=[];
 for(let i=0;i<config.pairs*2;i++){try{trials.push(simulateBalanceDuel(a,b,config,i));}catch(e){trials.push({index:i,error:e.stack??String(e)});}}
 const report=summariseBalance(a,b,config,trials);results.push({scenario,mines,report});
 const events={};for(const t of trials.filter(r=>!r.error))for(const [k,v] of Object.entries(t.events))events[k]=(events[k]??0)+v;
 console.log('BALLISTIC_RESULT '+JSON.stringify({scenario,mines,completed:report.completed,failed:report.failed,damageInflicted:[report.custom.meanDamageInflicted,report.reference.meanDamageInflicted],damageFraction:[report.custom.meanDamageFraction,report.reference.meanDamageFraction],outcomes:report.outcomes,events,errors:trials.filter(r=>r.error).map(r=>r.error.slice(0,1000))}));
}
await writeFile('phase4-validation-results/actual-ballistic-duels.json',JSON.stringify({researchOnly:true,limitations:['Exact hull CP, no purchased craft; stationary or inertial speed 1, no tactical steering; mines target enemy pre-move hex. Standard lab EW and firing policy.'],results},null,2));
const good=results.flatMap(x=>x.report.results.filter(t=>!t.error));console.log('BALLISTIC_SUMMARY '+JSON.stringify({completed:good.length,failed:48-good.length,mineReveals:good.reduce((n,t)=>n+t.events.mineReveals,0),shipMoves:good.reduce((n,t)=>n+t.events.shipMoves,0)}));
if(results.some(x=>!x.report.complete)||!good.some(t=>t.events.mineReveals>0)||!good.some(t=>t.events.shipMoves>0))process.exitCode=1;
}finally{await unlink(temp);}
