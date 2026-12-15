import {check,id,integer,record,copy,createCampaign,validateCampaign} from './campaign-state.mjs';
import {validateProgressionDefinition,initialiseProgression} from './campaign-progression.mjs';
import {validateLogisticsDefinition,exampleLogisticsDefinition,initialiseLogistics} from './campaign-logistics.mjs';
import {validateEconomyDefinition,exampleEconomyDefinition} from './campaign-economy.mjs';
import {refreshContacts} from './campaign-intelligence.mjs';

const exact=(o,keys)=>check(record(o)&&Object.keys(o).every(k=>keys.includes(k)),'Unexpected or invalid setup field');
const label=(s,n=100)=>check(typeof s==='string'&&s.trim().length>0&&s.length<=n,'Invalid label');
const bounded=(n,min,max)=>check(integer(n,min)&&n<=max,'Invalid numeric setup value');
const unique=(items)=>check(new Set(items).size===items.length,'Duplicate setup identifier');
const slots=['alpha','beta'];
export function testCampaignDefinition(){return {name:'Border patrol (fictional test scenario)',year:2259,visibility:'secret',endurance:true,missions:true,maxPulses:30,payment:'upfront',systems:[{id:'west',name:'West system',width:5,height:5},{id:'east',name:'East system',width:5,height:5}],routes:[{id:'link',from:'west',to:'east',pulses:3}],sides:[{slot:'alpha',faction:null,budget:1500,ep:1000,cp:300,deployment:[{systemId:'west',hexId:'h-0-2'}]},{slot:'beta',faction:null,budget:1500,ep:1000,cp:300,deployment:[{systemId:'east',hexId:'h-4-2'}]}],facilities:[{id:'west-yard',slot:'alpha',systemId:'west',hexId:'h-0-2',repairCapacity:2,productionCapacity:1,supply:true},{id:'east-yard',slot:'beta',systemId:'east',hexId:'h-4-2',repairCapacity:2,productionCapacity:1,supply:true}],objectives:[{slot:'alpha',kind:'hold-hex',systemId:'east',hexId:'h-4-2'},{slot:'beta',kind:'hold-hex',systemId:'west',hexId:'h-0-2'}]};}
export function validateDefinition(input){
 exact(input,['name','year','visibility','endurance','missions','maxPulses','payment','systems','routes','sides','facilities','objectives','economy','logistics','progression']);label(input.name,120);bounded(input.year,1,9999);check(['open','secret'].includes(input.visibility)&&typeof input.endurance==='boolean'&&typeof input.missions==='boolean'&&['upfront','instalments'].includes(input.payment),'Invalid campaign options');bounded(input.maxPulses,1,1000);
 check(Array.isArray(input.systems)&&input.systems.length>=2&&input.systems.length<=12,'Choose 2–12 systems');let total=0;
 const systems=input.systems.map(s=>{exact(s,['id','name','width','height']);check(id(s.id),'Invalid system ID');label(s.name);bounded(s.width,1,20);bounded(s.height,1,20);total+=s.width*s.height;return {...s,hexes:Array.from({length:s.width*s.height},(_,i)=>({id:'h-'+Math.floor(i/s.height)+'-'+i%s.height,q:Math.floor(i/s.height),r:i%s.height}))};});unique(systems.map(s=>s.id));check(total<=1000,'Too many system hexes');
 const systemIds=new Set(systems.map(s=>s.id));const location=l=>check(systems.some(s=>s.id===l.systemId&&s.hexes.some(h=>h.id===l.hexId)),'Unknown system hex');
 check(Array.isArray(input.routes)&&input.routes.length<=66,'Invalid route list');const routes=input.routes.map(r=>{exact(r,['id','from','to','pulses']);check(id(r.id)&&systemIds.has(r.from)&&systemIds.has(r.to)&&r.from!==r.to,'Invalid jump route');bounded(r.pulses,1,1000);return copy(r)});unique(routes.map(r=>r.id));unique(routes.map(r=>[r.from,r.to].sort().join(':')));const seen=new Set([systems[0].id]);for(let i=0;i<systems.length;i++)for(const r of routes){if(seen.has(r.from)||seen.has(r.to)){seen.add(r.from);seen.add(r.to)}}check(seen.size===systems.length,'All systems must be connected');
 check(Array.isArray(input.sides)&&input.sides.length===2,'Two campaign sides required');const sides=input.sides.map(s=>{exact(s,['slot','faction','budget','ep','cp','deployment']);check(slots.includes(s.slot),'Invalid side');if(s.faction!==null)label(s.faction);bounded(s.budget,1,100000);bounded(s.ep,0,10000000);bounded(s.cp,0,10000000);check(Array.isArray(s.deployment)&&s.deployment.length>=1&&s.deployment.length<=30,'Invalid deployment area');for(const l of s.deployment){exact(l,['systemId','hexId']);location(l)}return copy(s)});unique(sides.map(s=>s.slot));unique(sides.flatMap(s=>s.deployment.map(l=>l.systemId+':'+l.hexId)));
 check(Array.isArray(input.facilities)&&input.facilities.length<=60,'Invalid facility list');const facilities=input.facilities.map(f=>{exact(f,['id','slot','systemId','hexId','repairCapacity','productionCapacity','supply']);check(id(f.id)&&slots.includes(f.slot)&&typeof f.supply==='boolean','Invalid facility');location(f);bounded(f.repairCapacity,0,100);bounded(f.productionCapacity,0,100);return copy(f)});unique(facilities.map(f=>f.id));
 check(Array.isArray(input.objectives)&&input.objectives.length===2,'One objective per side required');const objectives=input.objectives.map(o=>{exact(o,['slot','kind','systemId','hexId']);check(slots.includes(o.slot)&&o.kind==='hold-hex','Invalid objective');location(o);return copy(o)});unique(objectives.map(o=>o.slot));
 const progression=input.progression===undefined?null:validateProgressionDefinition(input.progression,input.maxPulses);
 const logistics=input.logistics===undefined?null:validateLogisticsDefinition(input.logistics);
 const economy=input.economy===undefined?null:validateEconomyDefinition(input.economy,systems,routes);
 return {definition:{...(progression?{progression}:{}),...(economy?{economy}:{}),...(logistics?{logistics}:{}),name:input.name,year:input.year,visibility:input.visibility,endurance:input.endurance,missions:input.missions,maxPulses:input.maxPulses,payment:input.payment,sides,facilities,objectives},systems,routes};
}
export function newSetup({campaignId,ownerId,opponentId,seed,scenario,creationFingerprint}){
 check(id(opponentId)&&opponentId!==ownerId,'Choose another player');const d=validateDefinition(scenario);const s=createCampaign({id:campaignId,name:d.definition.name,ownerId,playerIds:[opponentId],year:d.definition.year,visibility:d.definition.visibility,seed});
 s.definition=d.definition;initialiseProgression(s);initialiseLogistics(s);if(d.definition.economy)s.economy={settledPulse:0};s.systems=d.systems;s.routes=d.routes;s.setup={creationFingerprint,consent:[{id:ownerId,accepted:true,ready:false},{id:opponentId,accepted:false,ready:false}]};for(const b of s.resources){const side=s.definition.sides.find(x=>x.slot===(b.id===ownerId?'alpha':'beta'));b.ep=side.ep;b.cp=side.cp;}return validateCampaign(s);
}
const purchaseKeys=['catalogId','fighterFlights','fighterAmmo','combatFlyers','boarding','missileLoadout','hangarConversions','fleetService','firstOneEra','baseRotation','satelliteControl'];
export function reduceSetup(s,command,actor,rules){
 check(s.status==='setup'&&s.setup,'Campaign setup is locked');const consent=s.setup.consent.find(x=>x.id===actor);check(consent,'Campaign not found');const side=s.definition.sides.find(x=>x.slot===(actor===s.ownerId?'alpha':'beta'));
 if(command.type==='accept'){exact(command,['type']);check(!consent.accepted,'Invitation already accepted');consent.accepted=true;return;}
 if(command.type==='decline'){exact(command,['type']);check(actor!==s.ownerId&&!consent.accepted,'Invitation cannot be declined');s.status='completed';return;}
 check(consent.accepted,'Accept the invitation first');
 if(command.type==='deploy'){
  exact(command,['type','ships']);check(Array.isArray(command.ships)&&command.ships.length>=1&&command.ships.length<=17,'Choose 1–17 ships');const entries=command.ships.map(x=>{exact(x,[...purchaseKeys,'systemId','hexId']);check(id(x.catalogId)&&side.deployment.some(l=>l.systemId===x.systemId&&l.hexId===x.hexId),'Illegal starting deployment');const purchase=Object.fromEntries(purchaseKeys.filter(k=>Object.hasOwn(x,k)).map(k=>[k,copy(x[k])]));return {purchase,systemId:x.systemId,hexId:x.hexId};});
  const validated=rules.validate(entries.map(x=>x.purchase),s,actor);check(validated.length===entries.length,'Invalid fleet validation');let points=0;for(const p of validated){const hull=rules.lookup(p.catalogId);check(hull?.selectable&&hull.automaticCombatReady&&(side.faction===null||hull.faction===side.faction),'Unavailable hull or wrong faction');const cost=rules.points(p);bounded(cost,1,100000);points+=cost;}check(points<=side.budget,'Fleet exceeds campaign combat-point budget');
  const fleets=[],units=[];const prefix=actor===s.ownerId?'alpha':'beta';for(let i=0;i<entries.length;i++){const {systemId,hexId}=entries[i];let fleet=fleets.find(f=>f.location.systemId===systemId&&f.location.hexId===hexId);if(!fleet){fleet={id:prefix+'-fleet-'+fleets.length,ownerId:actor,location:{kind:'system',systemId,hexId}};fleets.push(fleet)}const purchase=validated[i];units.push({id:prefix+'-ship-'+i,ownerId:actor,taskForceId:fleet.id,catalogId:purchase.catalogId,kind:'ship',condition:{initial:true},purchase:copy(purchase),combatPoints:rules.points(purchase),dataRevision:rules.lookup(purchase.catalogId).dataRevision??null});}
  s.taskForces=s.taskForces.filter(f=>f.ownerId!==actor).concat(fleets);s.units=s.units.filter(u=>u.ownerId!==actor).concat(units);consent.ready=true;return;
 }
 if(command.type==='start'){exact(command,['type']);check(actor===s.ownerId,'Only the campaign owner can start');check(s.setup.consent.every(c=>c.accepted&&c.ready),'Both players must accept and deploy');rules.validateCombined(s);s.status='active';refreshContacts(s,rules);return;}
 throw new RangeError('Unknown setup command');
}

export function testEconomicCampaignDefinition(){return {...testCampaignDefinition(),economy:exampleEconomyDefinition()};}

export function testLogisticsCampaignDefinition(){return {...testEconomicCampaignDefinition(),logistics:exampleLogisticsDefinition()};}

export function testProgressionCampaignDefinition(){return {...testLogisticsCampaignDefinition(),progression:{holdPulses:1,elimination:false}};}
