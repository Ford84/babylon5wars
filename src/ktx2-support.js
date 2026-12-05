// Local, version-matched Three.js transcoder. No third-party runtime CDN.
import {LoadingManager} from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import basisJs from 'three/addons/libs/basis/basis_transcoder.js?url';
import basisWasm from 'three/addons/libs/basis/basis_transcoder.wasm?url';
export function createKtx2Loader(renderer){
 const manager=new LoadingManager();
 manager.setURLModifier(url=>url.endsWith('/basis_transcoder.js')?basisJs:url.endsWith('/basis_transcoder.wasm')?basisWasm:url);
 return new KTX2Loader(manager).setTranscoderPath('/local-basis/').setWorkerLimit(2).detectSupport(renderer);
}
