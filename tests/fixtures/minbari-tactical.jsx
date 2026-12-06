import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import '../../src/style.css';
const standardIds=["minbari-leshath-v2-2e-sf","minbari-letann-v2-2e-sf2","minbari-morshin-v2-2e-sf","minbari-shantavi-v2-2e-sf","minbari-tigara-v2-2e-sf"];
const ids=new URLSearchParams(location.search).get('ship')==='minbari-rolentha-v2-2e-sf2'?['minbari-rolentha-v2-2e-sf2']:standardIds;
const base=ids.map((id,i)=>({id,label:id,owner_id:'p1',q:5+i*3,r:9,facing:0,speed:0,public_state:{libraryId:id}}));
function Fixture(){const [facing,setFacing]=useState(0),[selected,setSelected]=useState(ids[0]);return <><div style={{position:'fixed',top:0,left:0,zIndex:10000,background:'white',color:'black'}}>{Array.from({length:6},(_,i)=><button key={i} id={'face-'+i} onClick={()=>setFacing(i)}>{i}</button>)}</div><Map3D ships={base.map(u=>({...u,facing}))} selected={selected} setSelected={setSelected} useTacticalModels={false} useGpuCompression={false} onRenderAudit={rows=>window.audit=rows}/></>;}
createRoot(document.getElementById('root')).render(<Fixture/>);
