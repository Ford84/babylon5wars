import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NARN_NUMERIC_GLYPHS, restoreNarnNumericGlyphs} from '../scripts/narn-numeric-glyphs.mjs';

test('restores numeric glyphs without changing positioning or other fonts', () => {
  const input = '<text font-family="Engravers Gothic BT"><tspan x="12" y="9">U</tspan></text><text font-family="City"><tspan>U</tspan></text>';
  const expected = input.replace('y="9">U', 'y="9">5');
  assert.equal(restoreNarnNumericGlyphs(input, {U:'5'}), expected);
  assert.equal(restoreNarnNumericGlyphs(expected, {U:'5'}), expected);
});
for (const [file, mapping] of Object.entries(NARN_NUMERIC_GLYPHS)) {
  test('source numeric glyphs are restored in ' + file, () => {
    const svg = readFileSync(new URL('../public/images/' + file, import.meta.url), 'utf8');
    assert.ok(svg.includes('font-family="Engravers Gothic BT"'));
    assert.equal(restoreNarnNumericGlyphs(svg, mapping), svg, 'Unrestored source glyphs');
  });
}
