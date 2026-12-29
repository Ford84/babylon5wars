import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('source-backed SCS catalogue and placement checks',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 execFileSync('python3',['-m','unittest','discover','-s','tests/scs-catalogue'],{cwd:root,stdio:'pipe'});
});
