// Client-only presentation and request shaping. All game legality is server-owned.
export const titleCase=s=>String(s??'').replace(/[-_]/g,' ').replace(/\b\w/g,x=>x.toUpperCase());
export const where=l=>!l?'Unknown':l.kind==='transit'?'Hyperspace · '+l.destinationId+' · '+l.remaining+' Pulses':l.systemId+' / '+l.hexId;
export const ownSlot=(v,userId)=>v.participants.find(p=>p.id===userId)?.role==='owner'?'alpha':'beta';
export function campaignActions(v,userId){
 const locked=v.movement?.locked?.includes(userId)??false,active=v.status==='active'&&v.pulse<(v.definition?.maxPulses??Infinity);
 return {orders:active&&!locked,service:active&&!locked&&!v.orders?.length,locked,finalise:v.status==='active'&&v.pulse===v.definition?.maxPulses};
}
export function orderFromFleet(f,saved){
 if(saved)return {taskForceId:f.id,mission:saved.mission,path:[...(saved.path??[])],...(saved.targetId?{targetId:saved.targetId}:{}),...(saved.jump?{jump:{routeId:saved.jump.routeId,destinationHexId:saved.jump.destinationHexId}}:{})};
 return {taskForceId:f.id,mission:f.location.kind==='transit'?f.mission??'combat':'combat',path:[]};
}
export function fleetOrders(view,drafts={}){
 return view.taskForces.map(f=>orderFromFleet(f,drafts[f.id]??view.orders.find(o=>o.taskForceId===f.id)));
}
export function sameOrders(a,b){const canonical=x=>JSON.stringify([...x].sort((a,b)=>a.taskForceId.localeCompare(b.taskForceId)).map(o=>orderFromFleet({id:o.taskForceId},o)));return canonical(a)===canonical(b);}
export function adjacentHexes(system,hexId){
 const h=system?.hexes.find(x=>x.id===hexId);if(!h)return [];
 return system.hexes.filter(x=>{const q=x.q-h.q,r=x.r-h.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))===1;});
}
export function targetsFor(view,f){
 const list=view.definition.visibility==='open'?(view.visibleFleets??[]):(view.contacts??[]);
 return list.filter(x=>x.location?.kind==='system'&&x.location.systemId===f.location.systemId);
}
export function missionsFor(view,f){
 if(f.location.kind==='transit')return [f.mission??'combat'];
 if(f.stationaryOnly||f.fighterOnly||f.retreat||f.towLossId||!view.definition.missions)return ['combat'];
 return ['combat','silent-running','convoy','intercept','shadow','ambush'];
}
export function shipDraft(u,f){return {...u.purchase,catalogId:u.catalogId,systemId:f.location.systemId,hexId:f.location.hexId};}
export function requestFor(view,area,command,commandId){
 const root='/campaigns/'+encodeURIComponent(view.id);
 return {path:root+'/'+area,body:area==='battle'||area==='aftermath'?{encounterId:command.encounterId,expectedRevision:view.revision}:{commandId,expectedRevision:view.revision,command}};
}
export function mapMarks(view,systemId,hexId){
 const here=x=>x.location?.kind==='system'&&x.location.systemId===systemId&&x.location.hexId===hexId;
 return {own:(view.taskForces??[]).filter(here),visible:(view.definition.visibility==='open'?view.visibleFleets??[]:[]).filter(here),contacts:(view.definition.visibility==='secret'?view.contacts??[]:[]).filter(here),facilities:(view.definition.facilities??[]).filter(x=>x.systemId===systemId&&x.hexId===hexId),objectives:(view.definition.objectives??[]).filter(x=>x.systemId===systemId&&x.hexId===hexId)};
}
export function campaignResultLabel(v){return v.result?titleCase(v.result.outcome):v.status==='completed'?'Invitation Closed':titleCase(v.status);}
