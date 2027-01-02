import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('SCS import outlines mapped fonts at source positions', () => {
  execFileSync('python3', ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_scs_import_fonts.py'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)), stdio: 'pipe'
  });
});
