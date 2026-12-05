import {DESIGNER_VERSION} from '../version.mjs';
// Server-derived, non-playable revision snapshots. Never trust client-generated CP or approval.
import {designerBases,materialiseDraft,quoteDraft} from '../design/ship-designer.mjs';
import {verifiedBase} from '../valuation/valuation-quote.mjs';
import {DEFAULT_DESIGNER_RACE,raceForHull} from '../technology/race-registry.mjs';
import {hullModel} from '../../../shared/ship-assets.mjs';
import {buildScsLayout,exportScsGeometry} from '../scs/scs-design-layout.mjs';
import {buildCombatDraft,compileCombatDraft} from '../scs/scs-combat-draft.mjs';
import {engineeringReview} from '../engineering/ship-engineering-review.mjs';
const allowed=new Set(['schemaVersion','raceId','baseId','name','mode','percentageBasis','year','operations','layout','combat','enhancements','fighters','allowUnofficial']);
export const SHIPYARD_LIMITS=Object.freeze({designs:50,revisions:50,requestBytes:200000,snapshotBytes:900000});
export function shipyardModels(raceId=DEFAULT_DESIGNER_RACE){
 return designerBases(raceId).flatMap(({id,name})=>{const {hull}=verifiedBase(id,raceId),model=hullModel(id);return hull.modelUrl&&model?.url===hull.modelUrl&&model.format!=='token'?[{id,name,url:model.url,format:model.format}]:[]});
}
export function buildShipyardSnapshot(draft,modelId=null){
 if(!draft||typeof draft!=='object'||Array.isArray(draft)||Object.keys(draft).some(k=>!allowed.has(k)))throw new RangeError('Invalid design document fields');
 // Preserve structurally valid experimental designs even when valuation is unresolved.
 const clean=structuredClone(draft);if(typeof clean.name==='string')clean.name=clean.name.trim();
 const {design,base}=materialiseDraft(clean),profile=raceForHull(base);
 if(modelId!==null&&!shipyardModels(profile.id).some(m=>m.id===modelId))throw new RangeError('Unknown or unavailable '+profile.name+' model');
 const layout=buildScsLayout(design,base,clean.layout??[]);
 const geometry={...exportScsGeometry(layout,design),referenceId:base.id};
 const combat=compileCombatDraft(buildCombatDraft(design,base,clean.combat??{}),base.id);
 const engineering=engineeringReview({design,base,draft:clean});
 let valuation;try{valuation=quoteDraft(clean)}catch(e){valuation={status:'incomplete',totalCP:null,subtotalCP:null,error:e.message};}
 const reviewState=engineering.status==='blocked'?'blocked':'review-required';
 const saved={schemaVersion:1,designerVersion:DESIGNER_VERSION,draft:clean,reference:{id:base.id,name:base.name,dataRevision:base.dataRevision??null,source:base.source??null},modelId,reviewState,approved:false,selectable:false,automaticCombatReady:false,geometry,combat,engineering,valuation};
 const serialized=JSON.stringify(saved);if(new TextEncoder().encode(serialized).length>SHIPYARD_LIMITS.snapshotBytes)throw new RangeError('Design snapshot too large');
 return saved;
}
