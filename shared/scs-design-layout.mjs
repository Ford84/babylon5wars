// Pure, non-authoritative SCS geometry. Uses original PDF point coordinates.
export const SCS_PAGE=Object.freeze({width:612,height:792});
const CELL=6.75,EPS=.05;
const fail=s=>{throw new RangeError(s)};
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const round=n=>Math.round(n*100)/100;
const rectValid=r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[2]>r[0]&&r[3]>r[1];
const rects=s=>Array.isArray(s?.damageBoxes)&&s.damageBoxes.length===s.boxes&&s.damageBoxes.every(b=>rectValid(b.rect))?s.damageBoxes:null;
const bounds=rs=>[Math.min(...rs.map(r=>r[0])),Math.min(...rs.map(r=>r[1])),Math.max(...rs.map(r=>r[2])),Math.max(...rs.map(r=>r[3]))];
const intersects=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>EPS&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>EPS;
const inside=r=>r[0]>=-EPS&&r[1]>=-EPS&&r[2]<=SCS_PAGE.width+EPS&&r[3]<=SCS_PAGE.height+EPS;
export function validateLayoutOverrides(systems,overrides=[]){
 if(!Array.isArray(overrides)||overrides.length>systems.length)fail('Invalid SCS layout overrides');
 const ids=new Set(systems.map(s=>s.id)),seen=new Set();
 for(const p of overrides){
  if(!p||typeof p.id!=='string'||!ids.has(p.id)||seen.has(p.id))fail('Unknown or duplicate layout system');
  if(!finite(p.x,0,SCS_PAGE.width)||!finite(p.y,0,SCS_PAGE.height))fail('Invalid SCS position');
  if(p.columns!=null&&(!Number.isSafeInteger(p.columns)||p.columns<1||p.columns>40))fail('Invalid SCS columns');
  seen.add(p.id);
 }
 return overrides;
}
function generated(s,x,y,columns,size=CELL){
 return Array.from({length:s.boxes},(_,i)=>{
  const l=round(x+i%columns*size),t=round(y+Math.floor(i/columns)*size);
  return {id:s.id+':'+(i+1),rect:[l,t,round(l+size),round(t+size)]};
 });
}
function translated(boxes,x,y){
 const [l,t]=bounds(boxes.map(b=>b.rect));
 return boxes.map(b=>({id:b.id,rect:b.rect.map((v,i)=>round(v+(i%2===0?x-l:y-t)))}));
}
const cols=(s,original)=>{const rows=(original?.rows??[]).filter(n=>Number.isSafeInteger(n)&&n>0);return Math.min(s.boxes,40,rows.length?Math.max(...rows):6);};
function makeTrack(s,original,override){
 const current=rects(s),source=rects(original),geometry=current??(source?.length===s.boxes?source:null);
 const sourceBounds=source?bounds(source.map(b=>b.rect)):null;
 const x=override?.x??sourceBounds?.[0],y=override?.y??sourceBounds?.[1],columns=override?.columns??cols(s,original);
 let boxes=null,origin='generated';
 if(geometry&&override?.columns==null){
  boxes=override?translated(geometry,x,y):geometry.map(b=>({id:b.id,rect:[...b.rect]}));
  origin=override?'translated':'source';
 }else if(x!=null&&y!=null)boxes=generated(s,x,y,columns);
 return {id:s.id,kind:s.kind,section:s.section,armour:s.armour,rating:s.iconValue??s.sensorStrength??null,label:s.displayName??s.id.replaceAll('_',' '),count:s.boxes,columns,origin,boxes,placement:boxes?bounds(boxes.map(b=>b.rect)):null};
}
export function buildScsLayout(design,base,overrides=[]){
 const systems=design?.scs?.systems;
 if(!Array.isArray(systems)||!systems.length||systems.length>500)fail('Invalid SCS system inventory');
 const total=systems.reduce((n,s)=>{if(!Number.isSafeInteger(s.boxes)||s.boxes<1||s.boxes>400)fail('Invalid system damage capacity');return n+s.boxes},0);
 if(total>4000)fail('Draft exceeds 4,000 damage boxes; divide design into review sheets');
 validateLayoutOverrides(systems,overrides);
 const previous=new Map((base?.scs?.systems??[]).map(s=>[s.id,s])),positions=new Map(overrides.map(p=>[p.id,p]));
 const tracks=systems.map(s=>makeTrack(s,previous.get(s.id),positions.get(s.id)));
 const occupied=tracks.filter(t=>t.placement).map(t=>t.placement);
 // Deterministic free-space placement for new tracks, preserving all source positions.
 for(const t of tracks.filter(t=>!t.boxes)){
  const width=t.columns*CELL,height=Math.ceil(t.count/t.columns)*CELL;
  let found=null;
  for(let y=24;y+height<=SCS_PAGE.height-10&&!found;y+=12)for(let x=12;x+width<=SCS_PAGE.width-10;x+=12){
   const r=[x,y,x+width,y+height];
   if(!occupied.some(o=>intersects([r[0]-3,r[1]-9,r[2]+3,r[3]+3],o))){found=r;break;}
  }
  if(found){t.boxes=generated({id:t.id,boxes:t.count},found[0],found[1],t.columns);t.placement=bounds(t.boxes.map(b=>b.rect));occupied.push(t.placement);}
 }
 const issues=[],duplicates=new Set(),buckets=new Map();
 for(const t of tracks){
  if(!t.boxes){issues.push({code:'unplaced',ids:[t.id]});continue;}
  if(t.boxes.some(b=>!inside(b.rect)))issues.push({code:'outside-page',ids:[t.id]});
  for(const b of t.boxes){
   const r=b.rect,near=new Set(),keys=[];
   for(let x=Math.floor(r[0]/24);x<=Math.floor(r[2]/24);x++)for(let y=Math.floor(r[1]/24);y<=Math.floor(r[3]/24);y++){
    const k=x+':'+y;keys.push(k);for(const a of buckets.get(k)??[])near.add(a);
   }
   for(const a of near)if(intersects(r,a.rect)){
    const ids=[...new Set([a.id,t.id])].sort(),key=JSON.stringify(ids);
    if(!duplicates.has(key)){duplicates.add(key);issues.push({code:'overlapping-tracks',ids});}
   }
   const cell={id:t.id,rect:r};
   for(const k of keys){if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(cell);}
  }
 }
 const placed=tracks.reduce((n,t)=>n+(t.boxes?.length??0),0);
 return {width:SCS_PAGE.width,height:SCS_PAGE.height,tracks,issues,systemCount:tracks.length,totalBoxes:total,placedBoxes:placed,geometryComplete:issues.length===0&&placed===total,approved:false};
}
export function changeLayoutOverride(overrides,id,patch){
 const existing=overrides.find(p=>p.id===id);
 return [...overrides.filter(p=>p.id!==id),{...existing,...patch,id}];
}
export function geometryRows(boxes){
 const rows=new Map();
 for(const b of boxes){const y=b.rect[1];rows.set(y,(rows.get(y)??0)+1);}
 return [...rows.entries()].sort((a,b)=>a[0]-b[0]).map(([,n])=>n);
}
// Machine-readable, editable geometry separate from the playable SCS registry.
export function exportScsGeometry(layout,design){
 return {schemaVersion:1,kind:'scs-layout-draft',name:design.name,referenceId:design.variantOf??null,coordinateSpace:'PDF points, top-left origin',page:{width:layout.width,height:layout.height},approved:false,geometryComplete:layout.geometryComplete,issues:layout.issues,systems:layout.tracks.map(t=>({id:t.id,kind:t.kind,section:t.section,armour:t.armour,boxes:t.count,iconValue:t.rating,rows:t.boxes?geometryRows(t.boxes):[],damageBoxes:t.boxes??[],verified:false}))};
}
const xml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function trackLabel(t){return t.label+' · A'+t.armour+(t.rating!=null?' · R'+t.rating:'')+' · '+t.count;}
export function exportScsSvg(layout,design){
 const marks=new Set(layout.issues.flatMap(i=>i.ids));
 const groups=layout.tracks.filter(t=>t.boxes).map(t=>{
  const [x,y]=t.placement;
  const label='<text x="'+x+'" y="'+round(Math.max(5,y-2))+'" font-size="5.5" fill="#161616">'+xml(trackLabel(t))+'</text>';
  const cells=t.boxes.map(({rect:[a,b,c,d]})=>'<rect x="'+a+'" y="'+b+'" width="'+round(c-a)+'" height="'+round(d-b)+'" fill="none" stroke="'+(marks.has(t.id)?'#b33':'#222')+'" stroke-width=".55"/>').join('');
  return '<g data-system-id="'+xml(t.id)+'">'+cells+label+'</g>';
 }).join('');
 return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 848" width="612" height="848"><title>'+xml(design.name)+' – draft SCS</title><rect width="612" height="848" fill="white"/><g font-family="sans-serif"><text x="12" y="20" font-size="14" font-weight="bold">'+xml(design.name)+'</text><text x="12" y="36" font-size="9">UNAPPROVED DESIGN STUDY · '+layout.placedBoxes+'/'+layout.totalBoxes+' damage boxes · '+layout.issues.length+' geometry issues</text><g transform="translate(0 50)">'+groups+'</g></g></svg>\n';
}
