import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import GrandCampaignScreen from '../../src/GrandCampaignScreen.jsx';
const api=async(path,method='GET',body)=>{
 const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const v=await r.json();if(!r.ok)throw Error(v.error??'Request failed');return v;
};
function App(){
 const [id,setId]=useState('');
 return <GrandCampaignScreen api={api} campaignId={id} setCampaignId={setId} onClose={()=>{}}/>;
}
createRoot(document.getElementById('root')).render(<App/>);
