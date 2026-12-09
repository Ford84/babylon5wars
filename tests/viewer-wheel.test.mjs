import test from 'node:test';
import assert from 'node:assert/strict';
import {viewerWheelFactor,installViewerWheel} from '../src/viewer-wheel.mjs';
test('plain trackpad and wheel gestures are not camera zoom',()=>{
 for(const e of [{deltaY:120},{deltaX:120},{shiftKey:true,deltaY:0,deltaX:0},{shiftKey:true,ctrlKey:true,deltaY:120},{shiftKey:true,metaKey:true,deltaY:120},{shiftKey:true,altKey:true,deltaY:120}])assert.equal(viewerWheelFactor(e),null);
});
test('Shift zoom works with vertical or horizontal wheel deltas',()=>{
 assert.equal(viewerWheelFactor({shiftKey:true,deltaY:-120}),1.15);
 assert.equal(viewerWheelFactor({shiftKey:true,deltaY:0,deltaX:120}),1/1.15);
});
test('native viewer wheel interception preserves ordinary default action and is removable',()=>{
 const canvas=new EventTarget(),factors=[];let active=true,nativeCalls=0;
 const remove=installViewerWheel(canvas,f=>factors.push(f),{blockNativeWheel:true,isActive:()=>active});
 canvas.addEventListener('wheel',e=>{nativeCalls++;e.preventDefault();});
 const dispatch=(props={},cancelable=true)=>{const e=Object.assign(new Event('wheel',{cancelable}),props);canvas.dispatchEvent(e);return e.defaultPrevented;};
 assert.equal(dispatch({deltaY:120}),false);
 assert.equal(nativeCalls,0);assert.deepEqual(factors,[]);
 assert.equal(dispatch({shiftKey:true,deltaY:-120}),true);assert.deepEqual(factors,[1.15]);
 assert.equal(dispatch({shiftKey:true,deltaY:120},false),false);assert.deepEqual(factors,[1.15]);
 active=false;assert.equal(dispatch({shiftKey:true,deltaY:120}),false);
 remove();assert.equal(dispatch({deltaY:120}),true);assert.equal(nativeCalls,1);
});
