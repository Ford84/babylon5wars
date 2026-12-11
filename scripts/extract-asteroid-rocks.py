#!/usr/bin/env python3
"""Extract the ten original rock meshes from the verified stage-2 field GLB.

Outputs one efficient multi-scene GLB library (shared textures) and, optionally,
ten self-contained GLBs for use in other tools. No dependencies beyond Python.
"""
import argparse
import copy
import gzip
import hashlib
import json
import math
import re
import struct
from pathlib import Path

SOURCE_SHA256 = "e666c16e97fff5fbbbca8592337cf96b4ee5eafc29e238538bad3fcfc3ce977e"
RAW_SHA256 = "9e5495d9ce4b3ebbdbd9d4c798c5e7d4d8f4857086f8a6a8a9ee27408c1dd529"

def sha(data):
    return hashlib.sha256(data).hexdigest()

def read_glb(data):
    magic, version, length = struct.unpack_from("<4sII", data)
    if (magic, version, length) != (b"glTF", 2, len(data)):
        raise ValueError("Invalid GLB header")
    jlen, jtype = struct.unpack_from("<I4s", data, 12)
    blen, btype = struct.unpack_from("<I4s", data, 20+jlen)
    if jtype != b"JSON" or btype != b"BIN\0" or 28+jlen+blen != len(data):
        raise ValueError("Invalid GLB chunks")
    doc = json.loads(data[20:20+jlen])
    binary = data[28+jlen:]
    assert len(doc["buffers"]) == 1 and doc["buffers"][0]["byteLength"] <= len(binary)
    return doc, binary

def make_glb(doc, binary):
    js = json.dumps(doc, separators=(",", ":"), ensure_ascii=True).encode()
    js += b" " * (-len(js) % 4)
    binary += b"\0" * (-len(binary) % 4)
    return (struct.pack("<4sII", b"glTF", 2, 28+len(js)+len(binary))
            +struct.pack("<I4s", len(js), b"JSON")+js
            +struct.pack("<I4s", len(binary), b"BIN\0")+binary)

