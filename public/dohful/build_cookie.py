"""Generate original textured cookie meshes and glTF binary (metres in Y-up)."""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np, json, struct, io, math,gzip
import sys
root=Path(__file__).parent
source=Path(sys.argv[1]) if len(sys.argv)>1 else root/'assets'/'material-source.jpg'
atlas=Image.open(source).convert('RGB').resize((1152,768),Image.Resampling.LANCZOS)
# Asset conversion + normal-map synthesis; source is an original generated material scan.
atlas.save(root/'assets'/'material-source.jpg',quality=84,optimize=True)
gray=np.asarray(atlas.convert('L').filter(ImageFilter.GaussianBlur(.65)),dtype=np.float32)/255
dy,dx=np.gradient(gray);n=np.stack((-dx*3.8,-dy*3.8,np.ones_like(dx)),axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);norm=Image.fromarray(np.uint8(np.clip(n*.5+.5,0,1)*255))
def jpg(im,q=83):
 b=io.BytesIO();im.save(b,'JPEG',quality=q,optimize=True,subsampling=0);return b.getvalue()
doc={'asset':{'version':'2.0','generator':'Dohful independent concept mesh generator'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'buffers':[{'byteLength':0}],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071},{'magFilter':9729,'minFilter':9987,'wrapS':33648,'wrapT':33648}],'textures':[],'materials':[]}
bin=bytearray()
def view(b,target=None):
 while len(bin)%4:bin.append(0)
 x={'buffer':0,'byteOffset':len(bin),'byteLength':len(b)}
 if target:x['target']=target
 bin.extend(b);doc['bufferViews'].append(x);return len(doc['bufferViews'])-1
def tex(data,name,sampler=0):
 doc['images'].append({'bufferView':view(data),'mimeType':'image/jpeg','name':name});doc['textures'].append({'source':len(doc['images'])-1,'sampler':sampler});return len(doc['textures'])-1
a=tex(jpg(atlas,81),'Cookie albedo atlas');normal=tex(jpg(norm,75),'Cookie micro-normal')
for name in ['Baked crust','Torn centre','Dark brownie crust']:
 doc['materials'].append({'name':name,'pbrMetallicRoughness':{'baseColorTexture':{'index':a},'metallicFactor':0,'roughnessFactor':.83},'normalTexture':{'index':normal,'scale':.77}})
side_atlas=atlas.crop((768,100,1152,650));side_norm=norm.crop((768,100,1152,650));side_a=tex(jpg(side_atlas,80),'Side crumb',1);side_n=tex(jpg(side_norm,76),'Side crumb normal',1)
doc['materials'].append({'name':'Textured edge and torn crumb','pbrMetallicRoughness':{'baseColorTexture':{'index':side_a},'metallicFactor':0,'roughnessFactor':.91},'normalTexture':{'index':side_n,'scale':.86}})
def accessor(a,type,comp,target):
 a=np.ascontiguousarray(a);d={'bufferView':view(a.tobytes(),target),'componentType':comp,'count':len(a),'type':type}
 if type=='VEC3' and comp==5126:d['min']=a.min(axis=0).tolist();d['max']=a.max(axis=0).tolist()
 doc['accessors'].append(d);return len(doc['accessors'])-1
R=1.43
def bound(z,sign):
 t=math.asin(max(-1,min(1,z/R)))
 return sign*R*math.cos(t)*(1+.028*math.sin(11*t+sign*.7)+.024*math.cos(7*t-sign*.4)+.018*math.cos(23*t))
def seam(z):
 q=z/R
 return (1-q*q)*(.046*math.sin(z*13)+.032*math.sin(z*23+.8)+.044*math.cos(z*6.8))
def uv(x,z,panel):
 return ((panel+.035+.93*(x/R+1)*.5)/3,.025+.95*(z/R+1)*.5)
def height(x,z,panel,top=True):
 rr=min(1.2,math.hypot(x,z)/R)
 u,v=uv(x,z,panel);val=gray[min(767,max(0,int(v*768))),min(1151,max(0,int(u*1152)))]
 noise=.015*math.sin(21*x+15*z)+.012*math.cos(27*x-11*z)+.008*math.sin(49*x+33*z)+.035*math.sin(5*x+6*z)*math.cos(6*x-3*z)
 return (.103+.135*max(0,1-rr**2)-.050*max(0,min(1,(rr-.78)/.23))+.074*(val-.45)+noise if top else -.185+.038*rr**3+.008*math.cos(x*24+z*19))
