import * as T from 'three'
const $=id=>document.getElementById(id)
const {sin,cos,PI,abs,pow,exp,max,min,sqrt}=Math,clamp=T.MathUtils.clamp,V=T.Vector3
const small=matchMedia('(max-width:760px), (pointer:coarse)').matches
const still=matchMedia('(prefers-reduced-motion:reduce)').matches
let renderer
try{
 renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance'})
 if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('HDR unavailable')
 init()
}catch(e){console.error(e);$('hint').textContent='This drive needs WebGL 2 and HDR support. You can still explore my portfolio.'}
function init(){
const R=renderer,scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,360)
document.body.append(R.domElement)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping
const add=(parent,o,x=0,y=0,z=0)=>{parent.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>add(p,new T.Group(),...a)
const box=new T.BoxGeometry(),mat=(color,roughness=.6,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
const neon=(c,p=3)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:p})
function mesh(parent,geo,m,...a){return add(parent,new T.Mesh(geo,m),...a)}
function block(p,m,x,y,z,w,h,d){const o=mesh(p,box,m,x,y,z);o.scale.set(w,h,d);return o}
let seed=4271,state
function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
const mix=T.MathUtils.lerp,smooth=x=>x*x*(3-2*x)
function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296}
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
 return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)
}
// Linear HDR panorama used for both visible sky and prefiltered specular light.
const sky=new Uint16Array(512*256*4)
for(let j=0;j<256;j++)for(let i=0;i<512;i++){
 const y=(j/256-.5)*PI,x=(i/512-.25)*PI*2
 const glow=exp(-x*x*2.4-(y-.08)**2*20),sun=exp(-x*x*1800-(y-.117)**2*1800)
 const clouds=noise(x*6,y*32)*noise(x*14,y*80)*exp(-((y-.21)**2)*14)
 const t=exp(-abs(y)*5.8),f=y<0?.14:1
 const rgb=[.023+.68*t+2.6*glow+21*sun,.055+.24*t+.58*glow+12*sun,.19+.36*t+.11*glow+4*sun]
 for(let k=0;k<4;k++)sky[4*(j*512+i)+k]=T.DataUtils.toHalfFloat(k===3?1:rgb[k]*f*(1-.64*clouds))
}
const hdri=new T.DataTexture(sky,512,256,T.RGBAFormat,T.HalfFloatType)
hdri.mapping=T.EquirectangularReflectionMapping;hdri.needsUpdate=true;hdri.magFilter=hdri.minFilter=T.LinearFilter
scene.background=scene.environment=hdri;scene.environmentIntensity=1.35
const sun=add(scene,new T.DirectionalLight(0xffd7aa,3.3))
scene.add(sun.target);sun.castShadow=true
sun.shadow.mapSize.setScalar(small?1024:2048)
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.5,far:85})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.024;sun.shadow.bias=-.0003
add(scene,new T.HemisphereLight(0xaacaff,0x735974,1.05))
const night=mat(0x111628,.42,.38),pine=mat(0x102238),rock=mat(0x383753),chrome=mat(0x8995ba,.25,.85)
const tail=neon(0xff1305,6),mint=neon(0x12efff,4),amber=neon(0xff7b16,5),white=neon(0xffedd8,1.6)
const paint=new T.MeshPhysicalMaterial({color:0x1650d2,clearcoat:1,clearcoatRoughness:.11,metalness:.62,roughness:.27})
const glass=new T.MeshPhysicalMaterial({color:0x101633,clearcoat:1,metalness:.67,roughness:.12})
const car=group(scene),body=group(car),rubber=mat(0x090914,.78)
function shell(rows,m){
 const points=[],faces=[]
 rows.forEach(([z,w,b,h,t],j)=>{
 const r=[[-w,b],[-w,h-.09],[-w*t,h],[w*t,h],[w,h-.09],[w,b]]
 r.forEach(([x,y],i)=>{points.push(x,y,z);if(j){const k=j*6+i,l=j*6+(i+1)%6;faces.push(k-6,k,l,l,l-6,k-6)}})
 })
 const n=rows.length*6-6
 for(let i=1;i<5;i++)faces.push(0,i,i+1,n,n+i+1,n+i)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(faces)
 const f=g.toNonIndexed();f.computeVertexNormals();g.dispose();m.side=T.DoubleSide
 mesh(body,f,m).castShadow=true
}
shell([[-2,.88,.23,.55,.93],[-1.31,1,.19,.8,.83],[-.57,.94,.18,.81,.88],[.52,.96,.18,.82,.83],[1.22,1.07,.2,.89,.86],[1.91,1,.24,.83,.95]],paint)
shell([[-1.04,.86,.75,.81,.85],[-.26,.77,.78,1.29,.81],[.46,.77,.8,1.31,.82],[1.34,.86,.82,.86,.95]],glass)
block(body,paint,0,1.3,.1,1.33,.055,.79)
block(body,night,0,.56,1.92,1.97,.36,.04)
block(body,tail,0,.664,1.948,1.92,.036,.026)
block(body,rubber,0,.255,1.9,1.88,.16,.14)
block(body,night,0,1.05,1.72,2.22,.055,.26)
const plate=document.createElement('canvas')
plate.width=256;plate.height=64
const ctx=plate.getContext('2d')
ctx.fillStyle='#ffeecc';ctx.fillRect(0,0,256,64)
ctx.fillStyle='#101633';ctx.font='bold 53px Arial';ctx.textAlign='center';ctx.fillText('D I X I T',128,52)
const badge=new T.CanvasTexture(plate)
block(body,new T.MeshBasicMaterial({map:badge}),0,.46,1.953,.47,.118,.02)
for(let i=-3;i<=3;i++)block(body,night,i*.143,.22,1.98,.025,.145,.13)
for(const sign of [-1,1]){
 block(body,paint,sign*.995,.65,-.52,.22,.12,.21)
 block(body,night,sign*.68,.94,1.71,.055,.2,.13)
 block(body,paint,sign*1.08,1.045,1.72,.04,.13,.32)
 block(body,tail,sign*.71,.58,1.96,.5,.066,.026)
 block(body,white,sign*.66,.47,-2,.4,.05,.05)
 const exhaust=mesh(body,new T.CylinderGeometry(.091,.091,.2,16,1,true),chrome,sign*.72,.265,1.985)
 exhaust.rotation.x=PI/2
 add(body,new T.PointLight(0xff1d09,1.85,2.8),sign*.72,.52,2.14)
}
const wheels=[]
for(const x of [-.92,.92])for(const z of [-1.31,1.28]){
 const hub=group(car,x,.335,z),wheel=group(hub)
 for(const [radius,width,m] of [[.337,.33,rubber],[.229,.341,chrome],[.174,.35,night]]){
 const o=mesh(wheel,new T.CylinderGeometry(radius,radius,width,24),m);o.rotation.z=PI/2;o.castShadow=true
 }
 for(let j=0;j<5;j++)block(wheel,chrome,Math.sign(x)*.18,0,0,.016,.36,.025).rotation.x=j*PI/5
 wheels.push({x,z,hub,wheel,y:.34,v:0})
}
const maps=[0,1,2].map(()=>{
 const m=new T.DataTexture(new Uint8Array(256*256*4),256,256)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter
 return m
})
const [packed,normal,relief]=maps
function textures(){
 for(let i=0;i<65536;i++){
 const x=i%256,y=i>>8,h=(u,v)=>hash((x+u)&255,(y+v)&255)
 const l=h(0,0),p=.54*noise(x/33,y/13)+.28*noise(x/9,y/4)+.18*l
 packed.image.data.set([180+l*74,122+l*128,255*p,255],i*4)
 normal.image.data.set([128+72*(h(-1,0)-l),128+72*(h(0,-1)-l),255,255],i*4)
 relief.image.data.set([l*255,0,0,255],i*4)
 }
 maps.forEach(m=>m.needsUpdate=true)
}
const wet={value:1},asphalt=new T.MeshPhysicalMaterial({color:0x373749,metalness:.18,roughness:.88,clearcoat:.73,clearcoatRoughness:.12,aoMap:packed,normalMap:normal,normalScale:new T.Vector2(.36,.36),roughnessMap:packed,displacementMap:relief,displacementScale:.013,displacementBias:-.006})
asphalt.onBeforeCompile=s=>{
 s.uniforms.rain=wet
 s.fragmentShader='uniform float rain;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 vec2 st=vRoughnessMapUv;
 float puddle=rain*smoothstep(.12,.78,texture2D(roughnessMap,st*.44).b+.12*sin(st.x*21.));
 roughnessFactor=mix(roughnessFactor,.09,puddle);
 diffuseColor.rgb*=1.-puddle*.47;`).replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 material.clearcoat*=puddle;
 float center=abs(st.x-1.);
 float flare=exp(-center*6.)*smoothstep(6.,37.,-vViewPosition.z*-1.);
 totalEmissiveRadiance+=vec3(.92,.25,.07)*flare*puddle*.67;`)
}
const land=new T.MeshStandardMaterial({color:0x38334b,roughnessMap:packed,aoMap:packed,normalMap:normal,displacementMap:relief,displacementScale:.19})
const batches=[]
function batch(g,m,n,shadow=false){
 const ob=add(scene,new T.InstancedMesh(g,m,n));ob.castShadow=shadow;ob.receiveShadow=true;ob.frustumCulled=false
 batches.push(ob);return ob
}
const obj=new T.Object3D()
function place(b,x,y,z,w,h,d,yaw=0,lean=0){
 obj.position.set(x,y,z);obj.rotation.set(0,yaw,lean);obj.scale.set(w,h,d);obj.updateMatrix()
 b.setMatrixAt(b.count++,obj.matrix)
}
const trees=batch(new T.ConeGeometry(1,1,7),pine,3500,true),crags=batch(new T.IcosahedronGeometry(1,0),rock,1400,true)
const posts=batch(box,night,500,true),lights=batch(box,mint,500),paintLines=batch(box,mat(0xc7d7f3),2400)
const length=480,total=10
const center=d=>((sin(d*.036+seed)*4.6+sin(d*.066+seed*.7)*1.35)*smooth(clamp(d/70,0,1)))
function road(d,x=0){return .42*sin(d*.063)+.085*sin(d*.25)+.034*sin(d*1.34+x*.36)+.14*exp(-(((d%48-22)/1.3)**2))+.01*x*sin(d*.12)}
function height(d,x){
 const a=max(abs(x)-5,0)
 return road(d,clamp(x,-5,5))+max(0,a-1.8)*(.19+.81*noise(d*.044,x*.088))+.8*min(1,a/5)*noise(x,d*.05)
}
// Soft baked contact occlusion follows the chassis, including under overcast light.
const contact=new Uint8Array(64*64*4)
for(let i=0;i<4096;i++){
 const x=(i%64-32)/32,z=((i>>6)-32)/32
 contact.set([0,0,9,Math.floor(210*exp(-4*x**4-4*z**4))],i*4)
}
const shade=new T.DataTexture(contact,64,64)
shade.magFilter=T.LinearFilter;shade.needsUpdate=true
const contactPatch=mesh(car,new T.PlaneGeometry(3.5,5.9,5,18),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
contactPatch.rotation.x=-PI/2
const strips=[],surfaces=[]
function strip(lo,hi,cols,m){
 const g=new T.PlaneGeometry(1,1,cols,1120)
 const o=mesh(scene,g,m);o.receiveShadow=true;o.frustumCulled=false
 surfaces.push({g,cols})
 strips.push(()=>{
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
 const d=540-(i/(cols+1)|0)*.5,x=mix(lo,hi,i%(cols+1)/cols)
 p.setXYZ(i,center(d)+x,height(d,x),-d);uv.setXY(i,1+x/5,d/5)
 }
 p.needsUpdate=uv.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
 })
 return o
}
const pavement=strip(-5,5,24,asphalt)
strip(-32,-5,14,land);strip(5,32,14,land)
const gates=[]
for(let i=0;i<total;i++){
 const g=group(scene)
 for(const sign of [-1,1]){
 block(g,amber,1.91*sign,1.5,0,.09,3,.12)
 block(g,night,2.03*sign,1.5,0,.12,3,.21)
 }
 block(g,amber,0,3.06,0,3.92,.116,.12)
 block(g,white,0,2.91,0,.59,.055,.1)
 gates.push({g,d:36+i*46})
}
const beacon=add(scene,new T.PointLight(0xff6209,19,7))
function generate(){
 state=seed;textures();strips.forEach(f=>f());batches.forEach(b=>b.count=0)
 for(let d=-15;d<534;d++)for(const side of [-1,1]){
 const edge=side*4.38,x=center(d),yaw=-Math.atan(center(d+.5)-center(d-.5))
 place(paintLines,x+edge,road(d,edge)+.017,-d,.105,.022,1.09,yaw)
 if(d%6===0){
 place(posts,x+side*4.89,road(d)+.37,-d,.105,.9,.135)
 place(lights,x+side*4.89,road(d)+.79,-d,.136,.18,.155)
 }
 if(rand()<.7){
 const u=side*(6.4+rand()*13),y=height(d,u),h=2+rand()**2*9
 for(let k=0;k<3;k++)place(trees,x+u,y+h*(.24+k*.225),-d,h*(.21-.038*k),h*.61,h*(.21-.038*k),d)
 }
 const u=side*(15+rand()*21),y=height(d,u),h=2+rand()**2*12
 place(crags,x+u,y,-d,3+rand()*5,h,4+rand()*5,d,side*rand()*.16)
 if(d%5===0)place(crags,side*(40+rand()*50),0,-d,30,12+rand()*28,22,d)
 }
 batches.forEach(b=>b.instanceMatrix.needsUpdate=true)
 gates.forEach(({g,d},i)=>{g.visible=true;g.position.set(center(d)+(i?rand()*4.6-2.3:0),road(d),-d)})
}
const N=small?580:1260,coords=new Float32Array(N*3),vel=new Float32Array(N*3)
const geo=new T.BufferGeometry(),position=new T.BufferAttribute(coords,3)
geo.setAttribute('position',position)
const particles=add(scene,new T.Points(geo,new T.PointsMaterial({color:0xa7d2ff,size:.043,transparent:true,opacity:.54,depthWrite:false})))
particles.frustumCulled=false
function spray(dt,reset){
 for(let i=0;i<N;i++){
 const j=3*i,drop=i<N*.74
 if(reset||coords[j+1]<-.2||coords[j+2]>6){
 coords[j]=(Math.random()-.5)*(drop?25:.3)+(drop?0:(i%2?-.95:.95));coords[j+1]=drop?(reset?Math.random()*12:11):.14
 coords[j+2]=drop?Math.random()*28-24:1.54
 vel[j]=drop?-2:(Math.random()-.5)*3;vel[j+1]=drop?-12:Math.random()*4;vel[j+2]=speed*(drop?1:.74)
 }
 coords[j]+=dt*vel[j];coords[j+1]+=dt*vel[j+1];coords[j+2]+=dt*vel[j+2]
 if(!drop)vel[j+1]-=dt*12
 }
 position.needsUpdate=true;particles.position.copy(car.position);particles.visible=wet.value>.1
}
const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)})
const pass=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
const u={image:{value:target.texture},depthTex:{value:target.depthTexture},rain:wet,
 eye:{value:cam.position},inv:{value:new T.Matrix4()},clock:{value:0},speed:{value:0},car:{value:car.position},texel:{value:new T.Vector2()}}
