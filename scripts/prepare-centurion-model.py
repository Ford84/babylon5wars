"""Package the completed textured Centurion GLB for the simulator.

Usage: python scripts/prepare-centurion-model.py SOURCE.glb
Retains mesh/UV/image bytes; normalises the scene root to 20 map units,
with its bow along -Z (the simulator's canonical facing).
"""
from pathlib import Path
import gzip, hashlib, json, struct, sys

source = Path(sys.argv[1])
raw = source.read_bytes()
assert raw[:4] == b'glTF' and struct.unpack_from('<II',raw,4) == (2,len(raw))
json_size, json_type = struct.unpack_from('<II',raw,12)
assert json_type == 0x4e4f534a
model = json.loads(raw[20:20+json_size])
assert model['scenes'][model.get('scene',0)]['nodes'] == [0]
root = model['nodes'][0]
assert not any(k in root for k in ['matrix','translation','rotation','scale'])
positions = model['accessors'][model['meshes'][0]['primitives'][0]['attributes']['POSITION']]
assert positions['min'][2] < -28 and positions['max'][2] > 28
extent = max(b-a for a,b in zip(positions['min'],positions['max']))
scale = 20 / extent
root.update(rotation=[0,1,0,0], scale=[scale,scale,scale])
source_sha = hashlib.sha256(raw).hexdigest()
model.setdefault('extras',{})['centurionPreparation'] = {
    'sourceSha256':source_sha, 'canonicalNose':'-Z',
    'mapExtent':20, 'rotationYDegrees':180, 'uniformScale':scale,
}
encoded = json.dumps(model,separators=(',',':')).encode()
encoded += b' ' * ((-len(encoded))%4)
tail = raw[20+json_size:]
packed = struct.pack('<4sII',b'glTF',2,20+len(encoded)+len(tail))
packed += struct.pack('<II',len(encoded),json_type)+encoded+tail
out = Path(__file__).resolve().parents[1]/'ship-imports/centurion/centauri-centurion-painted.glb.gz'
out.write_bytes(gzip.compress(packed,compresslevel=9,mtime=0))
print(json.dumps({'output':str(out),'bytes':out.stat().st_size,'sourceSha256':source_sha,'scale':scale,'embeddedImages':len(model.get('images',[]))}))
