import {defineConfig} from 'vite';
import {readFileSync} from 'node:fs';
import {buildInfo} from './scripts/build-info.mjs';
const {version}=JSON.parse(readFileSync(new URL('./release.json',import.meta.url),'utf8'));
export default defineConfig({define:{__B5W_BUILD__:JSON.stringify(buildInfo(version))}});
