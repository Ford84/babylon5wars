"""Reproduce Centurion v2 damage tracks and import draft from its official SCS.

Usage: python scripts/audit-centurion-scs.py SOURCE.pdf
The original PDF and unfinished model are not distributed with the draft.
"""
from pathlib import Path
import hashlib, json, sys
import fitz

source = Path(sys.argv[1])
page = fitz.open(source)[0]
root = Path(__file__).resolve().parents[1]
out = root / 'ship-imports/centurion'
out.mkdir(parents=True, exist_ok=True)
# Bounds identify original vector squares, not replacement/generated tracks.
regions = {
    'laser_1': (301,203,322,224),
    'forward_port_thrust': (260,250,295,265),
    'forward_starboard_thrust': (326,250,361,265),
    'forward_structure': (290,298,331,353),
    'twin_6': (139,343,160,357), 'twin_7': (173,342,195,357),
    'twin_8': (425,343,446,357), 'twin_9': (459,342,480,357),
    'primary_structure': (297,399,324,474),
    'port_thrust': (166,414,187,448),
    'starboard_thrust': (432,414,453,449),
    'command': (357,428,385,463), 'sensors': (240,433,275,461),
    'laser_2': (101,457,122,479), 'laser_3': (495,457,516,479),
    'port_structure': (175,479,202,574),
    'starboard_structure': (420,480,448,575),
    'reactor': (351,509,385,544), 'engine': (297,511,324,546),
    'hangar': (249,523,264,530),
    'matter_4': (101,541,122,562), 'matter_5': (497,541,518,562),
    'aft_structure': (297,613,324,688),
    'aft_port_thrust': (246,628,281,650),
    'aft_starboard_thrust': (341,628,375,650),
    'jump_aft_centre': (292,725,327,760),
}
squares = set()
for drawing in page.get_drawings():
    r = drawing['rect']
    if drawing['fill'] is not None and abs(r.width-6.75)<.02 and abs(r.height-6.75)<.02:
        # The twenty shuttle inset squares are not capital ship systems.
        if not (405 <= r.x0 < 473 and 203 <= r.y0 < 220):
            squares.add(tuple(round(v,3) for v in r))
tracks, assigned = {}, set()
for name, bounds in regions.items():
    boxes = sorted((b for b in squares if fitz.Rect(bounds).contains(fitz.Rect(b))), key=lambda b:(b[1],b[0]))
    assert boxes and not assigned.intersection(boxes), name
    tracks[name] = boxes
    assigned.update(boxes)
assert squares == assigned, sorted(squares-assigned)
assert len(squares) == 485
result = {'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(), 'totalBoxes':len(squares), 'tracks':tracks}
(out/'vector-tracks.json').write_text(json.dumps(result,indent=2)+'\n')
(out/'centurion-v2-schematic.svg').write_text(page.get_svg_image(text_as_path=True))
print(json.dumps({'damageBoxes':len(squares),'systems':{k:len(v) for k,v in tracks.items()}}))
