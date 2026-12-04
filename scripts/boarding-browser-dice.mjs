// Test-only preload, never imported by Worker or client. Only explicitly queued
// Uint32 dice entropy is overridden; auth/session entropy stays cryptographic.
import {readFileSync,writeFileSync,unlinkSync,existsSync} from 'node:fs';
const path=process.env.B5W_BOARDING_DICE_FILE;
if(!path)throw Error('Local boarding acceptance requires a private dice queue');
const original=crypto.getRandomValues.bind(crypto);
Object.defineProperty(crypto,'getRandomValues',{configurable:true,value(buffer){
 if(buffer instanceof Uint32Array&&buffer.length===1&&existsSync(path)){
  const values=JSON.parse(readFileSync(path,'utf8'));
  if(!values.length)throw Error('Empty local dice queue');
  const value=values.shift();if(!Number.isInteger(value)||value<0||value>5_000)throw Error('Invalid local dice entropy');
  buffer[0]=value;
  if(values.length)writeFileSync(path,JSON.stringify(values));else unlinkSync(path);
  return buffer;
 }
 return original(buffer);
}});
