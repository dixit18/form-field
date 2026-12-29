"""Generate original print-ready label maps and procedural citrus material textures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
D=Path(__file__).parent/'assets'; rng=np.random.default_rng(80642)
F=[('yuzu','YUZU','JAPANESE CITRUS','LOW SUGAR','#e6ed53','#194832','#d2a835','#f2d267'),('grapefruit','GRAPEFRUIT','TART CITRUS SODA','LOW SUGAR','#ff8a80','#762d3b','#e7a043','#e76a65'),('ginger','GINGER ALE','GINGER + LIME','ZERO SUGAR','#b8d77b','#285a37','#789c2c','#bddb76')]
def rgb(c):return np.array([int(c[i:i+2],16) for i in [1,3,5]],float)
def font(n):return ImageFont.truetype(str(D/'body-bold.ttf'),n)
def center(d,text,y,size,fill,x=640):
 f=font(size);d.text((x,y),text,font=f,fill=fill,anchor='mm',stroke_width=0)
for key,short,top,sub,base,dark,peel,pulp in F:
 w,h=1280,1440
 p=np.ones((h,w,3))*rgb(base)
 x=np.linspace(-1,1,w)
 # Subtle ink texture and print variation, not painted highlights.
 p+=np.sin(x*3)[None,:,None]*1.7+rng.normal(0,.65,(h,w,1))
 im=Image.fromarray(np.uint8(np.clip(p,0,255)),'RGB');d=ImageDraw.Draw(im)
 # A quiet pattern wraps around the back and bottom.
 for off in [-650,-430,-210,10,230,450,670]:
  pts=[(i, int(1220+19*np.sin((i+off)/70)+off*.11)) for i in range(0,w+1,8)]
  d.line(pts,fill=tuple(np.uint8(rgb(base)*.87+rgb(dark)*.13)),width=3)
 d.rectangle((0,16,w,40),fill=dark);d.rectangle((0,h-48,w,h-18),fill=dark)
 center(d,'SOBER',445,147,dark);center(d,'& CO.',615,145,dark)
 d.line((421,725,859,725),fill=dark,width=6)
 center(d,short,846,78 if len(short)>8 else 116,dark)
 center(d,top,923,33,dark)
 d.rounded_rectangle((500,1010,780,1072),radius=32,fill=dark)
 center(d,sub,1040,37,base)
 center(d,'SIP SOMETHING DIFFERENT',1320,26,dark)
 # Wrap-around side detail, not on the front display.
 for xx in [100,1180]:
  for yy in range(300,1100,96):
   rr=int(rng.integers(7,18));d.ellipse((xx-rr,yy-rr,xx+rr,yy+rr),outline=dark,width=2)
 im.save(D/f'label-{key}.webp','WEBP',quality=92)
 # Cross-section material, simulated radial structure of juicy vesicles.
 n=512;y,x=np.mgrid[:n,:n];dx=x-(n-1)/2;dy=y-(n-1)/2;r=np.sqrt(dx*dx+dy*dy)/(n/2);theta=np.arctan2(dy,dx)
 N=12 if key=='grapefruit' else 10
 phase=(theta+np.pi)/(2*np.pi)*N; frac=phase-np.floor(phase)
 membrane=np.minimum(frac,1-frac)
 # Fine elongated radial fibers; multiple noise scales.
 anglegrain=np.sin(theta*245+3.1*np.sin(r*72)+.6*np.sin(r*179))
 dots=np.sin(theta*133+r*220)*np.sin(r*350-theta*61)
 shade=(.62+anglegrain*.09+dots*.045+rng.random((n,n))*.13+
        .12*np.sin(r*65+theta*17)*np.cos(theta*91))
 col=np.zeros((n,n,3))+rgb(pulp)
 col*=shade[:,:,None]+.17
 pith=np.array([248,235,189],float)
 m=np.clip((.055-membrane)*31,0,1)*np.clip((r-.045)*30,0,1)
 col=col*(1-m[:,:,None])+pith*m[:,:,None]
 pithmask=(r>.86)&(r<=.945)|(r<.064)
 col[pithmask]=pith+rng.normal(0,5,(pithmask.sum(),1))
 rind=r>.945
 col[rind]=rgb(peel)+rng.normal(0,11,(rind.sum(),1))
 im=Image.fromarray(np.uint8(np.clip(col,0,255)),'RGB');d=ImageDraw.Draw(im,'RGBA')
 # Pulp vesicle highlights and indentation.
 for j in range(7300):
  a=rng.uniform(0,2*np.pi);rad=np.sqrt(rng.uniform(.015,.73))*n/2
  ang=((a+np.pi)/(2*np.pi)*N)%1
  if min(ang,1-ang)<.05:continue
  cx=n/2+np.cos(a)*rad;cy=n/2+np.sin(a)*rad
  length=rng.uniform(1.5,6.0);alpha=int(rng.uniform(12,60))
  d.line((cx,cy,cx+np.cos(a)*length,cy+np.sin(a)*length),fill=(255,249,212,alpha),width=1)
 im.save(D/f'cut-{key}.webp','WEBP',quality=92)
 # Peel texture, randomized pits and rind speckling, designed for bump mapping.
 sx=320;arr=np.zeros((sx,sx,3))+rgb(peel);arr+=rng.normal(0,5,(sx,sx,1));im=Image.fromarray(np.uint8(np.clip(arr,0,255)),'RGB');d=ImageDraw.Draw(im)
 for j in range(13000):
  x,y=rng.uniform(0,sx,2);r0=rng.uniform(.35,1.5);c=np.uint8(np.clip(rgb(peel)*rng.uniform(.70,1.14),0,255));d.ellipse((x-r0,y-r0,x+r0,y+r0),fill=tuple(c))
 im.save(D/f'peel-{key}.webp','WEBP',quality=90)
