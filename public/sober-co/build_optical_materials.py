"""Extract the generated orthographic citrus photographic atlas as three circular UV maps.
Usage: python build_optical_materials.py path/to/atlas.png
The source atlas is generated artwork, not an official ingredient photo.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label
src=np.array(Image.open(sys.argv[1]).convert('RGB'))
h,w=src.shape[:2]
D=Path(__file__).parent/'assets'
for i,key in enumerate(('yuzu','grapefruit','ginger')):
 cell=src[:,i*w//3:(i+1)*w//3]
 bright=cell.max(2)>75
 saturated=cell.max(2).astype(float)-cell.min(2)>25
 area=bright&saturated
 labels,n=label(area)
 sizes=np.bincount(labels.ravel());sizes[0]=0
 area=labels==sizes.argmax()
 yy,xx=np.where(area)
 cx=(xx.min()+xx.max())/2;cy=(yy.min()+yy.max())/2
 rad=min((xx.max()-xx.min())/2,(yy.max()-yy.min())/2)
 ss=512
 y,x=np.mgrid[0:ss,0:ss]
 dx=(x+.5-ss/2)/(ss/2);dy=(y+.5-ss/2)/(ss/2)
 theta=np.arctan2(dy,dx)
 angles=np.linspace(-np.pi,np.pi,721)
 radii=np.linspace(rad*.78,rad*1.09,160)
 x1=np.clip(np.rint(cx+np.cos(angles[:,None])*radii).astype(int),0,cell.shape[1]-1)
 y1=np.clip(np.rint(cy+np.sin(angles[:,None])*radii).astype(int),0,h-1)
 mask=area[y1,x1]
 ed=np.full(len(angles),rad)
 for j in range(len(angles)):
  inds=np.where(mask[j])[0]
  if len(inds):ed[j]=radii[inds[-1]]
 # Smooth the tiny variations without eliminating real surface texture.
 edge=np.interp(theta.ravel(),angles,ed).reshape(ss,ss)*.975
 radius=np.minimum(1,np.hypot(dx,dy))*edge
 sx=np.clip(np.rint(cx+np.cos(theta)*radius).astype(int),0,cell.shape[1]-1)
 sy=np.clip(np.rint(cy+np.sin(theta)*radius).astype(int),0,h-1)
 out=cell[sy,sx]
 Image.fromarray(out).save(D/f'optical-{key}.webp','WEBP',quality=91)
 print(key,'center',cx,cy,'UV map extracted')
