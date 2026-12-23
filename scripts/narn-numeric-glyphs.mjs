// Source-specific character codes from the original Narn PDFs' Engravers Gothic BT text traces.
// The original PDFs render these codes as digits. Each mapping was checked against
// the source glyphs. Paired early/pulse sheets share the same numeric text runs.
export const NARN_NUMERIC_GLYPHS = {
  "narn-tlacran-live.svg": {
    "R": "2",
    "T": "4",
    "S": "3",
    "Q": "1",
    "U": "5"
  },
  "narn-tlos-live.svg": {
    "U": "5",
    "T": "4",
    "R": "2",
    "X": "8",
    "S": "3",
    "V": "6",
    "Q": "1"
  },
  "narn-privateer-lkarus-live.svg": {
    "R": "2",
    "T": "4",
    "U": "5",
    "S": "3"
  },
  "narn-lkarus-live.svg": {
    "U": "5",
    "T": "4",
    "Q": "1",
    "R": "2",
    "V": "6",
    "S": "3"
  },
  "narn-privateer-lshon-live.svg": {
    "R": "2",
    "S": "3",
    "T": "4",
    "Q": "1"
  },
  "narn-privateer-lshon-pulse-live.svg": {
    "R": "2",
    "S": "3",
    "T": "4",
    "Q": "1"
  },
  "narn-dagkur-live.svg": {
    "U": "5",
    "T": "4",
    "Q": "1",
    "P": "0",
    "V": "6",
    "R": "2",
    "S": "3"
  },
  "narn-privateer-tlaca-live.svg": {
    "T": "4",
    "S": "3",
    "R": "2",
    "Q": "1",
    "V": "6"
  },
  "narn-privateer-lkarus-early-live.svg": {
    "R": "2",
    "T": "4",
    "U": "5",
    "S": "3"
  },
  "narn-privateer-tlaca-early-live.svg": {
    "T": "4",
    "S": "3",
    "R": "2",
    "Q": "1",
    "V": "6"
  },
  "narn-tlacran-early-live.svg": {
    "R": "2",
    "T": "4",
    "S": "3",
    "Q": "1",
    "U": "5"
  },
  "narn-tlos-early-live.svg": {
    "U": "5",
    "T": "4",
    "R": "2",
    "X": "8",
    "S": "3",
    "V": "6",
    "Q": "1"
  }
};

// Keep every glyph origin, transform and other SVG attribute intact.
export function restoreNarnNumericGlyphs(svg, mapping) {
  return svg.replace(/<text\b[^>]*font-family="Engravers Gothic BT"[\s\S]*?<\/text>/g, block =>
    block.replace(/(<tspan\b[^>]*>)([^<]*)(<\/tspan>)/g, (match, open, value, close) => {
      const chars = [...value];
      if (!chars.every(c => Object.hasOwn(mapping, c) || /[0-9\s.,+\-\/−–]/u.test(c))) return match;
      return open + chars.map(c => mapping[c] ?? c).join('') + close;
    })
  );
}
