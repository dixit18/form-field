// Software triangle rasterizer for devices without WebGL2.
export function software(T){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),W=canvas.width=720,H=canvas.height=544
 const image=ctx.createImageData(W,H),pixels=new Uint32Array(image.data.buffer),depth=new Float32Array(W*H)
 const vp=new T.Matrix4(),m=new T.Matrix4(),n=new T.Matrix3(),point=new T.Vector3(),normal=new T.Vector3(),color=new T.Color()
 let verts=new Float32Array(0),uv=new Float32Array(0),tex,tw,th
 const maps=new WeakMap()
 function bind(map){
  tex=null
  if(!map)return
  if(!maps.has(map)){
   let c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=map.image.width;c.height=map.image.height
   g.drawImage(map.image,0,0)
   maps.set(map,g.getImageData(0,0,c.width,c.height).data)
  }
  tex=maps.get(map);tw=map.image.width;th=map.image.height
 }
 function triangle(a,b,c,r,g,blue){
  const x=verts[a],y=verts[a+1],z=verts[a+2],u=verts[b]-x,v=verts[b+1]-y,w=verts[c]-x,h=verts[c+1]-y
  const det=u*h-w*v
  if(Math.abs(det)<.01)return
  const l=Math.max(0,Math.ceil(Math.min(x,x+u,x+w))),end=Math.min(W-1,Math.max(x,x+u,x+w))
  const top=Math.max(0,Math.ceil(Math.min(y,y+v,y+h))),bot=Math.min(H-1,Math.max(y,y+v,y+h))
  const dz=verts[b+2]-z,ez=verts[c+2]-z,k=verts[a+3],dk=verts[b+3]-k,ek=verts[c+3]-k
  const tx=uv[a],ty=uv[a+1],du=uv[b]-tx,dv=uv[b+1]-ty,eu=uv[c]-tx,ev=uv[c+1]-ty
  for(let j=top;j<=bot;j++){
   let i=j*W+l,alpha=((l-x)*h-(j-y)*w)/det,beta=((j-y)*u-(l-x)*v)/det
   for(let col=l;col<=end;col++,i++,alpha+=h/det,beta-=v/det){
    if(alpha<-.00001||beta<-.00001||alpha+beta>1.00001)continue
    const d=z+alpha*dz+beta*ez
    if(d>=depth[i])continue
    depth[i]=d
    let s=k+dk*alpha+ek*beta
    if(tex){
     const U=tx+du*alpha+eu*beta,V=ty+dv*alpha+ev*beta
     const index=4*((tw*(U-Math.floor(U))|0)+tw*(th*(V-Math.floor(V))|0))
     const scale=s/255
     pixels[i]=0xff000000|(Math.min(255,scale*blue*tex[index+2])<<16)|(Math.min(255,scale*g*tex[index+1])<<8)|Math.min(255,scale*r*tex[index])
     continue
    }
    pixels[i]=0xff000000|(Math.min(255,s*blue)<<16)|(Math.min(255,s*g)<<8)|Math.min(255,s*r)
   }
  }
 }
 return {domElement:canvas,setSize(){},render(scene,camera){
   depth.fill(2);pixels.fill(0)
   scene.updateMatrixWorld();camera.updateMatrixWorld()
   vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   scene.traverseVisible(o=>{
     if(!o.isMesh)return
     m.multiplyMatrices(vp,o.matrixWorld);n.getNormalMatrix(o.matrixWorld)
     const {position,normal:norm}=o.geometry.attributes,idx=o.geometry.index?.array
     if(verts.length<position.count*4)verts=new Float32Array(position.count*4)
     if(uv.length<verts.length)uv=new Float32Array(verts.length)
     const attr=o.geometry.attributes.uv
     bind(attr?o.material.map:null)
     const shiny=o.material.metalness>.7
     for(let i=0;i<position.count;i++){
       point.fromBufferAttribute(position,i).applyMatrix4(m)
       normal.fromBufferAttribute(norm,i).applyNormalMatrix(n)
       let j=i*4
       if(tex){uv[j]=attr.getX(i);uv[j+1]=attr.getY(i)}
       verts[j]=(1+point.x)*W/2;verts[j+1]=(1-point.y)*H/2;verts[j+2]=point.z
       const dot=-normal.x*.4+normal.y*.76+normal.z*.5
       const reflection=2*normal.z*normal.y
       verts[j+3]=shiny?.3+.65*Math.abs(normal.x)+.77*Math.pow(Math.abs(Math.cos(reflection*5+normal.x)),6):.64+.41*Math.max(0,dot)+.093*normal.y+.09*Math.max(0,normal.x)
     }
     color.copy(o.material.color).convertLinearToSRGB().multiplyScalar(255)
     const count=Math.min(idx?idx.length:position.count,o.geometry.drawRange.count)
     for(let i=0;i<count;i+=3)
       triangle((idx?idx[i]:i)*4,(idx?idx[i+1]:i+1)*4,(idx?idx[i+2]:i+2)*4,color.r,color.g,color.b)
   })
   ctx.putImageData(image,0,0)
 }}
}