def primitive(P,U,I,mat):
 P=np.asarray(P,dtype='<f4');U=np.asarray(U,dtype='<f4');I=np.asarray(I,dtype=np.uint16).reshape(-1,3);V=P[I];cross=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);N=np.zeros_like(P)
 for k in range(3):np.add.at(N,I[:,k],cross)
 l=np.linalg.norm(N,axis=1,keepdims=True);N/=np.maximum(l,1e-10);N[l[:,0]<1e-10]=[0,1,0]
 return {'attributes':{'POSITION':accessor(P,'VEC3',5126,34962),'NORMAL':accessor(N.astype('<f4'),'VEC3',5126,34962),'TEXCOORD_0':accessor(U,'VEC2',5126,34962)},'indices':accessor(I.reshape(-1).astype('<u2'),'SCALAR',5123,34963),'material':mat,'mode':4}
def cookie(name,side=0,panel=0):
 prim=[];rows=46;cols=36 if side==0 else 25
 def lr(z):return (bound(z,-1) if side<=0 else seam(z),bound(z,1) if side>=0 else seam(z))
 zs=[R*math.sin(-math.pi/2+.0001+(math.pi-.0002)*i/rows) for i in range(rows+1)]
 for top in [True,False]:
  P=[];U=[];I=[]
  for z in zs:
   a,b=lr(z)
   for j in range(cols+1):
    x=a+(b-a)*j/cols;P.append([x,height(x,z,panel,top),z]);U.append(uv(x,z,panel))
  for i in range(rows):
   for j in range(cols):
    k=i*(cols+1)+j;f=[k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2];I.extend(f if top else f[::-1])
  prim.append(primitive(P,U,I,2 if panel==1 else 0))
 for sign in [-1,1]:
  iscut=(side==sign*-1)
  P=[];U=[];I=[];layers=6
  for j,z in enumerate(zs):
   x=lr(z)[0 if sign==-1 else 1]
   top,bottom=height(x,z,panel,True),height(x,z,panel,False)
   for k in range(layers+1):
    t=k/layers
    rounding=(.070+.014*math.sin(z*19))*math.sin(math.pi*t) if not iscut else (.014*math.sin(z*31+t*15)+.008*math.cos(z*77-t*21))*math.sin(t*math.pi)
    # Radial edge normals keep the two circumferential ends welded; no holes.
    if iscut: xx=x+sign*rounding*(1-(z/R)**2);zz=z
    else: rr=max(.01,math.hypot(x,z));xx=x+rounding*x/rr;zz=z+rounding*z/rr
    yy=top+(bottom-top)*t;P.append([xx,yy,zz])
    angle=math.asin(max(-1,min(1,z/R)));U.append(((z+R)*1.1,.24+.33*t) if iscut or panel==0 else ((1+.06+.88*(z/R+1)/2)/3,.33+.20*t))
  for i in range(rows):
   for k in range(layers):
    q=i*(layers+1)+k;f=[q,q+layers+1,q+1,q+1,q+layers+1,q+layers+2];I.extend(f if sign==1 else f[::-1])
  prim.append(primitive(P,U,I,2 if panel==1 and not iscut else 3))
 doc['meshes'].append({'name':name,'primitives':prim});doc['nodes'].append({'name':name,'mesh':len(doc['meshes'])-1});doc['scenes'][0]['nodes'].append(len(doc['nodes'])-1)
for name,side,panel in [('Cookie',0,0),('LeftHalf',-1,0),('RightHalf',1,0),('Brownie',0,1)]:cookie(name,side,panel)
doc['buffers'][0]['byteLength']=len(bin)
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);bin+=b'\0'*((-len(bin))%4)
glb=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(bin))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin),b'BIN\0')+bin
(root/'assets'/'cookies.glb.gz').write_bytes(gzip.compress(glb,compresslevel=9,mtime=0))
print('GLB bytes',len(glb),'compressed',len(gzip.compress(glb,mtime=0)))
