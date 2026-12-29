import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('fleet setup renders actual blast magazine capacity, special ammunition and points',async()=>{
 const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom'});
 try{
  const {default:FleetSetup}=await vite.ssrLoadModule('/src/FleetSetup.jsx');
  const detail={game:{host_id:'p1',mode:'multiplayer',map_preset:'standard'},members:[{user_id:'p1',role:'host',display_name:'Player'},{user_id:'p2',role:'player',display_name:'Other'}],ships:[{id:'s',owner_id:'p1',q:1,r:1,facing:0,public_state:{libraryId:'civilian-freedom-station-2258',blastLoadout:{w_33:{cluster:1}}}}]};
  const html=renderToStaticMarkup(React.createElement(FleetSetup,{detail,userId:'p1',busy:false,onSave:()=>{},onStart:()=>{}}));
  assert.match(html,/medium blast cannon w_33 · 19 basic · 8 CP/);
  assert.match(html,/penetrating/);assert.match(html,/cluster/);
 }finally{await vite.close();}
});
