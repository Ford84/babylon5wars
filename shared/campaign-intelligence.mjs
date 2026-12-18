import {check,integer,copy} from './campaign-state.mjs';

// Table 16, Kitchen Sink p.267. The printed base rows both say <12;
// treat low-EW bases as rank 2 and EW 12+ as rank 3 (provisional).
// The convoy example on p.269 establishes the ordinary ship 12+ boundary.
// ELINT <15 overlaps <10; evaluate the lower band first.
export function detectionRank({kind='ship',ew=0,base=false,elint=false,advanced=false}={}){
 check(integer(ew)&&['ship','fighter'].includes(kind),'Invalid sensor profile');
 if(kind==='fighter')return 0;
 if(advanced||elint&&ew>=15)return 5;
 if(elint)return ew<10?2:4;
 if(base)return ew<12?2:3;
 return ew<12?1:2;
}
export function detectionRanges(rank,mission='combat'){
 check(integer(rank)&&rank<=5,'Invalid detection rank');
 const r=mission==='silent-running'?0:mission==='convoy'?Math.max(0,rank-1):rank;
 return {ships:r,fighters:r===5?1:0};
}
const sorted=items=>[...items].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
const hex=(s,l)=>s.systems.find(x=>x.id===l?.systemId)?.hexes.find(h=>h.id===l?.hexId);
const range=(s,a,b)=>{if(a?.kind!=='system'||b?.kind!=='system'||a.systemId!==b.systemId)return Infinity;const x=hex(s,a),y=hex(s,b);if(!x||!y)return Infinity;const q=x.q-y.q,r=x.r-y.r;return (Math.abs(q)+Math.abs(r)+Math.abs(q+r))/2;};
const concealed=f=>['silent-running','ambush'].includes(f.mission);
const active=u=>u.condition?.destroyed!==true&&u.condition?.derelict!==true;
function ranks(s,f,rules){
 const us=s.units.filter(u=>u.taskForceId===f.id&&active(u));
 return us.map(u=>u.kind==='fighter'?0:rules.detectionRank(u));
}
export function fleetRanges(s,f,rules){
 const values=ranks(s,f,rules);
 if(!values.length)return null;
 return detectionRanges(Math.max(...values),f.mission);
}
// A report discloses observed categories, never identities, counts, hulls,
// sensor source, mission, readiness, condition or enemy task-force ID.
export function observeFleet(s,observer,target,rules){
 if(observer.ownerId===target.ownerId)return null;
 const d=range(s,observer.location,target.location);
 if(!Number.isFinite(d)||concealed(target)&&d!==0)return null;
 const r=fleetRanges(s,observer,rules);if(!r)return null;
 const kinds=new Set(s.units.filter(u=>u.taskForceId===target.id&&active(u)).map(u=>u.kind));
 const types=[];if(kinds.has('ship')&&d<=r.ships)types.push('ship');if(kinds.has('fighter')&&d<=r.fighters)types.push('fighter');
 return types.length?{location:copy(target.location),types}:null;
}
export function observeForPlayer(s,actor,target,rules){
 const types=new Set();let location=null;
 for(const f of s.taskForces.filter(f=>f.ownerId===actor)){const o=observeFleet(s,f,target,rules);if(o){location=o.location;for(const t of o.types)types.add(t);}}
 return location?{location,types:['ship','fighter'].filter(t=>types.has(t))}:null;
}
export function refreshContacts(s,rules){
 // Contacts are private to an observer side. IDs are allocated only upon
 // detection, independently of undiscovered fleets. Never recycle an ID.
 const old=s.contacts;
 for(const c of old)c.confirmed=false;
 for(const p of sorted(s.participants)){
  const prefix=p.id===s.ownerId?'alpha':'beta';
  let seq=old.filter(c=>c.ownerId===p.id).reduce((n,c)=>Math.max(n,Number(c.id.match(/^contact-(?:alpha|beta)-(\d+)$/)?.[1]??0)),0);
  for(const target of sorted(s.taskForces.filter(f=>f.ownerId!==p.id))){
   const o=observeForPlayer(s,p.id,target,rules);if(!o)continue;
   let c=old.find(c=>c.ownerId===p.id&&c.taskForceId===target.id);
   if(!c){c={id:'contact-'+prefix+'-'+(++seq),ownerId:p.id,taskForceId:target.id,firstSeen:s.pulse};old.push(c);}
   Object.assign(c,o,{confirmed:true,lastSeen:s.pulse});
  }
 }
 s.contacts=sorted(old);
}
export function pursuitObservation(s,f,target,order,rules){
 const last=s.contacts.find(c=>c.ownerId===f.ownerId&&c.taskForceId===order.targetId)?.location??order.targetLocation;
 if(!target)return {location:last,shadowRange:0};
 const own=observeFleet(s,f,target,rules);
 const shared=own??observeForPlayer(s,f.ownerId,target,rules);
 if(s.definition.visibility==='open'){
  // Open movement reveals counters, not hidden sensor/mission data.
  // Shadow can hold only when this fleet actually has sensor contact.
  return {location:copy(target.location),shadowRange:own?fleetRanges(s,f,rules).ships:0};
 }
 return {location:shared?.location??last,shadowRange:own?fleetRanges(s,f,rules).ships:0};
}
