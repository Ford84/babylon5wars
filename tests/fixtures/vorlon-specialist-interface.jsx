import React from 'react';
import {createRoot} from 'react-dom/client';
import BattleActions from '../../src/BattleActions.jsx';
import Map3D from '../../src/Map3D.jsx';
import '../../src/style.css';
const root=createRoot(document.getElementById('root'));
window.renderBattle=(detail,userId,key)=>{window.lastCommand=null;root.render(<main><BattleActions key={key} detail={detail} userId={userId} busy={false} repairDrafts={{}} adjustRepair={()=>{}} resetRepair={()=>{}} onOpenRepairSheet={()=>{}} send={c=>window.lastCommand=c}/></main>);};
window.renderMap=(ships)=>root.render(<Map3D ships={ships} selected={ships[0].id} setSelected={()=>{}} auditFighters auditTokens useTacticalModels={false} useGpuCompression={false} onRenderAudit={rows=>window.audit=rows}/>);
window.fixtureReady=true;
