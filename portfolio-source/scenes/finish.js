import * as T from 'three'

// Tileable, multi-scale surface. Pack occlusion, roughness and relief together.
let maps
export function surfaceMaps(){
 const n=256, heights=new Float32Array(n*n)
 let seed=45
 for(let size=8;size<=256;size*=2){
  const grid=Float32Array.from({length:size*size},()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)-.5)
  const g=(x,y)=>grid[x%size+y%size*size]
  for(let i=0;i<n*n;i++){
   const u=(i%n)*size/n,v=(i>>8)*size/n,x=u|0,y=v|0
   const mix=T.MathUtils.lerp,s=a=>a*a*(3-2*a)
   heights[i]+=mix(mix(g(x,y),g(x+1,y),s(u-x)),mix(g(x,y+1),g(x+1,y+1),s(u-x)),s(v-y))*.22
  }
 }
 const pack=new Uint8ClampedArray(n*n*4),normal=pack.slice(),relief=pack.slice()
 for(let i=0;i<n*n;i++){
  const h=(x,y)=>heights[((i+x)&255)+(((i>>8)+y)&255)*256]
  const a=h(0,0)
  pack.set([246+80*a,209+177*a,128+269*a,255],4*i)
  relief.set([128+269*a,0,0,255],4*i)
  normal.set([128+190*(h(-1,0)-h(1,0)),128+190*(h(0,-1)-h(0,1)),255,255],4*i)
 }
 return [pack,normal,relief].map(data=>{
  const m=new T.DataTexture(new Uint8Array(data.buffer),n,n)
  m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true
  m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true
  return m
 })
}
export function finish(model,index){
 const [grain,normal,relief]=maps??=surfaceMaps(),cache=new Map(),mountains=[]
 model.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshStandardMaterial||!o.geometry.attributes.uv)return
  const src=o.material,peak=index===1&&src.name==='395bbc'
  const coated=src.metalness>.45||['395bbc','10266e','111227'].includes(src.name)
  if(!cache.has(src)){
   let m=src.clone()
   if(coated){
    m=new T.MeshPhysicalMaterial()
    T.MeshStandardMaterial.prototype.copy.call(m,src)
    m.defines.PHYSICAL=""
    m.clearcoat=.52;m.clearcoatRoughness=.18
   }
   m.roughnessMap??=grain;m.aoMap??=grain
   if(!m.normalMap){m.normalMap=normal;m.normalScale.setScalar(peak?.78:coated?.16:.31)}
   if(peak){m.displacementMap=relief;m.displacementScale=.045;m.displacementBias=-.0225}
   cache.set(src,m)
  }
  o.material=cache.get(src)
  if(peak){
   const pos=o.geometry.attributes.position
   mountains.push({pos,base:pos.array.slice()})
   o.frustumCulled=false
  }
 })
 const springs=index===3?Array.from({length:4},(_,i)=>{
  const car=model.getObjectByName('car'+i)
  return {car,y:car.position.y,front:0,rear:0,vf:0,vr:0}
 }):[]
 return (time,dt,k,still)=>{
  // Move vertices by their original coordinates so adjacent faces stay joined.
  for(const {pos,base} of mountains){
   for(let i=0;i<base.length;i+=3){
    const x=base[i],y=base[i+1],z=base[i+2]
    pos.array[i+1]=y+.095*Math.sin(y*3.45)*Math.sin(5*x+time*1.4+3*k)*Math.cos(4*z+time*.7)
   }
   pos.needsUpdate=true
  }
  for(const s of springs){
   const road=x=>.034*Math.exp(-(((Math.abs(x)-.86)/.075)**2))+.005*Math.sin(14*x)
   const x=s.car.position.x
   const a=road(x+.111),b=road(x-.111)
   for(let left=still?0:dt;left>0;left-=1/120){
    const h=Math.min(left,1/120)
    s.vf+=h*(390*(a-s.front)-16*s.vf)
    s.vr+=h*(390*(b-s.rear)-16*s.vr)
    s.front+=s.vf*h;s.rear+=s.vr*h
   }
   s.car.position.y=s.y+(s.front+s.rear)*.5
   s.car.rotation.z=Math.atan2(s.front-s.rear,.222)
  }
 }
}

// One shared depth buffer for all visible illustrations. Keep text outside the pass.
export function lens(renderer,w,h){
 const target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const uniforms={image:{value:target.texture},depthMap:{value:target.depthTexture},
  focus:{value:10},velocity:{value:new T.Vector2()},pixel:{value:new T.Vector2(1/w,1/h)}}
 const pass=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;
 uniform sampler2D image,depthMap;
 uniform float focus;
 uniform vec2 velocity,pixel;
 float depth(vec2 p){return 7./(70.-texture2D(depthMap,p).x*69.9);}
 void main(){
  float d=depth(v);
  vec4 src=texture2D(image,v);
  if(d>65.&&src.a==0.){gl_FragColor=vec4(0.);return;}
  float coc=smoothstep(.54,2.4,abs(d-focus))*2.8;
  vec4 sum=src*2.;
  float weight=2.,occ=0.;
  vec2 dir=vec2(.94,.34);
  for(int i=0;i<8;i++){
   dir=mat2(-.737,.676,-.676,-.737)*dir;
   float u=(float(i)+.5)/8.;
   vec2 q=v+pixel*(dir*(.57+coc*sqrt(u))+velocity*(u-.5));
   float dz=d-depth(v+pixel*dir*(3.+9.*u));
   occ+=smoothstep(.012,.11,dz)*(1.-smoothstep(.15,.55,dz));
   float keep=smoothstep(-.45,-.02,d-depth(q));
   sum+=texture2D(image,q)*keep;
   weight+=keep;
  }
  vec3 col=sum.rgb/weight*(1.-occ*.055);
  float l=dot(col,vec3(.213,.715,.072));
  col=mix(vec3(l),col,1.06);
  col*=mix(vec3(.87,.99,1.19),vec3(1.08,1.015,.95),smoothstep(.04,.91,l));
  gl_FragColor=vec4(max(col,vec3(0.)),src.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
 })))
 return (scene,cam,dx,dy)=>{
  uniforms.focus.value=cam.position.z-.37
  uniforms.velocity.value.set(dx,dy).clampLength(0,11)
  renderer.setRenderTarget(target);renderer.render(scene,cam)
  renderer.setRenderTarget(null);renderer.render(pass,camera)
 }
}
