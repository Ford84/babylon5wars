// Registry-aware read-only quote API; no fleet or battle state mutation.
import {HULL_PROFILES} from '../../../shared/hull-registry.mjs';
import {resolveReference,raceForHull,requireRaceCapability} from '../technology/race-registry.mjs';
export function verifiedBase(id,raceId){const {hull,cp}=resolveReference(id,raceId);return {hull,cp};}
export function quoteShip(q){
 if(!q||typeof q!=='object')throw new TypeError('Quote request required');
 let h,base,price,basis,profile;
 const select=(h,expected=q.raceId)=>requireRaceCapability(raceForHull(h,expected),'valuation');
 if(q.mode==='official'){
  ({hull:h,cp:base}=verifiedBase(q.hullId,q.raceId));profile=select(h);basis=base;
  price={mode:'official',status:'published',subtotalCP:base,totalCP:base,items:[{feature:'published_base',cp:base,source:'published SCS',reference:h.source}],issues:[],warnings:[]};
 }else if(q.mode==='new-hull'){
  h=q.design;profile=select(h);if(q.hullId!==undefined)verifiedBase(q.hullId,profile.id);price=profile.valuation.estimateHull(h);basis=price.totalCP;
 }else if(q.mode==='refit'){
  const a=verifiedBase(q.hullId,q.raceId);profile=select(a.hull);h=q.design;raceForHull(h,profile.id);base=a.cp;price=profile.valuation.estimateRefit(a.hull,h,base);
  if(q.enhancements?.length&&q.percentageBasis!=='original'&&q.percentageBasis!=='rebuilt')throw new RangeError('Choose original or rebuilt enhancement cost basis');
  basis=q.percentageBasis==='rebuilt'?price.totalCP:base;
 }else if(q.mode==='historical-refit'){
  ({hull:h,cp:base}=verifiedBase(q.hullId,q.raceId));profile=select(h);price=profile.valuation.estimateHistorical(base,q.changes);basis=base;
  if(q.enhancements?.length||q.fighters?.length)throw new RangeError('Historical clauses alone do not establish a complete refitted hardware record');
 }else throw new RangeError('Unknown valuation mode');
 const issues=[...price.issues],warnings=[...price.warnings];
 const enhReq=q.enhancements??[];
 const e=basis===null&&enhReq.length?{items:[],subtotalCP:0,issues:[{code:'enhancement-basis-unresolved',detail:'Resolve hardware valuation first'}],warnings:[]}:profile.valuation.priceEnhancements(h,basis??1,enhReq,{year:q.year??null,allowUnofficial:q.allowUnofficial===true,allowDraftTargets:h.verification?.valuationDraft===true});
 let complement=q.fighters??[];
 if(h.fixedFighterComplement){
  const fixed=h.fixedFighterComplement;
  if(q.fighters!=null&&(complement.length!==1||complement[0].id!==fixed.id||complement[0].count!==fixed.count))throw new RangeError('Fixed fighter complement must be priced exactly once');
  complement=[fixed];
 }
 const f=profile.valuation.priceFighters(h,complement);
 issues.push(...e.issues,...f.issues);warnings.push(...e.warnings,...f.warnings);
 if(Array.isArray(q.unpriced))for(const detail of q.unpriced)issues.push({code:'declared-unpriced',detail:String(detail)});
 const hardwareCP=price.subtotalCP,subtotal=hardwareCP+e.subtotalCP+f.subtotalCP;
 return {...price,version:profile.valuation.version,unit:'CP',status:issues.length?'incomplete':price.status==='published'?'published-plus-rules':'provisional',hardwareCP,enhancementBasisCP:basis,enhancementCP:e.subtotalCP,fighterCP:f.subtotalCP,subtotalCP:Math.round(subtotal*100)/100,totalCP:issues.length?null:Math.round(subtotal),items:[...price.items,...e.items,...f.items],issues,warnings};
}
// Explicitly separate already priced optional enhancements from experimental hardware.
export function quoteChurio(){
 const build=(id,baseId,ids,changeHangar)=>{
  const actual=HULL_PROFILES.find(h=>h.id===id),base=verifiedBase(baseId).hull;
  if(!actual)throw new Error('Missing Churio record');
  const design=structuredClone(base);design.id=id+'-hardware-only';
  for(const mid of ids){
   const m=actual.weaponMounts.find(x=>x.id===mid),s=actual.scs.systems.find(x=>x.id===mid);
   if(!m||!s)throw new Error('Missing custom mount '+mid);
   design.weaponMounts.push(structuredClone(m));design.scs.systems.push(structuredClone(s));
   const card=design.weapons.find(x=>x.id===m.weaponId);if(card)card.mounts=(card.mounts??design.weaponMounts.filter(x=>x.weaponId===m.weaponId).length-1)+1;else design.weapons.push(structuredClone(actual.weapons.find(x=>x.id===m.weaponId)));
  }
  if(changeHangar){design.hangar=structuredClone(actual.hangar);const i=design.scs.systems.findIndex(s=>s.id==='hangar');design.scs.systems[i]=structuredClone(actual.scs.systems.find(s=>s.id==='hangar'));design.fixedFighterComplement=structuredClone(actual.fixedFighterComplement);}
  return {actual,design};
 };
 const p=build('centauri-primus-varla-prido','centauri-primus-v3-2e-sf',['twin_13','twin_14','heavy_15'],true);
 const m=build('centauri-mograth-churio','centauri-mograth-v2-2e-sf',['guardian_7','guardian_8'],false);
 const prido=quoteShip({mode:'refit',hullId:'centauri-primus-v3-2e-sf',design:p.design,percentageBasis:'original',allowUnofficial:true,enhancements:[{rule:'elite_crew'},{rule:'expert_navigator'},{rule:'expert_security_officer',authoritarian:true}],unpriced:['8 dedicated weapon power','Permanent +2 initiative: clarify stacking with elite crew and security officer','Arc effects of additional mounts']});
 const mograth=quoteShip({mode:'refit',hullId:'centauri-mograth-v2-2e-sf',design:m.design,percentageBasis:'original',enhancements:[{rule:'elite_crew'},...m.actual.customRefit.advancedDefensiveTargetingMounts.map(target=>({rule:'advanced_defensive_targeting',target})),...m.design.scs.systems.filter(s=>s.kind==='thruster').map(s=>({rule:'improved_thruster',target:s.id,directionConfirmed:true})),{rule:'advanced_engine_module'}],unpriced:['New jump engine and full jump capability','4 dedicated weapon power','Changed turn delay and shuttle configuration','Arc effects of additional mounts']});
 return {prido,mograth};
}
