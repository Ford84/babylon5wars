import React,{useMemo,useRef,useState} from 'react';
import {buildScsLayout,changeLayoutOverride,exportScsSvg,exportScsGeometry,trackLabel} from '../shared/scs-design-layout.mjs';
const cp=s=>String(s??'').replaceAll('_',' ').replaceAll('-',' ');
const clamp=(n,lo,hi)=>Math.min(Math.max(lo,hi),Math.max(lo,n));
const rounded=n=>Math.round(n*100)/100;
const colour={forward:'#7ab6d8',aft:'#bb9ad8',port:'#83c8a8',starboard:'#e2bd77',primary:'#aab9d2'};
function download(text,type,name){
 const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function GraphicalScsDesigner({design,base,draft,selection,onSelect,onLayout,onEdit,onRemove,onInventory}){
 const svg=useRef(null),dragRef=useRef(null);
 const [preview,setPreview]=useState(null),[labels,setLabels]=useState(true),[ghost,setGhost]=useState(false),[zoom,setZoom]=useState(1),[error,setError]=useState('');
 const overrides=draft.layout??[];
 const result=useMemo(()=>{try{return {layout:buildScsLayout(design,base,overrides)}}catch(e){return {error:e.message}}},[design,base,overrides]);
 const layout=result.layout;
 if(!layout)return <section className="panel"><h3>Graphical SCS</h3><p role="alert" className="error">{result.error}</p><button onClick={onInventory}>Return To System Inventory</button></section>;
 const current=layout.tracks.find(t=>t.id===selection),system=design.scs.systems.find(s=>s.id===selection);
 const affected=new Set(layout.issues.flatMap(i=>i.ids));
 const filename=draft.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60)||'starship';
 const position=(t,x,y)=>{
  const w=t.placement?t.placement[2]-t.placement[0]:0,h=t.placement?t.placement[3]-t.placement[1]:0;
  return {x:rounded(clamp(x,0,612-w)),y:rounded(clamp(y,0,792-h))};
 };
 const commit=(t,x,y,columns)=>{
  try{
   const p=position(t,x,y);
   const next=changeLayoutOverride(overrides,t.id,{...p,...(columns!=null?{columns}:{})});
   buildScsLayout(design,base,next);onLayout(next);setError('');
  }catch(e){setError(e.message);}
 };
 function localPoint(e){const node=svg.current,m=node?.getScreenCTM();if(!m)return null;const p=node.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(m.inverse());}
 function start(e,t){
  if(e.button!==0||!t.placement)return;
  const p=localPoint(e);if(!p)return;
  e.preventDefault();onSelect(t.id);svg.current.setPointerCapture(e.pointerId);
  dragRef.current={id:t.id,pointer:e.pointerId,sx:p.x,sy:p.y,x:t.placement[0],y:t.placement[1],track:t};setPreview({id:t.id,dx:0,dy:0});
 }
 function move(e){
  const d=dragRef.current;if(!d||d.pointer!==e.pointerId)return;const p=localPoint(e);if(!p)return;
  const next=position(d.track,d.x+p.x-d.sx,d.y+p.y-d.sy);
  setPreview({id:d.id,dx:next.x-d.x,dy:next.y-d.y});
 }
 function end(e,commitMove){
  const d=dragRef.current;if(!d||d.pointer!==e.pointerId)return;
  const p=localPoint(e);dragRef.current=null;setPreview(null);
  if(svg.current.hasPointerCapture(e.pointerId))svg.current.releasePointerCapture(e.pointerId);
  if(commitMove&&p&&(Math.abs(p.x-d.sx)>.1||Math.abs(p.y-d.sy)>.1))commit(d.track,d.x+p.x-d.sx,d.y+p.y-d.sy);
 }
 const nudge=(dx,dy)=>{if(current?.placement)commit(current,current.placement[0]+dx,current.placement[1]+dy);};
 const numeric=(label,value,min,max,action)=><label className="sd-field">{label}<input type="number" aria-label={label} min={min} max={max} step="1" value={value} onChange={e=>{const v=e.target.valueAsNumber;if(Number.isFinite(v)&&v>=min&&v<=max)action(v)}}/></label>;
 const origin=current?.placement??[12,24];
 return <section className="panel sd-graphical" aria-label="Graphical SCS Editor">
  <div className="sectionhead"><div><h3>Graphical Starship Control Sheet</h3><p>Editable Damage Tracks · Original PDF Point Coordinates · Draft Only</p></div><button className="secondary" onClick={onInventory}>Weapons And Systems</button></div>
  <div className="sd-metrics"><span>{layout.systemCount} Systems</span><span>{layout.placedBoxes} / {layout.totalBoxes} Boxes Placed</span><span className={layout.geometryComplete?'success':'error'}>{layout.geometryComplete?'Track Geometry Clear':layout.issues.length+' Geometry Issues'}</span></div>
  <div className="sd-actions">
   <label className="sd-check"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/> System Labels</label>
   <label className="sd-check"><input type="checkbox" checked={ghost} onChange={e=>setGhost(e.target.checked)}/> Original Reference Overlay</label>
   <label className="sd-field">Zoom<select aria-label="SCS Zoom" value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[1,1.5,2].map(n=><option key={n} value={n}>{n*100}%</option>)}</select></label>
   <button className="secondary" onClick={()=>download(exportScsSvg(layout,design),'image/svg+xml',filename+'-draft.svg')}>Export Draft SVG</button>
   <button className="secondary" onClick={()=>download(JSON.stringify({...exportScsGeometry(layout,design),referenceId:base.id},null,2),'application/json',filename+'-geometry.json')}>Export Geometry JSON</button>
   <button className="secondary" disabled={!overrides.length} onClick={()=>{if(window.confirm('Reset all manual track positions and arrangements?'))onLayout([])}}>Reset Layout</button>
  </div>
  <p className="hint">Drag A Track To Move It. The Original Overlay Is A Guide Only And Is Not Included In Exports. Red Tracks Need Layout Review.</p>
  <div className="sd-sheet-scroll">
   <svg ref={svg} aria-label="Editable Damage Track Canvas" className="sd-sheet-canvas" viewBox="0 0 612 792" style={{width:(zoom*100)+'%'}} onPointerMove={move} onPointerUp={e=>end(e,true)} onPointerCancel={e=>end(e,false)} onLostPointerCapture={()=>{dragRef.current=null;setPreview(null)}}>
    <rect x="0" y="0" width="612" height="792" fill="#0a1525"/>
    {ghost&&/^\/images\/[a-z0-9-]+-schematic\.svg$/.test(base.scsImage??'')&&<image href={base.scsImage} x="0" y="0" width="612" height="792" opacity=".26" pointerEvents="none"/>}
    {layout.tracks.filter(t=>t.boxes).map(t=>{
     const [x,y,right,bottom]=t.placement,selected=t.id===selection,p=preview?.id===t.id?preview:null;
     const stroke=affected.has(t.id)?'#ff8f86':colour[t.section]??'#aab9d2';
     return <g key={t.id} data-system-id={t.id} data-x={x} data-y={y} tabIndex={0} role="button" aria-label={'Select '+t.label} aria-pressed={selected} transform={p?'translate('+p.dx+' '+p.dy+')':undefined} onPointerDown={e=>start(e,t)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(t.id)}else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();onSelect(t.id);const step=e.shiftKey?10:1;commit(t,x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0));}}}>
      <title>{trackLabel(t)}</title>
      <rect x={x-1.5} y={y-1.5} width={right-x+3} height={bottom-y+3} fill={selected?'#284a68':'transparent'} stroke={selected?'#fff':'none'} strokeWidth=".9"/>
      {t.boxes.map((b,i)=><rect key={i} data-damage-box="" x={b.rect[0]} y={b.rect[1]} width={b.rect[2]-b.rect[0]} height={b.rect[3]-b.rect[1]} fill={selected?'#192c44':'#0e1d30'} stroke={stroke} strokeWidth=".65"/>)}
      {(labels||selected)&&<text x={x} y={Math.max(5,y-2)} fontSize="5.5" fill={selected?'white':stroke} pointerEvents="none">{trackLabel(t)}</text>}
     </g>
    })}
   </svg>
  </div>
  <div className="sd-graph-inspector">
   <label className="sd-field">Selected Track<select aria-label="Selected Track" value={current?.id??''} onChange={e=>onSelect(e.target.value)}><option value="">Choose A Track</option>{layout.tracks.map(t=><option key={t.id} value={t.id}>{t.label} · {cp(t.section)}{!t.boxes?' (Unplaced)':''}</option>)}</select></label>
   {current&&system&&<>
    <div className="sd-fields">
     {numeric('Track X',origin[0],0,612,v=>commit(current,v,origin[1]))}
     {numeric('Track Y',origin[1],0,792,v=>commit(current,origin[0],v))}
     {numeric('Track Columns',current.columns,1,40,v=>commit(current,origin[0],origin[1],Math.trunc(v)))}
     {numeric('Track Armour',system.armour,0,20,v=>{if(Number.isInteger(v))onEdit(system.id,'armour',v)})}
     {numeric('Track Damage Boxes',system.boxes,1,400,v=>{if(Number.isInteger(v))onEdit(system.id,'boxes',v)})}
     {['sensor','engine','thruster'].includes(system.kind)&&numeric('Track Rating',system.iconValue??system.sensorStrength??design.sensorStrength,1,40,v=>{if(Number.isInteger(v))onEdit(system.id,'iconValue',v)})}
    </div>
    <div className="sd-actions">
     {!current.placement?<button onClick={()=>commit(current,12,24)}>Place Selected Track</button>:<><button className="secondary" aria-label="Move Track Left" onClick={()=>nudge(-5,0)}>←</button><button className="secondary" aria-label="Move Track Right" onClick={()=>nudge(5,0)}>→</button><button className="secondary" aria-label="Move Track Up" onClick={()=>nudge(0,-5)}>↑</button><button className="secondary" aria-label="Move Track Down" onClick={()=>nudge(0,5)}>↓</button></>}
     <button className="secondary" disabled={!overrides.some(p=>p.id===current.id)} onClick={()=>onLayout(overrides.filter(p=>p.id!==current.id))}>Reset Track Position</button>
     {!['engine','sensor','reactor','command','hangar','structure'].includes(system.kind)&&<button className="secondary" onClick={()=>onRemove(system.id)}>Remove Selected System</button>}
    </div>
    <p>Track Source: {cp(current.origin)} · Section: {cp(current.section)} · Changes Are Not Gameplay Approval.</p>
   </>}
  </div>
  {error&&<p role="alert" className="error">{error}</p>}
  {layout.issues.length>0&&<details open><summary>Geometry Review ({layout.issues.length})</summary>{layout.issues.map((i,n)=><div key={n} className="sd-line"><span>{cp(i.code)} · {i.ids.join(', ')}</span><button className="secondary" onClick={()=>onSelect(i.ids[0])}>Inspect</button></div>)}</details>}
  <p className="hint">Geometry Validation Checks Track Counts, Page Bounds And Overlapping Damage Squares. It Does Not Validate Label Collisions, Physical Hull Fit, Firing Arcs, Hit Charts Or Reactor Balance.</p>
 </section>;
}
