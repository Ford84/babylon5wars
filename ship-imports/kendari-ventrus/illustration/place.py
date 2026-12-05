"""Place the reviewed inset in generated SCS SVGs without reserialising the page."""
import re
import sys
from pathlib import Path

ART = Path(__file__).with_name('Kendari_SCS_line_art_v2.svg')
START = b'<!-- Kendari exterior illustration -->'
END = b'<!-- End Kendari exterior illustration -->'

def place(sheet):
    if b'viewBox="0 0 612 792"' not in sheet:
        raise ValueError('Unexpected SCS coordinates')
    art = ART.read_bytes()
    groups = art[art.index(b'<g '):art.rindex(b'</svg>')].strip()
    inset = START + b'\n<g id="kendari-exterior" transform="translate(10 36)" pointer-events="none">\n' + groups + b'\n</g>\n' + END
    if START in sheet:
        left, rest = sheet.split(START)
        _, right = rest.split(END)
        return left + inset + right
    return sheet.replace(b'</svg>', inset + b'\n</svg>')

if __name__ == '__main__':
    for path in map(Path, sys.argv[1:]):
        if not re.fullmatch(r'(?:kendari(?:-refit|-upgraded(?:-219[36])?)?|ventrus(?:-refit)?)-(?:live|v[123]-schematic)\.svg', path.name):
            raise ValueError(path)
        path.write_bytes(place(path.read_bytes()))
