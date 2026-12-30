import {software} from './cpu.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const pi=Math.PI,sin=Math.sin,cos=Math.cos,V=(...a)=>new T.Vector3(...a)
const blue=0x1b4ce0,navy=0x10266e,ink=0x1a1830,gold=0xe7a642,white=0xfff8e6,sky=0x78bdff,red=0xff5b30,skin=0xba683c
const mats=new Map()
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
function group(p,...args){return add(p,new T.Group(),...args)}
function mesh(p,c,g,...pos){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===gold?.32:.58,metalness:c===gold?.35:.05,side:T.DoubleSide}))
 return add(p,new T.Mesh(g,mats.get(c)),...pos)
}
function box(p,c,x,y,z,w,h,d,r=0){return mesh(p,c,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z)}
function ball(p,c,x,y,z,w,h=w,d=w){let m=mesh(p,c,new T.SphereGeometry(1,18,12),x,y,z);m.scale.set(w,h,d);return m}
function tube(p,c,a,b,r,s=r,n=12){
 const x=V(...a),y=V(...b),v=y.clone().sub(x)
 let m=mesh(p,c,new T.CylinderGeometry(s,r,v.length(),n),...x.lerp(y,.5).toArray())
 m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m
}
function tri(p,c,...points){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals();return mesh(p,c,g)
}
function paper(p,size,x,y,z){
 let a=group(p,x,y,z);a.scale.setScalar(size)
 for(let s of [-1,1]){
  let tip=[2.55,.13,0],fold=[-1.83,.02,s*.18],end=[-2.4,.21,s*1.46]
  tri(a,s>0?blue:0x427aff,tip,fold,end)
  tri(a,navy,tip,fold,[-1.76,-.72,0])
  tri(a,0x113bbd,tip,[-1.76,-.72,0],[-1.48,-.08,s*.12])
  tube(a,0x80a9ff,end,tip,.012,.002,5)
 }
 return a
}
function flight(p){
 const jet=paper(p,1,0,-.61,0)
 const pilot=group(jet,-.37,.175,.49)
 pilot.rotation.y=.51
 const coat=0xffbb39
 ball(pilot,coat,0,.48,0,.37,.53,.29)
 for(let s of [-1,1]){
  tube(pilot,ink,[s*.16,.14,0],[s*.23,.12,.53],.159,.137)
  tube(pilot,ink,[s*.23,.12,.53],[s*.27,-.27,.86],.14,.097)
  ball(pilot,ink,s*.23,.12,.53,.14)
  box(pilot,white,s*.27,-.29,.95,.24,.19,.42,.085)
  box(pilot,blue,s*.27,-.36,.95,.25,.052,.42,.021)
  tube(pilot,coat,[s*.26,.78,0],[s*.42,.39,.19],.134,.102)
  tube(pilot,coat,[s*.42,.39,.19],[s*.24,.39,.49],.106,.079)
  ball(pilot,coat,s*.42,.39,.19,.105)
  ball(pilot,skin,s*.22,.39,.5,.086)
 }
 const head=group(pilot,0,1.18,0)
 ball(head,skin,0,0,0,.365,.41,.34)
 ball(head,ink,0,.13,-.117,.397,.4,.337)
 for(let i=0;i<8;i++)ball(head,ink,.29*cos(i*.8),.32+sin(i*3)*.041,.197*sin(i*.8),.166,.159,.17)
 for(let s of [-1,1]){
  ball(head,skin,s*.35,-.02,0,.075,.1,.07)
  ball(head,ink,s*.15,0,.32,.028,.052,.031)
  mesh(head,ink,new T.TorusGeometry(.127,.016,8,32),s*.15,0,.348)
  tube(head,ink,[s*.28,.012,.34],[s*.36,.02,0],.014)
 }
 box(head,ink,0,.024,.35,.063,.024,.02)
 ball(head,skin,0,-.07,.343,.05,.039,.049)
 mesh(head,ink,new T.TorusGeometry(.071,.009,6,16,1.65),0,-.09,.314).rotation.z=-2.41
 box(pilot,0xb2c3de,0,.298,.54,.83,.04,.49,.018)
 const lid=box(pilot,0x8296b8,0,.54,.83,.84,.51,.044,.022);lid.rotation.x=.23
 ball(pilot,white,0,.54,.855,.055,.055,.021)
 const scarf=group(pilot,0,.855,-.12)
 ball(pilot,red,0,.856,0,.32,.108,.32)
 const path=new T.CatmullRomCurve3([[0,0,0],[-.08,.04,-.44],[.07,.18,-.83],[-.19,.07,-1.28]].map(v=>V(...v)))
 mesh(scarf,red,new T.TubeGeometry(path,22,.067,6,false))
 return (t,k)=>{head.rotation.y=.28*sin(t*1.6);scarf.rotation.x=.12*sin(t*4);jet.rotation.z=.165+.035*sin(t*2);jet.rotation.x=.09+k*2*pi;jet.position.y=-.61+.065*sin(t*2)+.42*Math.abs(sin(pi*k))}
}
function book(p){
 const island=group(p,0,-.26,0)
 for(const s of [-1,1]){
  const half=group(island);half.rotation.z=s*.11
  box(half,navy,s*1.04,-.22,0,2.11,.14,2.7,.06)
  for(let i=0;i<5;i++)box(half,i%2?0xe6c895:white,s*1.01,-.115+i*.052,0,2,.049,2.57,.018)
  for(let i=0;i<5;i++)box(half,0xceac74,s*1.02,.123,.57+i*.1,1.36-.13*(i%2),.009,.015)
 }
 const world=group(island,0,.1,-.26)
 for(const [x,z,h] of [[-.95,-.48,1.03],[.63,-.46,1.39],[-.16,-.52,1.79],[1.25,.16,.85]]){
  tube(world,blue,[x,0,z],[x,h,z],h*.52,0,5)
  tube(world,white,[x,h*.69,z],[x,h+.02,z],h*.17,0,5)
 }
 for(let i=0;i<11;i++){
  let x=-1.7+i*.32,z=.36+sin(i*4)*.21,h=.31+.36*(.5+.5*sin(i*7.5))
  tube(world,gold,[x,0,z],[x,.3,z],.044)
  tube(world,i%2?navy:0x148e98,[x,.18,z],[x,.18+h,z],.19,0,7)
 }
 const jet=paper(world,.19,0,1.6,.5)
 return (t,k)=>{world.scale.y=.13+.87*k;jet.position.x=sin(t*.79)*1.03;jet.position.y=1.63+.18*sin(t*1.58);jet.rotation.z=.27*cos(t*.79)}
}
function chess(p){
 const board=group(p,0,-.96,0)
 box(board,navy,0,-.16,0,3.61,.24,3.61,.08)
 box(board,gold,0,-.086,0,3.59,.036,3.59)
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)box(board,(i+j)%2?0x2847a3:white,(i-2)*.7,0,(j-2)*.7,.699,.078,.699,.012)
 const h=group(board)
 for(const [y,r,s,d,c] of [[.13,.56,.55,.16,navy],[.24,.56,.51,.065,gold],[.37,.49,.32,.25,blue],[.54,.42,.42,.09,gold]])tube(h,c,[0,y-d/2,0],[0,y+d/2,0],r,s,32)
 const outline=[[-.44,.62],[-.62,1.05],[-.64,1.49],[-.45,1.96],[-.13,2.2],[.08,2.24],[.28,2.49],[.34,2.16],[.54,2.06],[.62,1.83],[.95,1.54],[.88,1.34],[.67,1.31],[.21,1.47],[.12,1.33],[.34,.94],[.32,.62]]
 const sh=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
 mesh(h,blue,new T.ExtrudeGeometry(sh,{depth:.36,bevelSize:.052,bevelThickness:.065,bevelSegments:3}),0,0,-.18)
 for(let s of [-1,1]){
  ball(h,gold,.404,1.932,s*.25,.075,.055,.02)
  ball(h,ink,.811,1.526,s*.25,.038,.028,.015)
  if(s===1)for(let i=0;i<5;i++)tube(h,navy,[-.23-i*.087,2.11-i*.21,0],[-.69-i*.066,1.91-i*.245,0],.183,0,5)
  tube(h,gold,[.18,1.49,s*.265],[.43,1.72,s*.265],.025)
  tube(h,gold,[.43,1.72,s*.265],[.68,1.36,s*.265],.025)
 }
 h.scale.setScalar(.86)
 return (t,k)=>{h.position.set(-.7+1.4*k,.8*sin(pi*k),.7*k);h.rotation.z=sin(2*pi*k)*.12}
}
function surat(p){
 const base=group(p,0,-.56,0)
 box(base,navy,0,-.18,0,4.4,.36,3.1,.16)
 box(base,0x3395db,0,0,0,4.37,.09,3.06,.045)
 for(let s of [-1,1]){
  box(base,0x8bc89c,s*1.68,.09,0,1,.18,3,.07)
  for(let i=0;i<6;i++){
   const x=s*(1.45+.43*(i%2)),z=-1.22+Math.floor(i/2)*.48,h=.45+.7*(.5+sin(i*8+s)*.5)
   box(base,i%2?white:0x81a9e7,x,h/2+.17,z,.35,h,.37,.025)
   for(let j=.31;j<h+.15;j+=.165)box(base,blue,x,j,z+.189,.262,.068,.01)
  }
  for(let x of [1.42,1.91])for(let z of [.83,1.19]){
   tube(base,0x784223,[x*s,.16,z],[x*s,.48,z],.038)
   ball(base,0x139772,x*s,.53,z,.14,.21,.14)
  }
  const a=s*.83
  for(let z of [.09,.67]){
   tube(base,white,[a,0,z],[a,1.82,.38],.064,.034)
   for(let i=-5;i<=5;i++)if(i)tube(base,white,[a,1.31+Math.abs(i)*.094,.38],[a+i*.158,.355,z],.009)
  }
 }
 box(base,white,0,.28,.38,4.36,.12,.64)
 box(base,ink,0,.347,.38,4.36,.02,.54)
 for(let i=-9;i<=9;i++)box(base,gold,i*.22,.36,.38,.12,.01,.022)
 const cars=[red,sky,gold,white].map((c,i)=>{
  let car=group(base,0,.415,i%2?.51:.25)
  box(car,c,0,0,0,.225,.093,.109,.02);box(car,navy,0,.06,0,.12,.055,.09,.01);return car
 })
 return (t,k)=>{cars.forEach((c,i)=>c.position.x=((t*.57+i*1.1)%4-2)*(i%2?-1:1));base.rotation.y=k*pi}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const surface=document.createElement('canvas'),gl=surface.getContext('webgl2',{antialias:true,alpha:true})
const render=gl?new T.WebGLRenderer({canvas:surface,context:gl,antialias:true,alpha:true}):software({Matrix4:T.Matrix4,Matrix3:T.Matrix3,Vector3:T.Vector3,Color:T.Color})
render.setSize(900,680,false)
const targets=[document.querySelector('#plane img'),...document.querySelectorAll('.thought img')]
const tasks=[]
const watch=new IntersectionObserver(entries=>entries.forEach(e=>{e.target.active=e.isIntersecting;run()}))
const configs=[[flight,.08,.31,5.87,'Fly the plane'],[book,-.29,.39,5.53,'Fold the mountains'],[chess,-.42,.36,6.38,'Move the knight'],[surat,-.4,.39,5.96,'Turn the city']]
for(const [i,img] of targets.entries()){
 const [build,yaw,pitch,width,label]=configs[i]
 const scene=new T.Scene(),root=group(scene),rig=group(root),model=group(rig),animate=build(model)
 scene.add(new T.HemisphereLight(0xfffffc,0x98adf0,1.9))
 add(scene,new T.DirectionalLight(0xffeed5,2.15),-3,6,4)
 add(scene,new T.DirectionalLight(0xfff7fa,1.65),4,3,-5)
 let camera=new T.PerspectiveCamera(24,900/680,.1,70)
 camera.position.z=width/(2*camera.aspect*Math.tan(pi/15))
 const button=document.createElement('button'),canvas=document.createElement('canvas'),tip=document.createElement('span')
 button.className='playground';canvas.width=900;canvas.height=680
 button.setAttribute('aria-label',label+'. Drag or use arrow keys to rotate.')
 const ctx=canvas.getContext('2d')
 const updateTip=()=>tip.textContent='Drag to rotate   ·   tap to '+(i===1&&goal===0?'open the book':label.toLowerCase())
 let angle=yaw,aim=yaw,tilt=pitch,look=pitch,drag=null,k=i===1?1:0,goal=k,t=0,old=0
 updateTip()
 function act(){
   if(!i){if(reduced.matches)aim+=pi/2;else {goal=Math.floor(k)+1;aim=yaw;look=pitch}}else goal=1-goal
   updateTip();run()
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
  if(!reduced.matches&&now-old<(gl?15:39)&&!drag)return
  let dt=Math.min((now-old)*.001,.05);old=now
  if(!reduced.matches)t+=dt
  const f=reduced.matches?1:1-Math.exp(-dt*15)
  angle+=(aim-angle)*f;tilt+=(look-tilt)*f
  k+=Math.sign(goal-k)*Math.min(Math.abs(goal-k),reduced.matches?100:dt*(i===0?.92:1.44))
  const a=Math.floor(k),b=k-a,phase=a+b*b*(3-2*b)
  animate(t,phase)
  const rect=button.getBoundingClientRect(),scroll=reduced.matches?0:(rect.top+rect.height/2-innerHeight/2)/innerHeight
  root.rotation.x=tilt+.12*scroll;rig.rotation.y=angle+.25*scroll+.042*sin(t)
  root.position.y=i===0?-.13:i===1?-.36:i===2?.23:0
  const spin=i===0?Math.abs(sin(phase*pi)):0
  const extra=Math.max(0,Math.abs(tilt)-.39)
  const sideways=i===0?Math.abs(sin(angle)):0
  root.scale.setScalar((1-.21*spin)/(1+.39*extra+.16*sideways))
  render.render(scene,camera)
  ctx.clearRect(0,0,900,680);ctx.drawImage(render.domElement,0,0)
 }
 button.append(canvas,tip);img.replaceWith(button);watch.observe(button);draw.button=button;tasks.push(draw)
}
let raf=0
function run(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function frame(now){raf=0;for(const draw of tasks)draw(now);if(!reduced.matches&&tasks.some(draw=>draw.button.active))run()}
document.addEventListener('visibilitychange',run)
reduced.addEventListener('change',run)
