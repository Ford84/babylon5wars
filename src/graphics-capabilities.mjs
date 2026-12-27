export function readGraphicsCapabilities(gl,device={},screen={}){
 const get=name=>{try{const v=gl.getParameter(gl[name]);return ArrayBuffer.isView(v)?Array.from(v):v;}catch{return null;}};
 let extensions=[];try{extensions=gl.getSupportedExtensions()??[];}catch{}
 return {userAgent:device.userAgent??null,platform:device.platform??null,touchPoints:device.maxTouchPoints??null,deviceMemory:device.deviceMemory??null,screen:{width:screen.width??null,height:screen.height??null,pixelRatio:screen.pixelRatio??null},version:get('VERSION'),maxTextureSize:get('MAX_TEXTURE_SIZE'),maxCubeMapTextureSize:get('MAX_CUBE_MAP_TEXTURE_SIZE'),maxRenderbufferSize:get('MAX_RENDERBUFFER_SIZE'),maxViewportDims:get('MAX_VIEWPORT_DIMS'),maxSamples:get('MAX_SAMPLES'),maxTextureUnits:get('MAX_TEXTURE_IMAGE_UNITS'),compressedTextureExtensions:extensions.filter(e=>/compressed_texture/i.test(e)),drawingBuffer:{width:gl.drawingBufferWidth,height:gl.drawingBufferHeight}};
}
const key='b5w_graphics_capabilities_v1';let latest=null;
try{latest=JSON.parse(globalThis.localStorage?.getItem(key)||'null');}catch{}
export function captureGraphicsCapabilities(gl){try{latest={...readGraphicsCapabilities(gl,globalThis.navigator,{width:globalThis.screen?.width,height:globalThis.screen?.height,pixelRatio:globalThis.devicePixelRatio}),capturedAt:new Date().toISOString(),decompressionStream:typeof globalThis.DecompressionStream==='function',imageBitmap:typeof globalThis.createImageBitmap==='function'};globalThis.localStorage?.setItem(key,JSON.stringify(latest));}catch{}}
export function graphicsCapabilitiesSnapshot(){return latest;}
