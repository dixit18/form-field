import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {surfaceMaps} from './finish.js'

const {sin,cos,PI,abs,min,max,exp,sqrt}=Math,{lerp,smoothstep,clamp}=T.MathUtils
const tau=PI*2
// Directional studio strips and a blue hour horizon in linear HDR.
function panorama(){
 const w=256,h=128,p=new Uint16Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i/w*tau,y=j/h-.5
  const horizon=exp(-y*y*145),beam=(a,b,c)=>exp(-((sin(x+a+b*y)/c)**2))
  const strip=beam(.74,1,.094)*5+beam(1.23,-.48,.036)*14+beam(-.46,.3,.25)*1.6
  const daylight=exp(-((y-.22)**2)*30)
  const rgb=[.015+.23*horizon+.08*daylight+strip*.41,.033+.8*horizon+.22*daylight+strip*.64,.09+2*horizon+.62*daylight+strip,1]
  for(let c=0;c<4;c++)p[(j*w+i)*4+c]=T.DataUtils.toHalfFloat(rgb[c])
 }
 const t=new T.DataTexture(p,w,h,T.RGBAFormat,T.HalfFloatType)
 t.minFilter=t.magFilter=T.LinearFilter;t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true
 return t
}
export function landscape(reduced){
 const $=s=>document.querySelector(s),canvas=$('#world')
 if(!canvas)return
 const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'})
 if(!context)return
 const renderer=new T.WebGLRenderer({canvas,context})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53.13,1,.1,45)
 camera.position.z=8
 scene.environment=panorama();scene.environmentIntensity=.74
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const lamp=new T.DirectionalLight(0xd6edff,2.2)
 lamp.position.set(-4,7,4);lamp.castShadow=true;lamp.shadow.mapSize.setScalar(innerWidth<760?512:1024)
 Object.assign(lamp.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.1,far:26})
 lamp.shadow.camera.updateProjectionMatrix();lamp.shadow.normalBias=.018
 const rim=new T.PointLight(0x3a89ff,52,13)
 scene.add(lamp,rim)
 const [grain,normal,displacement]=surfaceMaps()
 const gloss=new T.MeshPhysicalMaterial({color:0x3964bd,metalness:.89,roughness:.32,clearcoat:.87,clearcoatRoughness:.18,roughnessMap:grain,aoMap:grain,normalMap:normal,normalScale:new T.Vector2(.12,.12)})
 const neon=new T.MeshStandardMaterial({color:0x6db9ff,emissive:0x4589ff,emissiveIntensity:1.7})
 const count=innerWidth<760?104:164
 const ribs=new T.InstancedMesh(new RoundedBoxGeometry(1,1,1,1,.16),gloss,count)
 const lights=new T.InstancedMesh(new T.BoxGeometry(),neon,count)
 ribs.castShadow=ribs.receiveShadow=true
 for(const m of [ribs,lights]){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)}
 const o=new T.Object3D()
 const stone=new T.MeshPhysicalMaterial({color:0x112858,metalness:.57,roughness:.79,clearcoat:.64,clearcoatRoughness:.22,roughnessMap:grain,normalMap:normal,normalScale:new T.Vector2(.45,.45),aoMap:grain,displacementMap:displacement,displacementScale:.12})
 stone.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   float wet=smoothstep(.28,.68,texture2D(roughnessMap,vRoughnessMapUv*.53).b);
   roughnessFactor=mix(roughnessFactor,.13,wet);`).replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
   material.clearcoat*=wet;`)
 }
 const density=innerWidth<760?64:108
 const terrain=new T.PlaneGeometry(32,20,density,52)
 terrain.rotateX(-PI/2)
 const positions=terrain.attributes.position,uv=terrain.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6,uv.getY(i)*4)
 const hills=new T.Mesh(terrain,stone);hills.receiveShadow=true;hills.frustumCulled=false;hills.position.z=-5
 scene.add(hills)
 // Ray integration ends at the nearest visible surface. The type is a separate DOM layer.
 const rt=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1)})
 const pass=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={colorTex:{value:rt.texture},zTex:{value:rt.depthTexture},focus:{value:new T.Vector4()},px:{value:new T.Vector2()},phase:{value:new T.Vector4()},tint:{value:new T.Color()},seed:{value:0},windowH:{value:1},windowW:{value:1}}
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;
 uniform vec2 px;
 uniform vec4 phase,focus;
 uniform float seed,windowH,windowW;
 uniform vec3 tint;
 uniform sampler2D colorTex,zTex;
 void main(){
  float d=4.5/(45.-texture2D(zTex,v).r*44.9);
  vec2 p=(v-focus.xy)*vec2(focus.z,1.);
  float r=length(p)/focus.w;
  float time=phase.x;
  vec3 col=texture2D(colorTex,v).rgb;
  if(d<44.){
   vec2 q=vec2(.85,.52);
   float blur=smoothstep(1.2,6.,abs(d-8.))*2.7;
   for(int i=0;i<5;i++){
    q=mat2(-.737,.676,-.676,-.737)*q;
    col+=texture2D(colorTex,v+px*(blur*q+vec2(p.y,-p.x)*phase.y*(float(i)-2.))).rgb;
   }
   col/=6.;
   col=col/(1.+col)*.9;
  }
  float stepSize=min(16.,d)*.125,trans=1.,scatter=0.;
  vec3 ray=normalize(vec3(p,-1.));
  for(int i=0;i<8;i++){
   vec3 w=ray*(float(i)+.5)*stepSize;
   float fog=.018+.009*sin(2.*w.x+time*.42+sin(w.z+seed)+w.y);
   float shaft=pow(.5+.5*cos(w.x*4.+w.y*2.8+time*.23+w.z*.28),4.);
   float tr=exp(-fog*stepSize);
   scatter+=trans*(1.-tr)*(.14+shaft)*exp(-dot(w.xy,w.xy)*.046);
   trans*=tr;
  }
  float edge=smoothstep(.48,1.,r);
  vec3 light=tint*(scatter*.37+.09*exp(-pow(abs(r-1.),2.)*9.));
  col=col*trans*mix(vec3(.57,.81,1.23),vec3(1.,1.,1.04),col.g)+light;
  float mask=mix(.11,1.,smoothstep(.37,.94,r));
  float tail=1.-smoothstep(1.25,2.18,r);
  mask*=mix(.025+.975*tail,1.,phase.z);
  float around=length(p/vec2(windowW*1.28,windowH*1.02));
  mask*=mix(1.-.96*smoothstep(.54,1.21,around),1.,phase.z);
  mask*=mix(.86,1.,phase.w);
  mask*=mix(1.-.83*smoothstep(windowH*.8,windowH*1.17,abs(p.y)),1.,phase.z);
  col=pow(max(col,vec3(0.)),vec3(.89))*mask;
  gl_FragColor=vec4(vec3(.0012,.0019,.0044)+col*.64,1.);
  #include <colorspace_fragment>
 }`
 })))
 let w,h,anchors=[],raf=0,last=0,start=0,prev=0,scroll=0,dirty=true,slow=0,res=1
 let shift=0,px=0,py=0,mx=0,my=0,impulse=0,v=0,bounce=0,seed=0,target=0,touch=0
 const themes=[0x185be2,0x009ba8,0x8448ee,0x386aff]
 const shade=new T.Color(),accent=new T.Color()
 function size(){
  const ratio=min(1.15,sqrt((w<760?224000:470000)/(w*h)))*res
  renderer.setSize(w*ratio,h*ratio,false);rt.setSize(canvas.width,canvas.height)
  u.px.value.set(1/canvas.width,1/canvas.height)
 }
 function measure(){
  if(w!==canvas.clientWidth||h!==canvas.clientHeight){
   w=canvas.clientWidth;h=canvas.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();size()
  }
  const mobile=w<=820,els=['#intro','#plane','#ring .workmodel','#watch .workmodel','#count .workmodel','#stamp .workmodel',...(mobile?['.interests article:nth-child(1) .stage','.interests article:nth-child(2) .stage','.interests article:nth-child(3) .stage']:['.interests']),'.orbit','#contact']
  anchors=els.map((sel,i)=>{
   const el=$(sel),box=el.getBoundingClientRect(),portrait=!i||i===els.length-1
   const top=el.classList.contains("stage")?el.offsetTop+(el.offsetParent?.getBoundingClientRect().top||0)+scrollY:box.top+scrollY
   const y=top+el.offsetHeight*(portrait?(i?.35:.45):sel==='.interests'?.34:.46)
   const radius=portrait?min(w*.475,h*(i?.265:.34)):min(el.offsetWidth*(sel==='.interests'?.38:.49),h*.36)
   return {x:box.left+box.width*.5,y,radius,span:el.offsetWidth*.5,safe:portrait?h:el.offsetHeight*.53,portrait:+portrait,work:el.dataset.model,kind:(mobile?[0,1,2,2,2,2,3,4,5,6,7]:[0,1,2,2,2,2,3,6,7])[i]}
  })
  dirty=true;wake()
 }
 const simulation=Array.from({length:count},()=>({y:0,v:0}))
 function draw(ms){
  raf=0
  if(document.hidden||!anchors.length)return
  const still=reduced.matches,delta=ms-last
  if(!still&&delta<((dirty||impulse>.1)?15:32)){wake();return}
  if(!start){start=ms;scroll=prev=scrollY}
  const dt=min(.065,delta*.001),t=still?0:(ms-start)*.001
  if(!still&&delta>56&&res>.64&&++slow>10){res-=.14;slow=0;size()}
  if(delta<49)slow=0
  dirty=false;last=ms
  const f=still?1:1-exp(-dt*19)
  prev=scroll;scroll+=f*(scrollY-scroll);scroll=clamp(scroll,scrollY-h*.07,scrollY+h*.07)
  const velocity=still?0:clamp((scroll-prev)/h/max(dt,.01),-4,4)
  px+=f*(mx-px);py+=f*(my-py)
  if(ms-touch>1300){mx=my=0}
  seed+=(target-seed)*(still?1:1-exp(-dt*4.6))
  impulse*=exp(-dt*2.8)
  const travel=scroll/h
  // A damped suspension keeps the sculpted band moving after a flick.
  for(let left=dt;left>0;left-=1/120){
   const step=min(left,1/120)
   v+=step*(velocity*3-62*bounce-10*v);bounce+=step*v
  }
  const mid=scroll+h*.5
  let best=anchors[0],second=anchors[0],distance=Infinity,weight=0
  for(const a of anchors){
   const gap=abs(mid-a.y)
   if(gap<distance){best=a;distance=gap}
  }
  const j=anchors.indexOf(best)
  second=anchors[clamp(j+(mid>best.y?1:-1),0,anchors.length-1)]
  if(best!==second)weight=.5*smoothstep(distance/max(1,abs(second.y-best.y)),.23,.5)
  const val=k=>lerp(best[k],second[k],weight)
  const portrait=val('portrait'),kind=val('kind')
  const cx=val('x')/w,cy=(val('y')-scroll)/h
  const r=val('radius')/h
  const x=(cx-.5)*8*w/h,y=(.5-cy)*8
  const s=seed*4.18+kind*.89,turn=travel*1.12+t*.085+px*.31
  shade.setHex(themes[Math.floor(seed)%4]).lerp(accent.setHex(themes[Math.ceil(seed)%4]),seed%1)
  gloss.color.copy(shade);rim.color.copy(shade);neon.emissive.copy(shade).multiplyScalar(2)
  rim.position.set(x+px*3,y+1+py,2)
  const work=best.work
  const nextShift=({ring:0,watch:1.5,count:3,stamp:4.5}[work]||0)*max(0,1-abs(kind-2))
  shift+=f*(nextShift-shift)
  const amp=.104+.024*(1-portrait)+impulse*.09
  const shape=n=>max(0,1-abs(kind-n))
  const wing=shape(1),gem=shape(2),pages=shape(3),knight=shape(4),city=shape(5),code=shape(6)
  const oval=w/h<.8?1.23:1
  const width=8*r
  const pad=w/h<.8?1-.07*portrait:1
  const height=lerp(.68,oval,portrait)
  for(let i=0;i<count;i++){
   const a=i*tau/count+turn,c=cos(a),b=sin(a)
   const groove=sin(3*a+s+shift+t*.24)+.48*sin(7*a-s+t*.32)+.22*cos(13*a+s)
   const wave=.5+.5*sin(a*5+s+shift)
   const spring=simulation[i],goal=still?0:impulse*max(0,1-Math.hypot((cx+c*r*h/w-.5)*2-px,(.5-cy+b*r)*2+py)*2)
   spring.v+=(goal-spring.y)*dt*95;spring.v*=exp(-dt*9);spring.y+=spring.v*dt
   const length=r*8*(.074+.27*wave*wave+.064*groove+.45*spring.y)
   const radius=r*8*(1+groove*amp*.56+.08*spring.y)+length*.4
   // One set of GPU instances moves between a portrait frame, contrails,
   // a faceted setting, a folded skyline and two opposing toolkit spirals.
   const side=i<count/2?1:-1
   const line=4*(i%(count/2))/count-1
   const fold=sin(PI*line+turn)
   const spans=wing+pages+knight+city+code
   const diamond=1/(abs(c)+abs(b))
   const lateral=c*radius*lerp(1,diamond,gem)*pad
   const vertical=b*radius*height*lerp(1,diamond,gem)
   const X=(1-spans)*lateral+width*line*(wing*1.52+pages*1.5+city*1.27+code*1.24+knight*1.24)
   const Y=(1-spans)*vertical+width*(
    wing*(.22*fold+line*.19+side*.17)+pages*(side*.19+.33*abs(sin(line*5+turn))-.14)+
    knight*side*(.48-.33*line*line)+city*(side*.1+.25*cos(line*6+turn))+
    code*side*(.49*sin(4*line+turn)))
   const z=code*side*cos(4*line+turn)*.65+.46*sin(3*a+s)+.48*b*py+.5*c*px+.39*sin(turn+a*2)
   const scale=1-z/8
   o.position.set((x+X)*scale,(y+Y+bounce*.62)*scale,z)
   o.rotation.set(.28*b+py*.39,.42*sin(2*a+s+shift)+px*.45,(1-spans)*(a-PI/2+.38*sin(2*a+s)+.18*groove)+spans*(.4*fold+side*.12))
   o.scale.set(r*8*tau/count*.64,max(.025,length*(1-.43*wing-.27*pages)+city*width*.24*wave),r*(.38+.35*wave))
   o.updateMatrix();ribs.setMatrixAt(i,o.matrix)
   o.translateY(length*.5);o.scale.y=.013+.024*wave;o.scale.x*=.81;o.scale.z*=1.01
   o.updateMatrix();lights.setMatrixAt(i,o.matrix)
  }
  ribs.instanceMatrix.needsUpdate=lights.instanceMatrix.needsUpdate=true
  // Deform the terrain in world coordinates so it survives reversing the scroll.
  for(let i=0;i<positions.count;i++){
   const X=positions.getX(i),Z=positions.getZ(i),z=Z+travel*4.6+t*.19
   const a=X*.61+sin(z*.41+seed)+s
   const ridge=.48*sin(a)+.26*cos(X*1.1-z*.76)+.16*sin(X*1.66+z*1.52+s)
   const ripple=Math.hypot(X-px*4*w/h,Z+py*4)
   positions.setY(i,-2.35+ridge+.82*sin(z*.39+s)+.42*cos(a+z*.77)+impulse*sin(ripple*4-t*5)/(1+.29*ripple))
  }
  positions.needsUpdate=true;terrain.computeVertexNormals()
  u.focus.value.set(cx,1-cy,w/h,r)
  u.phase.value.set(t,velocity*2.8,portrait,1-portrait)
  u.windowW.value=val("span")/h;u.windowH.value=val('safe')/h;u.seed.value=seed;u.tint.value.copy(shade)
  renderer.setRenderTarget(rt);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(pass,flat)
  document.documentElement.classList.add('live')
  if(!still)wake()
 }
 function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
 function pointer(e){
  if(reduced.matches)return
  mx=e.clientX/w*2-1;my=e.clientY/h*2-1;touch=performance.now()
  impulse=e.type==='pointerdown'?1:max(.55,impulse);wake()
 }
 $('#intro').addEventListener('click',e=>{
  if(e.target.closest('a,button')||reduced.matches)return
  target++;impulse=1;dirty=true;wake()
 })
 for(const name of ['pointermove','pointerdown'])addEventListener(name,pointer,{passive:true})
 addEventListener('scroll',()=>{dirty=true;wake()},{passive:true})
 addEventListener('resize',measure)
 document.addEventListener('visibilitychange',wake)
 document.addEventListener('workchange',measure)
 reduced.addEventListener('change',measure)
 const observer=new ResizeObserver(measure)
 document.querySelectorAll('main,section,#world').forEach(el=>observer.observe(el))
 measure()
}
