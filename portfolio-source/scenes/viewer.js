import {landscape} from './landscape.js'
import {finish,lens} from './finish.js'
import {crystal} from './crystal.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {software} from './cpu.js'
const pi=Math.PI,{sin,cos}=Math, $=s=>document.querySelector(s)
const add=(p,o,x,y,z)=>{p.add(o);o.position.set(x,y,z);return o}
const group=p=>add(p,new T.Group,0,0,0)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const surface=document.createElement('canvas'),gl=surface.getContext('webgl2',{antialias:true,alpha:true})
const render=gl?new T.WebGLRenderer({canvas:surface,context:gl,antialias:true,alpha:true}):software({Matrix4:T.Matrix4,Matrix3:T.Matrix3,Vector3:T.Vector3,Color:T.Color})
const loader=new GLTFLoader()
let light
if(gl){
 render.toneMapping=T.ACESFilmicToneMapping
 render.toneMappingExposure=.97
 render.shadowMap.enabled=true
 render.shadowMap.type=T.PCFSoftShadowMap
}
function keylight(scene,color,intensity){
 const lamp=add(scene,new T.DirectionalLight(color,intensity),-3,5,6)
 lamp.castShadow=true
 lamp.shadow.mapSize.setScalar(innerWidth<760?512:1024)
 Object.assign(lamp.shadow.camera,{near:.5,far:18,left:-2.9,right:2.9,top:2.9,bottom:-2.9})
 lamp.shadow.camera.updateProjectionMatrix()
 lamp.shadow.normalBias=.009;lamp.shadow.bias=-.00015
}
function studio(scene){
 if(!gl)return
 if(!light){
  let w=512,h=256,map=new Uint16Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=y/h,j=(y*w+x)*4
   function strip(x,y,sw,sh,angle,gain){
    let dx=(u-x)*2,dy=v-y
    return gain*Math.exp(-(Math.pow((dx*cos(angle)+dy*sin(angle))/sw,8)+Math.pow((dy*cos(angle)-dx*sin(angle))/sh,8)))
   }
   const warm=strip(.735,.61,.157,.21,.46,3.8)+strip(.31,.34,.08,.25,-.48,2.7)
   const cold=strip(.19,.62,.038,.29,.12,7)+strip(.85,.39,.021,.27,-.17,6.4)
   const edge=strip(.53,.74,.28,.056,.04,4.4)+strip(.41,.5,.018,.15,0,3.5)
   // Equirectangular HDR sky with a warm sun, blue zenith and a studio fill.
   const elev=(v-.5)*pi,az=(u-.5)*2*pi
   const sun=Math.max(0,cos(elev)*cos(.32)*cos(az-1.43)+sin(elev)*sin(.32))
   const horizon=Math.exp(-Math.abs(elev)*8)
   const a=.008+.19*Math.pow(Math.abs(2*v-1),3)+.14*Math.exp(-Math.pow((v-.28)*16,2))
   for(let i=0;i<4;i++)map[j+i]=T.DataUtils.toHalfFloat(i===3?1:a+(.13+.15*i)*Math.max(0,sin(elev))+(.72-.14*i)*horizon+(1-.23*i)*(28*sun**420+.86*sun**18)+edge+warm*(1-.07*i)+cold*(.77+.123*i))
  }
  let texture=new T.DataTexture(map,w,h,T.RGBAFormat,T.HalfFloatType)
  texture.mapping=T.EquirectangularReflectionMapping;texture.needsUpdate=true
  let pm=new T.PMREMGenerator(render)
  light=pm.fromEquirectangular(texture).texture;pm.dispose();texture.dispose()
 }
 scene.environment=light;scene.environmentIntensity=.57
}
async function load(name){
 let {scene}=await loader.loadAsync(name+'.glb?v=finish2')
 // Combine the fixed geometry attached to each moving part by material.
 scene.updateMatrixWorld(true)
 const buckets=new Map()
 scene.traverse(o=>{
  if(!o.isMesh||o.name&&!/^mesh/i.test(o.name))return
  let parent=o.parent
  while(!parent.name&&parent.parent)parent=parent.parent
  const id=parent.uuid+o.material.uuid+!!o.geometry.index
  if(!buckets.has(id))buckets.set(id,[parent,[]])
  buckets.get(id)[1].push(o)
 })
 for(let [parent,list] of buckets.values()){
  if(list.length<2)continue
  let inv=parent.matrixWorld.clone().invert()
  const geo=mergeGeometries(list.map(o=>o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))))
  if(!geo)continue
  parent.add(new T.Mesh(geo,list[0].material));list.forEach(o=>o.removeFromParent())
 }
 scene.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=true;o.receiveShadow=true
  if(o.material.name==="fffaf4")o.material.color.multiplyScalar(.76)
  if(o.material.name==="111222")o.material.roughness=.54
  if(o.material.map)o.material.map.anisotropy=gl?Math.min(4,render.capabilities.getMaxAnisotropy()):1
  if(o.name==='stone'&&gl)o.material=crystal()
 })
 return scene
}
home()
if(gl)landscape(reduced)
function home(){
 const size=innerWidth<700?464:740
 render.setSize(size,size*680/900,false)
 const shoot=gl&&lens(render,surface.width,surface.height)
 const tasks=[]
 const watch=new IntersectionObserver(entries=>entries.forEach(e=>{e.target.active=e.isIntersecting;run()}))
 const configs=[['flight',.08,.31,5.87,'Fly the plane'],['book',-.29,.39,5.53,'Fold the mountains'],['chess',-.42,.36,6.38,'Move the knight'],['surat',-.4,.39,5.96,'Turn the city']]
 configs.push(['ring',-.49,.745,4.32,'Ring'],['watch',-.36,.16,4.98,'Watch'],['count',-.52,.39,4.99,'Chart'],['sign',-.27,.14,4.79,'Pen'])
 const targets=[...document.querySelectorAll('.stage img'),...document.querySelectorAll('.workmodel img')]
 const near=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(!e.isIntersecting)return
  near.unobserve(e.target);mount(targets.indexOf(e.target),e.target).catch(console.warn)
 }),{rootMargin:'340px'})
 targets.forEach(img=>near.observe(img))
 async function mount(i,img){
 const [name,yaw,pitch,width,label]=configs[i]
 const model=await load(name),scene=new T.Scene(),root=group(scene),rig=group(root)
 rig.add(model);studio(scene)
 const simulate=gl&&finish(model,i)
 let prevYaw,prevPitch,prevPhase
 const get=n=>model.getObjectByName(n),jet=get('jet')

 if(i>=4)scene.environmentIntensity=1.09
 function animate(t,k){
  if(!i){
   get('head').rotation.y=.28*sin(t*1.6);get('scarf').rotation.x=.12*sin(t*4)
   jet.rotation.z=.165+.035*sin(t*2);jet.rotation.x=.09+k*2*pi;jet.position.y=-.61+.065*sin(t*2)+.42*Math.abs(sin(pi*k))
  }else if(i===1){
   get('valley').scale.y=.13+.87*k;jet.position.x=sin(t*.79)*1.03;jet.position.y=1.63+.18*sin(t*1.58);jet.rotation.z=.27*cos(t*.79)
  }else if(i===2){
   let h=get('knight');h.position.set(-.7+1.4*k,.8*sin(pi*k),.7*k);h.rotation.z=sin(2*pi*k)*.12
  }else if(i===3){
   for(let j=0;j<4;j++)get('car'+j).position.x=((t*.57+j*1.1)%4-2)*(j%2?-1:1)
   get('city').rotation.y=k*pi
  }else if(i===4){
   const stone=get('stone')
   get('crown').position.y=1.37+k*.42;stone.position.y=k*.25
   const tint=gl?stone.material.uniforms.body.value:stone.material.color
   tint.setHex(0x438bff)
   model.rotation.z=-.36+.055*sin(t)
   model.position.y=.06-k*.31+.046*sin(1.55*t)
  }else if(i===5){
   get('hand0').rotation.z=1.04-t/6875
   get('hand1').rotation.z=-1.07-t/573
   get('hand2').rotation.z=-2.55-t*pi/30
   model.position.y=-.25
   model.rotation.z=.115
  }else if(i===6){
   for(let j=0;j<21;j++){
    let q=j%7,r=Math.floor(j/7)
    get('bar'+j).scale.y=.48+.16*q+.43-.28*r+.06*sin(t*2+j)
   }
  }else{
   for(let j=0;j<3;j++)get('doc'+j).rotation.z=(2-j)*(.17-.146*k)
   get('seal').scale.setScalar(.001+.999*Math.max(0,(k-.7)/.3))
   get('ink').visible=k>.03
   get('ink').geometry.setDrawRange(0,Math.floor(k*1152/3)*3)
   get('pen').position.set(-.68+k*.9+.074*sin(k*34.65),-.67+.16*sin(k*27.72)*Math.exp(-k*1.88),.21)
  }
 }
 scene.add(new T.HemisphereLight(0xfffffc,0x98adf0,1.02))
 keylight(scene,0xffebd3,2.32)
 add(scene,new T.DirectionalLight(0xfff7fa,1.65),4,3,-5)
 let camera=new T.PerspectiveCamera(24,900/680,.1,70)
 camera.position.z=width/(2*camera.aspect*Math.tan(pi/15))
 const button=document.createElement('button'),canvas=document.createElement('canvas'),tip=document.createElement('span')
 button.className='playground';canvas.width=size;canvas.height=Math.floor(size*680/900)
 button.setAttribute('aria-label',label+'. Drag or use arrow keys to rotate.')
 const ctx=canvas.getContext('2d')
 const updateTip=()=>tip.textContent='Drag to rotate   ·   tap to '+(i===1&&goal===0?'open the book':label.toLowerCase())
 let angle=yaw,aim=yaw,tilt=pitch,look=pitch,drag=null,k=i===1?1:0,goal=k,t=0,old=0
 updateTip()
 function act(){

   if(i===5||i===6||i===7&&goal){aim+=pi*.5}else if(!i){if(reduced.matches)aim+=pi/2;else {goal=Math.floor(k)+1;aim=yaw;look=pitch}}else goal=1-goal
   if(i===7&&goal){k=0}
   if(i===4)button.setAttribute('aria-pressed',String(!!goal));updateTip();run()
 }
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,aim,look]}
 button.onpointermove=e=>{
   if(drag){aim=drag[2]+(e.clientX-drag[0])*5/button.clientWidth;look=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.008,-.65,1.1)}
   else if(e.pointerType==='mouse'){let b=button.getBoundingClientRect();aim=yaw+((e.clientX-b.left)/b.width-.5)*.85;look=pitch+((e.clientY-b.top)/b.height-.5)*.36}
   run()
 }
 button.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6)act();drag=null}
 button.onpointercancel=()=>drag=null
 button.onpointerleave=()=>{if(!drag&&i===0&&Math.abs(aim-yaw)<.55){aim=yaw;look=pitch;run()}}
 button.onclick=e=>{if(!e.detail)act()}
 button.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();aim+=e.key==='ArrowRight'?.35:e.key==='ArrowLeft'?-.35:0;look+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0;run()}}
 function draw(now){
  if(!button.active)return
  if(!reduced.matches&&now-old<(gl?(drag?15:31):39)&&!drag)return
  let dt=Math.min((now-old)*.001,.05);old=now
  if(!reduced.matches)t+=dt
  const f=reduced.matches?1:1-Math.exp(-dt*15)

  angle+=(aim-angle)*f;tilt+=(look-tilt)*f
  k+=Math.sign(goal-k)*Math.min(Math.abs(goal-k),reduced.matches?100:dt*(i===0?.92:1.44))
  const a=Math.floor(k),b=k-a,phase=a+b*b*(3-2*b)
  
  const rect=button.getBoundingClientRect(),scroll=reduced.matches?0:(rect.top+rect.height/2-innerHeight/2)/innerHeight
  const reveal=T.MathUtils.smoothstep(scroll,0,.62)
  const sweep=i===7?(goal?phase:1-reveal):i===1?phase*(1-reveal*.92):i===4?Math.max(phase,reveal):phase
  animate(t,sweep)
  root.rotation.x=tilt+.24*scroll;rig.rotation.y=angle+.93*scroll+.042*sin(t)
  if(i===3)get('city').rotation.y+=scroll*.84
  if(i===2)get('knight').position.y+=reveal*.73
  root.position.y=i===0?-.13:i===1?-.36:i===2?.23:0
  if(i>=4){
   root.rotation.x=tilt+.09*scroll
   rig.rotation.y=angle+1.26*scroll+.16*sin(t*.57)
  }
  const spin=i===0?Math.abs(sin(phase*pi)):0
  const extra=Math.max(0,Math.abs(tilt)-(i>=4?.83:.39))
  const sideways=i===0?Math.abs(sin(angle)):0
  root.scale.setScalar((1-.21*spin)/(1+.39*extra+.16*sideways))
  if(gl){
   simulate(t,dt,phase,reduced.matches)
   const x=rig.rotation.y,y=root.rotation.x
   const shutter=reduced.matches||prevYaw==null?0:.012/Math.max(.008,dt)
   shoot(scene,camera,(x-prevYaw||0)*135*shutter,((y-prevPitch||0)*135+(phase-prevPhase||0)*(i===0?310:85))*shutter)
   prevYaw=x;prevPitch=y;prevPhase=phase
  }else render.render(scene,camera)
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(render.domElement,0,0,canvas.width,canvas.height)
 }

 if(i>=4)button.dataset.model=name
 if(i>=4){
  button.setAttribute('aria-label',label+'. Drag or use arrow keys to rotate. Press to animate.')

  button.append(canvas)
 }else button.append(canvas,tip)
 img.replaceWith(button);watch.observe(button);draw.button=button;tasks.push(draw)
}
let raf=0
function run(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function frame(now){raf=0;for(const draw of tasks)draw(now);if(!reduced.matches&&tasks.some(draw=>draw.button.active))run()}
document.addEventListener('visibilitychange',run)
reduced.addEventListener('change',run)

}