def accessor_bytes(doc, binary, i):
    a = doc["accessors"][i]
    assert "sparse" not in a
    v = doc["bufferViews"][a["bufferView"]]
    assert v["buffer"] == 0
    size = {5121:1,5123:2,5125:4,5126:4}[a["componentType"]]*{"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[a["type"]]
    stride = v.get("byteStride", size)
    start = v.get("byteOffset",0)+a.get("byteOffset",0)
    length = (a["count"]-1)*stride+size
    assert start+length <= v.get("byteOffset",0)+v["byteLength"] <= len(binary)
    return binary[start:start+length], stride, size

def mesh_info(doc, binary, mesh_index):
    m = doc["meshes"][mesh_index]
    p, = m["primitives"]
    assert p.get("mode",4)==4 and p["material"] == 0
    i = p["attributes"]["POSITION"]
    a = doc["accessors"][i]
    assert a["componentType"] == 5126 and a["type"] == "VEC3"
    data,stride,_ = accessor_bytes(doc,binary,i)
    vertices = [struct.unpack_from("<fff",data,k*stride) for k in range(a["count"])]
    assert all(math.isfinite(x) for v in vertices for x in v)
    lo = [min(v[t] for v in vertices) for t in range(3)]
    hi = [max(v[t] for v in vertices) for t in range(3)]
    center = [(l+h)/2 for l,h in zip(lo,hi)]
    radius = max(math.dist(v,center) for v in vertices)
    assert radius>0 and math.isfinite(radius)
    scale = 1/radius
    assert math.isclose(max(math.dist(v,center)*scale for v in vertices),1,abs_tol=1e-9)
    number = int(re.fullmatch(r"Asteroid_no_(\d+)_Material #3_0",m["name"])[1])
    name = f"asteroid-{number:02}"
    node = {"name":name,"mesh":mesh_index,"translation":[-x*scale for x in center],
            "scale":[scale]*3,"extras":{"asteroidId":name,"normalisedRadius":1,"sourceMesh":m["name"]}}
    indices = doc["accessors"][p["indices"]]
    assert indices["count"]%3==0
    meta = {"id":name,"label":f"Asteroid {number:02}","sourceMesh":m["name"],
            "vertices":a["count"],"triangles":indices["count"]//3,
            "normalisedRadius":1,"normalisedBounds":[[(l-c)*scale,(h-c)*scale] for l,h,c in zip(lo,hi,center)]}
    return number,node,meta

def single_model(doc,binary,node):
    out=copy.deepcopy(doc)
    out["nodes"]=[copy.deepcopy(node)]
    out["nodes"][0]["mesh"]=0
    out["scenes"]=[{"name":node["name"],"nodes":[0]}]
    out["scene"]=0
    out["meshes"]=[copy.deepcopy(doc["meshes"][node["mesh"]])]
    out["accessors"],out["bufferViews"]=[],[]
    packed=bytearray()
    def add_view(data,props):
        packed.extend(b"\0"*(-len(packed)%4))
        i=len(out["bufferViews"])
        out["bufferViews"].append({"buffer":0,"byteOffset":len(packed),"byteLength":len(data),**props})
        packed.extend(data)
        return i
    remap={}
    def add_accessor(i):
        if i in remap: return remap[i]
        a=copy.deepcopy(doc["accessors"][i])
        v=doc["bufferViews"][a["bufferView"]]
        data,stride,size=accessor_bytes(doc,binary,i)
        props={k:v[k] for k in ("target",) if k in v}
        if "byteStride" in v: props["byteStride"]=stride
        a["bufferView"]=add_view(data,props)
        a.pop("byteOffset",None)
        remap[i]=len(out["accessors"])
        out["accessors"].append(a)
        return remap[i]
    for p in out["meshes"][0]["primitives"]:
        p["attributes"]={k:add_accessor(i) for k,i in p["attributes"].items()}
        p["indices"]=add_accessor(p["indices"])
    for image in out["images"]:
        v=doc["bufferViews"][image["bufferView"]]
        start=v.get("byteOffset",0)
        image["bufferView"]=add_view(binary[start:start+v["byteLength"]],{})
    out["buffers"]=[{"byteLength":len(packed)}]
    out["extras"]={"asteroidId":node["name"],"normalisedRadius":1}
    return out,bytes(packed)

def validate_model(data, original_doc, original_binary, nodes):
    doc,binary=read_glb(data)
    assert len(doc["nodes"])==len(nodes)==len(doc["scenes"])
    assert doc["materials"]==original_doc["materials"]
    assert doc["textures"]==original_doc["textures"]
    assert doc["samplers"]==original_doc["samplers"]
    for im,src in zip(doc["images"],original_doc["images"],strict=True):
        v=doc["bufferViews"][im["bufferView"]]; sv=original_doc["bufferViews"][src["bufferView"]]
        s=v.get("byteOffset",0); t=sv.get("byteOffset",0)
        assert im["mimeType"]==src["mimeType"]
        assert binary[s:s+v["byteLength"]]==original_binary[t:t+sv["byteLength"]]
    for i,node in enumerate(nodes):
        n=doc["nodes"][i]
        assert n["name"]==node["name"] and n["scale"]==node["scale"] and n["translation"]==node["translation"]
        assert doc["scenes"][i]["nodes"]==[i]
        p,=doc["meshes"][n["mesh"]]["primitives"]
        sp,=original_doc["meshes"][node["mesh"]]["primitives"]
        assert p["material"]==sp["material"]
        for key in sp["attributes"]:
            assert accessor_bytes(doc,binary,p["attributes"][key])[0]==accessor_bytes(original_doc,original_binary,sp["attributes"][key])[0]
        assert accessor_bytes(doc,binary,p["indices"])[0]==accessor_bytes(original_doc,original_binary,sp["indices"])[0]

def write_gz(path,data):
    payload=gzip.compress(data,compresslevel=9,mtime=0)
    path.write_bytes(payload)
    assert gzip.decompress(path.read_bytes())==data
    return {"file":path.name,"bytes":len(payload),"sha256":sha(payload),"rawSha256":sha(data)}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source",type=Path,default=Path("public/models/terrain/asteroid-field.glb.gz"))
    parser.add_argument("--output",type=Path,default=Path("public/models/terrain"))
    parser.add_argument("--standalone",type=Path,help="Optional ten independent GLB.GZ exports")
    args=parser.parse_args()
    compressed=args.source.read_bytes()
    if sha(compressed)!=SOURCE_SHA256: raise ValueError("Source SHA-256 differs from verified PR #282 asset")
    raw=gzip.decompress(compressed)
    if sha(raw)!=RAW_SHA256: raise ValueError("Raw source SHA-256 mismatch")
    source,binary=read_glb(raw)
    assert len(source["meshes"])==10 and len(source["nodes"])==420 and len(source["images"])==3
    results=sorted(mesh_info(source,binary,i) for i in range(10))
    assert [n for n,_,_ in results]==list(range(1,11))
    nodes=[n for _,n,_ in results]
    entries=[m for _,_,m in results]
    library=copy.deepcopy(source)
    library["asset"]["generator"]="Babylon 5 Wars individual asteroid preparation"
    library["asset"]["extras"]["modification"]="Ten original meshes extracted from asteroid field into individually selectable scenes; centred and normalised to unit radius, preserving source geometry and textures."
    library["nodes"]=nodes
    library["scenes"]=[{"name":n["name"],"nodes":[i]} for i,n in enumerate(nodes)]
    library["scene"]=0
    library["extras"]={"asteroidLibrary":True,"normalisedRadius":1,"sceneCount":10}
    args.output.mkdir(parents=True,exist_ok=True)
    data=make_glb(library,binary)
    validate_model(data,source,binary,nodes)
    pack=write_gz(args.output/"asteroid-rocks.glb.gz",data)
    if args.standalone: args.standalone.mkdir(parents=True,exist_ok=True)
    for i,(node,entry) in enumerate(zip(nodes,entries)):
        entry["scene"]=i
        if args.standalone:
            sd,sb=single_model(library,binary,node)
            sd["asset"]["extras"]["modification"]="Single original asteroid mesh; centred and uniformly normalised, original material and embedded textures retained."
            data=make_glb(sd,sb)
            validate_model(data,source,binary,[node])
            write_gz(args.standalone/(node["name"]+".glb.gz"),data)
    catalog={"source":"asteroid-field.glb.gz","sourceSha256":SOURCE_SHA256,"asset":library["asset"]["extras"],
             "library":pack,"normalisedRadius":1,"models":entries}
    (args.output/"asteroid-rocks.json").write_text(json.dumps(catalog,indent=2)+"\n")
    if args.standalone:
        (args.standalone/"README.txt").write_text("Ten individual original asteroid meshes; GLB 2.0 gzip, unit bounding sphere radius.\n"+json.dumps(library["asset"]["extras"],indent=2)+"\n")
    print(f"Verified {len(entries)} original meshes, 3 byte-identical textures per model; library {pack['bytes']} bytes.")
    for entry in entries: print(entry["id"],entry["vertices"],entry["triangles"])

if __name__=="__main__":
    main()
