import React,{useEffect,useMemo,useState} from 'react';
import Map3D from './Map3D.jsx';
import {readApiResponse} from './api-response.mjs';
import {MAP_VISUAL_FIELDS,MAP_VISUAL_KINDS,defaultMapVisualSettings,readMapVisualSettings,mapVisualPath} from '../shared/map-visual-settings.mjs';
import {MAP_ENVIRONMENTS} from '../shared/map-environment.mjs';
import {battlefieldSettings} from '../shared/terrain-editor.mjs';
const ships=[{id:'preview-a',label:'Preview Vorchan',q:9,r:15,facing:0,owner_id:'preview',public_state:{}},{id:'preview-b',label:'Preview Vorchan',q:11,r:15,facing:3,owner_id:'preview',public_state:{}}];
const request=(path,token='',method='GET',body)=>fetch('/api'+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})}).then(readApiResponse);
export default function HyperspaceCalibration(){
 const [kind,setKind]=useState(()=>{const value=new URLSearchParams(window.location.search).get('map');return MAP_VISUAL_KINDS.includes(value)?value:'hyperspace';});
 const switchKind=value=>{setKind(value);const url=new URL(window.location.href);url.searchParams.set('map',value);window.history.replaceState(null,'',url);};
 return <main style={{maxWidth:1450,margin:'auto'}}><header><div><small>VISUAL CALIBRATION</small><h1>Map Effect Editors</h1></div><a href="/">Return To Game</a></header>
 <nav aria-label="Map editors" style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:16}}>{MAP_VISUAL_KINDS.map(k=><button type="button" key={k} aria-pressed={kind===k} className={kind===k?'':'secondary'} onClick={()=>switchKind(k)}>{MAP_ENVIRONMENTS[k].label}</button>)}</nav>
 <MapCalibration key={kind} kind={kind}/></main>;
}
function MapCalibration({kind}){
 const label=MAP_ENVIRONMENTS[kind].label,defaults=useMemo(()=>defaultMapVisualSettings(kind),[kind]);
 const terrainHazards=useMemo(()=>battlefieldSettings(kind,'standard').terrainHazards,[kind]);
 const [token,setToken]=useState(()=>sessionStorage.getItem('b5w_token')||''),[name,setName]=useState(''),[password,setPassword]=useState('');
 const [published,setPublished]=useState(null),[draft,setDraft]=useState({...defaults}),[access,setAccess]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[selected,setSelected]=useState('preview-a'),[graphicsError,setGraphicsError]=useState(false),[showShips,setShowShips]=useState(true);
 const apply=value=>{setPublished(value);setDraft(readMapVisualSettings(kind,value.settings));};
 useEffect(()=>{let live=true;setAccess(null);setError('');request(mapVisualPath(kind)).then(v=>{if(live)apply(v);}).catch(e=>{if(live)setError(e.message);});if(token)request(mapVisualPath(kind,true),token).then(v=>{if(live)setAccess(v);}).catch(e=>{if(live){setError(e.message);if(e.status===401){sessionStorage.removeItem('b5w_token');setToken('');}}});return()=>{live=false;};},[token]);
 const login=async e=>{e.preventDefault();setBusy(true);setError('');try{const v=await request('/login','','POST',{name,password});sessionStorage.setItem('b5w_token',v.token);setToken(v.token);setPassword('');}catch(e){setError(e.message);}finally{setBusy(false);}};
 const reload=async()=>{setBusy(true);setError('');try{apply(await request(mapVisualPath(kind)));setNotice('Published settings loaded.');}catch(e){setError(e.message);}finally{setBusy(false);}};
 const publish=async()=>{if(!published||!access?.canEdit||!window.confirm('Publish '+label+' visuals to every player?'))return;setBusy(true);setError('');setNotice('');try{const v=await request(mapVisualPath(kind,true),token,'PUT',{settings:draft,expectedRevision:published.revision});apply(v);setNotice('Published globally · revision '+v.revision+'.');}catch(e){setError(e.message);}finally{setBusy(false);}};
 return <section aria-label={label+' editor'}>
 <h2>{label} Effect Editor</h2><p>Preview changes privately using the real tactical renderer. Publishing updates only this map’s shared 3D visual settings; no battle data, 2D artwork or gameplay rules are changed.</p>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,340px),1fr))',gap:16,alignItems:'start'}}>
 <section className="panel"><h2>Live Tactical Preview</h2><label><input type="checkbox" checked={showShips} onChange={e=>setShowShips(e.target.checked)}/> Show Preview Ships</label>
 {graphicsError?<p role="alert">WebGL unavailable. Reload on a device supporting 3D graphics.</p>:<Map3D ships={showShips?ships:[]} selected={selected} setSelected={setSelected} environment={kind} preset="standard" terrainHazards={terrainHazards} tacticalGraphics="balanced" mapVisualSettings={draft} onGraphicsUnavailable={()=>setGraphicsError(true)}/>}</section>
 <section className="panel"><h2>Effect Settings</h2><p className="hint">{kind==='hyperspace'?'Cloud Scale controls the frequency of the flowing sheets; Turbulence bends the folds, Cloud Density fills the dark recesses, and Filament Glow highlights the ridges.':kind.startsWith('black-hole')?'Adjust the starfield, disc, photon ring and particles. Gravity and the size of the event horizon are unchanged.':'Adjust the background lighting and colours. Animated maps also provide cloud and motion settings.'}</p><p>Published revision: {published?.revision??'Loading…'}</p>
 <fieldset disabled={busy||!published}>{Object.entries(MAP_VISUAL_FIELDS[kind]).map(([key,f])=><label key={key} style={{display:'grid',gridTemplateColumns:'1fr 3.5em',gap:6,marginBottom:10}}>{f.label}<output>{draft[key].toFixed(2)}</output><input style={{gridColumn:'1/-1',width:'100%'}} type="range" min={f.min} max={f.max} step={f.step} value={draft[key]} onChange={e=>{setDraft(old=>({...old,[key]:Number(e.target.value)}));setNotice('');}}/></label>)}</fieldset>
 <div className="actions"><button type="button" disabled={busy||!published} onClick={()=>setDraft({...defaults})}>Restore Default Settings</button><button type="button" disabled={busy} onClick={reload}>Reload Published Settings</button><button type="button" disabled={busy||!published||!access?.canEdit||JSON.stringify(draft)===JSON.stringify(published.settings)} onClick={publish}>Publish To All Players</button></div>
 {!token?<form onSubmit={login}><h3>Publisher Sign In</h3><label>Player Name<input value={name} onChange={e=>setName(e.target.value)} required autoComplete="username"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label><button disabled={busy}>Sign In</button></form>:access&&!access.canEdit?<p>Preview only. The Cloudflare operator must grant your account publishing access by setting HYPERSPACE_EDITOR_USER_IDS to your account ID: <code>{access.userId}</code></p>:access?.canEdit?<p>Publishing access confirmed.</p>:null}
 {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status">{notice}</p>}
 </section></div></section>;
}
