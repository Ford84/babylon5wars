// Run ordinary regression tests without designer-specific compatibility test entry points.
import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const excluded=new Set(readdirSync(new URL('../modules/starship-designer/tests/',import.meta.url)).filter(n=>n.endsWith('.test.mjs')));
const files=readdirSync(new URL('../tests/',import.meta.url)).filter(n=>n.endsWith('.test.mjs')&&!excluded.has(n)).map(n=>'tests/'+n);
const r=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});process.exitCode=r.status??1;
