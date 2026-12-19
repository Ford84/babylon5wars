// Presentation and request shaping. The server owns all strategic legality.
export const sections=['Overview','Map','Economy','Industry','Diplomacy','Research','Colonies','Records'];
export const label=s=>String(s??'').replace(/[-_]/g,' ').replace(/\b\w/g,x=>x.toUpperCase());
export const commandId=()=>crypto.randomUUID();
export const commandPath=(id,area)=>'/grand-campaigns/'+encodeURIComponent(id)+'/'+area;
export function hexPositions(geography){
 const systems=geography?.systems??[];
 return systems.filter(s=>Number.isFinite(s.q)&&Number.isFinite(s.r)).map(s=>({
  ...s,x:Math.sqrt(3)*(s.q+s.r/2),y:1.5*s.r
 }));
}
export function mapBounds(points){
 if(!points.length)return '-2 -2 4 4';
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const x=Math.min(...xs)-1.6,y=Math.min(...ys)-1.6;
 return [x,y,Math.max(...xs)-x+1.6,Math.max(...ys)-y+1.6].join(' ');
}
export function gateSegments(geography,points){
 const systems=new Map(points.map(p=>[p.id,p]));
 const gates=new Map((geography?.gates??[]).map(g=>[g.id,systems.get(g.systemId)]));
 return (geography?.lanes??[]).flatMap(l=>{
  const a=gates.get(l.a),b=gates.get(l.b);return a&&b?[{id:l.id,a,b}]:[];
 });
}
export function turnSignal(view,type,id){
 if(!view?.turnBoard||!['ready','reopen'].includes(type))throw Error('Turn controls unavailable');
 return {id,type,turn:view.turnBoard.turn};
}
export function ownedSystems(view){return (view?.systems??[]).filter(s=>s.ownerEmpireId===view.empireId);}
export function optionRows(items,name='name'){
 return (items??[]).map(x=>({value:x.id,label:x[name]??x.id}));
}

export function parseUnitMap(text){
 const pairs=String(text??'').split(',').map(x=>x.trim()).map(x=>x.split('=').map(y=>y.trim()));
 const key=x=>/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x??'');
 if(!pairs.length||pairs.some(p=>p.length!==2||!p.every(key))||
  new Set(pairs.map(p=>p[0])).size!==pairs.length||new Set(pairs.map(p=>p[1])).size!==pairs.length)
  throw Error('Enter unique mappings as strategic-id=tactical-id, separated by commas.');
 return pairs.map(([unitId,tacticalUnitId])=>({unitId,tacticalUnitId}));
}
