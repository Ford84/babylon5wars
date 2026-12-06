// B5W 2E Rules Compendium printed p.93 (PDF p.94), Gravity Net; Kitchen Sink §8.8.2.
// Pure rule primitives. Only the server may provide verified hits, team IDs and geometry.
// Separate pre-declaration weapon movement phase must consume these primitives before activation.
const rank=Object.freeze({"fighter":0,"fighter-flight":0,"shuttle":0,"combat-flyer":0,"light_combat":1,"medium":2,"heavy_combat":3,"capital":4,"enormous":5,"base":5});
const directions=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
function coordinate(p){return !!p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r);}
function key(p){return p.q+','+p.r;}
function rankOf(unit){return rank[unit?.hullClass??unit?.class??unit?.kind];}
export function gravityNetEligible(source,target){
 if(!source?.id||!target?.id||source.id===target.id)return false;
 if(source.status&&['destroyed','escaped','withdrawn'].includes(source.status)||target.status&&['destroyed','escaped','withdrawn'].includes(target.status)||source.withdrawn||target.withdrawn||source.destroyed||target.destroyed)return false;
 if(target.stable===true||target.immobileBase===true)return false;
 const from=rankOf(source),to=rankOf(target);
 return Number.isInteger(from)&&Number.isInteger(to)&&to<=from;
}

export function gravityNetDistance({roll,hitCount=1,graviticDrive=false,magnetoGraviticDrive=false}){
 if(!Number.isInteger(roll)||roll<1||roll>6||!Number.isSafeInteger(hitCount)||hitCount<1)throw new RangeError('Invalid Gravity Net distance roll or hit count');
 return Math.max(0,Math.min(10,roll+hitCount-1-Number(graviticDrive||magnetoGraviticDrive)));
}

export function gravityNetReachable({target,hits,distance,contains,clearHex,arcAllows,visible}){
 if(!coordinate(target)||!Array.isArray(hits)||!hits.length||!Number.isInteger(distance)||distance<0||distance>10||[contains,clearHex,arcAllows,visible].some(f=>typeof f!=='function'))throw new RangeError('Gravity Net requires verified board, arc, LOS and collision geometry');
 if(!contains(target)||hits.some(h=>!gravityNetEligible(h.source,target)))throw new RangeError('Ineligible Gravity Net target');
 const start={q:target.q,r:target.r},seen=new Map([[key(start),{...start,path:[]}]]),queue=[seen.get(key(start))];
 for(let i=0;i<queue.length;i++){
  const here=queue[i];if(here.path.length>=distance)continue;
  for(const [dq,dr] of directions){
   const p={q:here.q+dq,r:here.r+dr};
   if(seen.has(key(p))||!contains(p)||!clearHex(p,target)||hits.some(h=>!arcAllows(h,p)||!visible(h,p)))continue;
   const entry={...p,path:[...here.path,p]};seen.set(key(p),entry);queue.push(entry);
  }
 }
 return queue;
}

export function gravityNetGroups(target,hits){
 if(!Array.isArray(hits))throw new RangeError('Invalid Gravity Net hit list');
 const ids=new Set(),groups=new Map();
 for(const h of hits){
  if(!h||h.targetId!==target.id||h.hit!==true||typeof h.mountId!=='string'||!h.mountId||!gravityNetEligible(h.source,target))throw new RangeError('Invalid successful Gravity Net attack');
  const id=JSON.stringify([h.source.id,h.mountId]);if(ids.has(id))throw new RangeError('Duplicate Gravity Net mount');ids.add(id);
  const team=h.teamId??h.source.owner_id;if(typeof team!=='string'||!team)throw new RangeError('Missing authoritative firing team');
  if(!groups.has(team))groups.set(team,[]);
  groups.get(team).push(h);
 }
 return [...groups].map(([teamId,hits])=>({teamId,hits}));
}

export function gravityNetContest(proposals,rolls={}){
 if(!Array.isArray(proposals)||!proposals.length||proposals.some(p=>typeof p.teamId!=='string'||!coordinate(p.destination))||new Set(proposals.map(p=>p.teamId)).size!==proposals.length)throw new RangeError('Invalid Gravity Net proposals');
 if(proposals.every(p=>key(p.destination)===key(proposals[0].destination)))return {destination:{q:proposals[0].destination.q,r:proposals[0].destination.r},winner:null,agreement:true};
 const ids=proposals.map(p=>p.teamId);
 if(Object.keys(rolls).some(id=>!ids.includes(id)))throw new RangeError('Invalid Gravity Net contestant');
 if(ids.some(id=>!Object.hasOwn(rolls,id)))return {pending:ids.filter(id=>!Object.hasOwn(rolls,id))};
 if(ids.some(id=>!Number.isInteger(rolls[id])||rolls[id]<1||rolls[id]>20))throw new RangeError('Invalid Gravity Net contest d20');
 const highest=Math.max(...ids.map(id=>rolls[id])),leaders=ids.filter(id=>rolls[id]===highest);
 if(leaders.length>1)return {tied:leaders};
 const winner=leaders[0],p=proposals.find(x=>x.teamId===winner);
 return {winner,destination:{q:p.destination.q,r:p.destination.r},agreement:false};
}

export function applyGravityNetPosition(unit,destination,allowed,turn){
 if(!Number.isSafeInteger(turn)||turn<1||!coordinate(unit)||!coordinate(destination)||!Array.isArray(allowed)||!allowed.some(p=>coordinate(p)&&key(p)===key(destination)))throw new RangeError('Invalid Gravity Net destination');
 if(unit.gravityNetTurn===turn)throw new RangeError('Target already affected by a Gravity Net this turn');
 // Only coordinates and the once-per-turn marker change. Update the authoritative
 // staged-movement coordinate mirrors without touching heading, thrust or turn delay.
 const out={...unit,q:destination.q,r:destination.r,gravityNetTurn:turn};
 if(unit.movement&&coordinate(unit.movement))out.movement={...unit.movement,q:out.q,r:out.r};
 if(unit.private_state?.trial?.movement?.state){
  const state=unit.private_state.trial.movement.state;
  out.private_state={...unit.private_state,trial:{...unit.private_state.trial,movement:{...unit.private_state.trial.movement,state:{...state,q:out.q,r:out.r}}}};
 }
 return out;
}
