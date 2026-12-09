import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import '../../src/style.css';
const units=[];
function Fixture(){const [selected,setSelected]=useState('');return <main><div style={{height:420}}>Content above battlefield</div><Map3D ships={units} selected={selected} setSelected={setSelected}/><div style={{height:1200}}>Content below battlefield</div></main>;}
createRoot(document.getElementById('root')).render(<Fixture/>);
