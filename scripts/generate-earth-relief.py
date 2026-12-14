#!/usr/bin/env python3
"""Generate lossless tangent-space normals from the packed Blender topography.
Requires numpy, scipy and Pillow. Input is the original packed JPEG extracted
from Theia prime 1d.blend (not the reduced Sketchfab download).
"""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

SOURCE_SHA='87d3e0080f3eb62f6064f5b411a726fc3bd59b7abc8e9eb71560e881cbaafc1d'
TIERS={1:1024,2:2048,4:4096,8:8192}
# Unit-radius surface in the GLB; original displacement node scale .02.
# A conservative quarter-scale candidate avoids treating Blender units as
# Three's derivative bump units. This is a normal-only approximation.
RELIEF_RATIO=.005
MIDLEVEL=.5
SIGMA=2.0
MAX_SLOPE=.65

def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def normals(height):
    h,w=height.shape
    # glTF V runs towards the original image's top, hence flip the rows
    # before differentiating. +V tangent follows increasing image row in
    # the stored flipY=false texture. Periodic longitude, clamped poles.
    dhdu=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*(w/(4*np.pi))
    dhdv=np.gradient(height,axis=0)*(h/np.pi)
    coslat=np.sin(np.pi*(np.arange(h,dtype=np.float32)+.5)/h)[:,None]
    radius=1+RELIEF_RATIO*(height-MIDLEVEL)
    x=-RELIEF_RATIO*dhdu/(np.maximum(coslat,.08)*radius)
    y=-RELIEF_RATIO*dhdv/radius
    # Near poles equirectangular tangent directions become singular.
    x*=np.minimum(1,coslat/.08)
    mag=np.hypot(x,y); limit=np.minimum(1,MAX_SLOPE/np.maximum(mag,1e-8));x*=limit;y*=limit
    z=1/np.sqrt(1+x*x+y*y)
    rgb=np.empty((h,w,3),np.uint8)
    for i,c in enumerate((x*z,y*z,z)):rgb[:,:,i]=np.rint(np.clip(c*.5+.5,0,1)*255).astype(np.uint8)
    return rgb,mag

def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    if digest(a.source)!=SOURCE_SHA:raise ValueError('Unexpected native topography SHA256')
    a.output.mkdir(parents=True,exist_ok=True)
    with Image.open(a.source) as im:
        if im.size!=(10800,5400):raise ValueError('Unexpected native topography dimensions')
        # Non-colour height; no gamma decoding. Float smoothing before resizing.
        height=np.asarray(im.convert('L'),dtype=np.float32)/255
    height=gaussian_filter(height,SIGMA,mode=('nearest','wrap'),output=np.float32)
    height=Image.fromarray(np.ascontiguousarray(height[::-1]))
    manifest={'source':'Earth (8K), ADITYA 3D, CC BY 4.0','packedImage':'IMtopography_10k.png (JPEG bytes)','sourceSHA256':SOURCE_SHA,'sourceSize':[10800,5400],'sourceDisplacementScale':.02,'sourceMidlevel':MIDLEVEL,'effectiveRelativeRelief':RELIEF_RATIO,'nativeGaussianSigmaPixels':SIGMA,'maxTangentSlope':MAX_SLOPE,'orientation':'vertical flip; UV0, normal X/Y follow increasing U/V','textures':{}}
    for tier,w in TIERS.items():
        h=w//2; he=np.asarray(height.resize((w,h),Image.Resampling.BOX),dtype=np.float32)
        rgb,mag=normals(he)
        path=a.output/f'normal-{tier}k.webp';Image.fromarray(rgb).save(path,format='WEBP',lossless=True,method=4,exact=True)
        with Image.open(path) as decoded: assert np.array_equal(np.asarray(decoded.convert('RGB')),rgb)
        stats={'size':[w,h],'bytes':path.stat().st_size,'sha256':digest(path),'gitBlobSHA':hashlib.sha1(f'blob {path.stat().st_size}\0'.encode()+path.read_bytes()).hexdigest(),'slopeP95':float(np.percentile(mag,95)),'slopeP99':float(np.percentile(mag,99)),'cappedFraction':float(np.mean(mag>MAX_SLOPE))}
        manifest['textures'][path.name]=stats;print(path.name,stats,flush=True)
    (a.output/'relief-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
if __name__=='__main__':main()
