"""Run with blender -b -P project.py -- model.glb.gz output.svg."""
import gzip
import math
from collections import defaultdict
from pathlib import Path
import sys
import tempfile
import xml.etree.ElementTree as ET

from osgeo import ogr
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

source, output = map(Path, sys.argv[sys.argv.index('--') + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
with tempfile.TemporaryDirectory() as tmp:
    glb = Path(tmp) / 'source.glb'
    glb.write_bytes(gzip.decompress(source.read_bytes()))
    bpy.ops.import_scene.gltf(filepath=str(glb))

# Weld coincident positions across glTF normal/material seams in world space.
vertices, indices, faces, materials = [], {}, [], []
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH':
        continue
    mesh = obj.data
    local = []
    for vertex in mesh.vertices:
        v = obj.matrix_world @ vertex.co
        key = tuple(round(t, 5) for t in v)
        if key not in indices:
            indices[key] = len(vertices)
            vertices.append(Vector(key))
        local.append(indices[key])
    for poly in mesh.polygons:
        face = tuple(local[i] for i in poly.vertices)
        if len(set(face)) == 3:
            faces.append(face)
            materials.append(mesh.materials[poly.material_index].name)

tree = BVHTree.FromPolygons(vertices, faces, all_triangles=True)
edges = defaultdict(list)
normals = []
for i, (a,b,c) in enumerate(faces):
    normals.append((vertices[b]-vertices[a]).cross(vertices[c]-vertices[a]).normalized())
    for pair in [(a,b),(b,c),(c,a)]:
        edges[tuple(sorted(pair))].append(i)

root = ET.Element('svg', xmlns='http://www.w3.org/2000/svg', width='198', height='105', viewBox='0 0 198 105')
ET.SubElement(root,'title').text = 'Kendari Fleet Scout orthographic elevations'
def flatten(points, tolerance):
    if len(points)<3:
        return points
    a,b = points[0],points[-1]
    delta = b-a
    errors = [(p-(a+delta*max(0,min(1,(p-a).dot(delta)/max(delta.length_squared,1e-12))))).length for p in points]
    k = max(range(len(errors)),key=errors.__getitem__)
    if errors[k]<=tolerance:
        return [a,b]
    return flatten(points[:k+1],tolerance)[:-1]+flatten(points[k:],tolerance)

def coords(p):
    return f'{p.x:.3f},{p.y:.3f}'

def draw(group, pts):
    pts = flatten(pts,.055)
    if sum((b-a).length for a,b in zip(pts,pts[1:])) < .22:
        return
    d = 'M'+coords(pts[0])
    # Tangent handles only across shallow turns; stop at intentional corners.
    tangents = [Vector((0,0)) for p in pts]
    for i in range(1,len(pts)-1):
        a,b = pts[i]-pts[i-1],pts[i+1]-pts[i]
        if a.length and b.length and a.normalized().dot(b.normalized())>.88:
            tangents[i]=(a.normalized()+b.normalized()).normalized()
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        if tangents[i].length and tangents[i+1].length:
            h=(b-a).length/3
            d+='C'+coords(a+h*tangents[i])+' '+coords(b-h*tangents[i+1])+' '+coords(b)
        else:
            d+='L'+coords(b)
    ET.SubElement(group,'path',d=d)

# Blender imports glTF -Z (bow) as +Y. Each view uses one uniform scale.
for name,right,down,eye,cx,cy,width,height in [
    ('bow',(-1,0,0),(0,0,-1),(0,1,0),54,19,92,34),
    ('side',(0,-1,0),(0,0,-1),(1,0,0),54,85,89,32),
    ('plan',(0,-1,0),(1,0,0),(0,0,1),151,52.5,87,94)]:
    right,down,eye=map(Vector,(right,down,eye))
    xy=[Vector((v.dot(right),v.dot(down))) for v in vertices]
    lo,hi=[Vector([fn(p[k] for p in xy) for k in (0,1)]) for fn in (min,max)]
    span=hi-lo
    scale=min(width/span.x,height/span.y)
    def project(v):
        return (Vector((v.dot(right),v.dot(down)))-(hi+lo)/2)*scale+Vector((cx,cy))
    graph=defaultdict(set)
    def link(a,b):
        a,b=[tuple(round(c,3) for c in project(p)) for p in (a,b)]
        if a!=b:
            graph[a].add(b)
            graph[b].add(a)
    for (ia,ib),adj in edges.items():
        ns=[normals[i] for i in adj]
        dots=[n.dot(eye) for n in ns]
        if max(dots)<.0001:
            continue
        crease=any(a.dot(b)<.925 for a in ns for b in ns)
        if len(adj)>1 and min(dots)>.0001 and not crease and len({materials[i] for i in adj}) == 1:
            continue
        a,b=vertices[ia],vertices[ib]
        steps=max(1,math.ceil((project(a)-project(b)).length/.14))
        start=None
        for j in range(steps):
            p=a.lerp(b,(j+.5)/steps)
            hit,_,_,_=tree.ray_cast(p+eye*40,-eye,80)
            visible=hit is None or (hit-p).dot(eye)<.012
            if visible and start is None:
                start=j
            if start is not None and (not visible or j+1==steps):
                link(a.lerp(b,start/steps),a.lerp(b,(j+int(visible))/steps))
                start=None
    group=ET.SubElement(root,'g',id=name,fill='none',stroke='#231f20',attrib={'stroke-width':'.324','stroke-linecap':'butt','stroke-linejoin':'miter','stroke-miterlimit':'4'})
    chains=[]
    junctions={p for p,n in graph.items() if len(n)!=2}
    for p in sorted(junctions)+sorted(graph):
        while graph[p]:
            chain=[p]
            while graph[chain[-1]]:
                a=chain[-1];b=min(graph[a]);graph[a].remove(b);graph[b].remove(a);chain.append(b)
                if b in junctions or b==p:
                    break
            pts=list(map(Vector,chain))
            length=sum((b-a).length for a,b in zip(pts,pts[1:]))
            chains.append((length,pts))
    # Prioritise long structural contours over bevels closer than one pen width.
    ink=defaultdict(list)
    # Projected triangle union gives an uninterrupted exterior, including wing tips
    # seen exactly edge-on. Internal surface boundaries still require depth testing.
    footprint=ogr.Geometry(ogr.wkbMultiPolygon)
    screen=[project(p) for p in vertices]
    for face in faces:
        ring=ogr.Geometry(ogr.wkbLinearRing)
        for k in (*face,face[0]):
            v=screen[k]
            ring.AddPoint_2D(round(v.x,4),round(v.y,4))
        polygon=ogr.Geometry(ogr.wkbPolygon)
        polygon.AddGeometry(ring)
        if polygon.Area()>.000001:
            footprint.AddGeometry(polygon)
    outline=footprint.UnionCascaded()
    polygons=[outline] if outline.GetGeometryName()=='POLYGON' else list(outline)
    contours=[]
    for polygon in polygons:
        if polygon.Area()>.2:
            points=[Vector(p[:2]) for p in polygon.GetGeometryRef(0).GetPoints()]
            contours.append((float('inf'),points))
    for length,pts in contours+sorted(chains,key=lambda entry:-entry[0]):
        samples=[]
        for a,b in zip(pts,pts[1:]):
            count=max(1,math.ceil((b-a).length/.22))
            samples.extend(a.lerp(b,(j+.5)/count) for j in range(count))
        def cell(p):
            return math.floor(p.x/.45),math.floor(p.y/.45)
        def occupied(p):
            x,y=cell(p)
            return any((p-q).length_squared<.45**2 for i in (-1,0,1) for j in (-1,0,1)
                       for q in ink.get((x+i,y+j),()))
        if length<.38 or sum(map(occupied,samples))>.83*len(samples):
            continue
        draw(group,pts)
        for p in samples:
            ink[cell(p)].append(p)
ET.indent(root)
ET.ElementTree(root).write(output,encoding='utf-8',xml_declaration=True)
