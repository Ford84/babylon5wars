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

export function supportsGpuTextures(renderer){
 return typeof Worker!=='undefined'&&typeof WebAssembly!=='undefined'&&[
 'WEBGL_compressed_texture_astc','WEBGL_compressed_texture_etc','WEBGL_compressed_texture_etc1','WEBGL_compressed_texture_s3tc','EXT_texture_compression_bptc','WEBGL_compressed_texture_pvrtc','WEBKIT_WEBGL_compressed_texture_pvrtc'
 ].some(name=>renderer.extensions.has(name));
}