mesh(pass,new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`
varying vec2 v;
uniform sampler2D image,depthTex;
uniform vec3 eye,car;
uniform vec2 texel;
uniform mat4 inv;
uniform float rain,clock,speed;
float hash(vec2 p){return fract(sin(dot(p,vec2(38.29,93.41)))*4328.4);}
void main(){
 float z=texture2D(depthTex,v).x;
 vec4 p=inv*vec4(v*2.-1.,z*2.-1.,1.);
 vec3 path=p.xyz/p.w-eye;
 float d=length(path);
 vec3 dir=normalize(path);
 vec3 col=texture2D(image,v).rgb;
 float coc=1.8*smoothstep(18.,72.,d)+2.*(1.-smoothstep(2.,5.,d));
 vec2 blur=(v-.5)*speed*.025*smoothstep(8.,22.,d);
 vec3 halo=vec3(0.);
 vec2 q=vec2(.8,.6);
 for(int i=0;i<6;i++){
  q=mat2(-.737,.676,-.676,-.737)*q;
  col+=texture2D(image,v+q*texel*coc+blur*(float(i)*.2-.5)).rgb;
  halo+=max(vec3(0.),texture2D(image,v+q*texel*(3.+float(i)*1.6)).rgb-1.4);
 }
 col=col/7.+halo*.037;
 float farZ=min(d,95.),stepZ=farZ/12.,T=1.;
 vec3 scatter=vec3(0.);
 float jitter=hash(gl_FragCoord.xy);
 float forward=pow(max(dot(dir,normalize(vec3(.0,.119,-1.))),0.),14.);
 for(int i=0;i<12;i++){
  vec3 w=eye+dir*((float(i)+jitter)*stepZ);
  float mist=.69+.2*sin(w.x*.61+sin(w.z*.18)+clock*.29)+.11*sin(w.z*.49+w.y);
  float density=(.011+.012*rain)*mist*exp(-max(w.y,0.)*.13);
  vec3 a=w-car;
  float beam=1.-smoothstep(.15,.5+max(-a.z,0.)*.13,length(vec2(abs(a.x)-.68,a.y-.53)));
  beam*=smoothstep(2.,3.,-a.z)*(1.-smoothstep(3.,16.,-a.z));
  float light=pow(max(.0,sin(.75*w.x+.32*w.y+.07*w.z)),4.);
  vec3 lit=vec3(.20,.23,.46)+vec3(1.,.39,.12)*forward*(.5+light)+beam*vec3(2.,3.,5.);
  float tr=exp(-density*stepZ);
  scatter+=T*(1.-tr)*lit;T*=tr;
 }
 if(d>320.){T=max(T,.73);scatter*=.42;}
 col=col*T+scatter;
 if(d<320.)col=mix(col,vec3(.32,.27,.39)+forward*vec3(.48,.18,.06),smoothstep(90.,150.,d));
 col*=mix(vec3(.83,.97,1.18),vec3(1.12,1.015,.94),smoothstep(.15,1.2,col.g));
 col*=1.08-.64*dot(v-.5,v-.5);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}))
let playing=false,speed=0,x=0,d=0,vx=0,score=0,next=0,elapsed=0,last=0,time=0,scale=1
const keys=new Set()
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?63:52;cam.updateProjectionMatrix()
 const ratio=min(devicePixelRatio,1.65,sqrt((small?390000:980000)/(innerWidth*innerHeight)))*scale
 const w=Math.floor(innerWidth*ratio),h=Math.floor(innerHeight*ratio)
 R.setSize(w,h,false);target.setSize(w,h);u.texel.value.set(1/w,1/h)
}
function ui(active){
 playing=active;keys.clear()
 for(const el of ['menu','start'])$(el).hidden=active
 for(const el of ['score','controls'])$(el).hidden=!active
 $('shuffle').textContent=active?'Restart':'New route'
}
function reset(){
 d=x=vx=speed=score=next=elapsed=0;keys.clear()
 gates.forEach(({g})=>g.visible=true)
 wheels.forEach(w=>{w.y=.34;w.v=0})
 $('title').textContent='Dusk Run';$('label').textContent='Dixit Parmar · Route '+seed
 $('hint').textContent='Steer through 10 amber gates. '+(small?'Hold ← or → to turn.':'Use ← → or A and D. Space brakes.')
 $('start').textContent='Start drive ↗'
 car.position.set(0,0,0);spray(0,true)
}
function finish(){
 speed=vx=0;ui(false);$('title').textContent=score+' / 10'
 $('label').textContent='Gates collected · '+elapsed.toFixed(1)+' s'
 $('hint').textContent='Replay the pass or generate another route.'
 $('start').textContent='Drive again ↗'
}
function physics(dt){
 if(playing){
 elapsed+=dt
 const input=+keys.has('right')-keys.has('left')
 const a=x-center(d)
 speed+=((keys.has('brake')?6:abs(a)>4?10:26)-speed)*dt*2.4
 vx+=(input*10-vx)*dt*7.4
 d+=dt*speed;x+=vx*dt
 const offset=x-center(d)
 if(abs(offset)>4.13){x=center(d)+Math.sign(offset)*4.13;vx=-vx*.25}
 if(next<total&&d>=gates[next].d){
 const g=gates[next++].g
 if(abs(x-g.position.x)<1.47){score++;g.visible=false}
 }
 if(d>=length)finish()
 }
 car.position.set(x,road(d,x-center(d)),-d);car.rotation.y=-vx*.021
 const points=contactPatch.geometry.attributes.position
 for(let i=0;i<points.count;i++){
  const dist=d+points.getY(i)
  points.setZ(i,.023+road(dist,x+points.getX(i)-center(dist))-car.position.y)
 }
 points.needsUpdate=true
 for(const w of wheels){
 const y=road(d-w.z,x+w.x-center(d-w.z))-car.position.y
 w.hub.position.y=.34+y;w.wheel.rotation.x-=speed*dt/.337
 w.v+=((.34+y-w.y)*170-15*w.v)*dt;w.y+=w.v*dt
 }
 const [a,b,c,e]=wheels.map(w=>w.y)
 body.position.y=(a+b+c+e)*.25-.34
 body.rotation.x=(b+e-a-c)/5.2
 body.rotation.z=(c+e-a-b)/3.68-vx*.006
}
function frame(ms){
 requestAnimationFrame(frame)
 const delta=ms-last
 if(!playing&&(still||delta<32)&&!dirty)return
 last=ms;dirty=false
 if(playing&&delta>44&&scale>.65){slow++;if(slow>14){scale-=.12;resize();slow=0}}else slow=0
 const dt=min(.08,delta*.001);time+=still?0:dt
 for(let left=dt;left>0;left-=1/120)physics(min(left,1/120))
 if(!still)spray(dt,false);else particles.visible=false
 for(const {g,cols} of surfaces){
  const start=max(0,Math.floor((540-d-152)*2))
  g.setDrawRange(start*cols*6,min(340,1120-start)*cols*6)
 }
 const y=car.position.y
 const back=cam.aspect<.8?7:6.65
 cam.position.set(x-vx*.065,y+2.18,back-d)
 cam.lookAt(x+vx*.13,y+1.1, -d-6)
 sun.position.set(x+14,y+21,-d-28);sun.target.position.set(x,0,-d-6)
 beacon.visible=next<total
 if(beacon.visible)beacon.position.copy(gates[next].g.position).y+=1.45
 cam.updateMatrixWorld();u.inv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
 u.speed.value=still?0:speed/26;u.clock.value=time
 R.setRenderTarget(target);R.render(scene,cam);R.setRenderTarget(null);R.render(pass,flat)
 if(playing){
 $('progress').textContent=score+' / 10 gates · '+Math.floor(100*d/length)+'%'
 $('speed').textContent=Math.round(speed*3.6)+' km/h'
 }
}
let dirty=true,slow=0
for(const id of ['left','right','brake']){
 const b=$(id)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(id);b.classList.add('active')}
 b.onlostpointercapture=()=>{keys.delete(id);b.classList.remove('active')}
}
function key(e){
 const id={ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',Space:'brake',ArrowDown:'brake'}[e.code]
 if(playing&&id){e.preventDefault();if(e.type==='keydown')keys.add(id);else keys.delete(id)}
}
onkeydown=onkeyup=key;onblur=()=>keys.clear()
$('weather').onclick=()=>{wet.value=1-wet.value;$('weather').textContent=wet.value?'Rain on':'Rain off';$('weather').setAttribute('aria-pressed',!!wet.value);dirty=true}
$('shuffle').onclick=()=>{if(!playing){seed=1000+Math.floor(Math.random()*9000);generate()}reset();dirty=true}
$('start').onclick=()=>{reset();ui(true)}
onresize=()=>{resize();dirty=true}
resize();generate();reset();ui(false);frame(performance.now())
}
