import numpy as np,trimesh as tr,fast_simplification as fs
v=[];f=[]
for l in open('base.obj'):
 s=l.split()
 if not s:continue
 if s[0]=='v':v.append(list(map(float,s[1:4])))
 if s[0]=='g':g=s[1]
 if s[0]=='f' and g=='body':
  ids=[int(p.split('/')[0])-1 for p in s[1:]]
  for i in range(2,len(ids)):f.append([ids[0],ids[i-1],ids[i]])
idx,inv=np.unique(f,return_inverse=True)
v=np.array(v)[idx]
v=(v+[0,8.1676,-.4])*[.103,.105,.102]
x,y,z=v.T
x*=1.12
a=(np.abs(x)>.24)&(y>.8)&(y<1.39)
x[a]*=.76
z[a]+=.05
z+=(1-np.clip(y/.93,0,1))*np.sign(x)*.112
for n,file in [(1380,'guard'),(248,'line')]:
 verts,faces=fs.simplify(v,inv.reshape(-1,3).astype(np.int32),target_count=n)
 m=tr.Trimesh(verts,faces)
 x,y,z=m.vertices.T
 c=np.full((len(x),4),[99,54,32,255],dtype=np.uint8)
 c[(y<.34)|(y>1.647)]=[44,32,26,255]
 c[(y>.39)&(y<1.42)&(abs(x)<.26)]=[61,55,43,255]
 c[(y>.86)&(y<1.12)&(abs(x)<.22)]=[59,36,24,255]
 m.visual.vertex_colors=c
 m.export('./'+file+'.glb',include_normals=True)
