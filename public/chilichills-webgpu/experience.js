const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, smooth=x=>{x=clamp(x);return x*x*(3-2*x)}, seg=(p,a,b)=>smooth((p-a)/(b-a));
let stage=$('.stage'),journey=$('.journey'),canvas=$('#render'),panels=$$('.copy'),mode=$('#mode'),video=$('#preview'),pos=0,target=0,chapter=0,mobile=false,renderFn=()=>{},rendererName='loading';
const params=new URLSearchParams(location.search),capture=params.has('capture'),forceGL=params.has('webgl'),forcePreview=params.has('preview'),clean=params.has('clean'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(clean)document.body.classList.add('clean');
const statuses=['WHOLE CHILLIES','CRUSH & BLEND','POUR & FILL','SEAL & FINISH','READY TO SERVE'];
function scrollState(){target=clamp(-journey.getBoundingClientRect().top/(journey.offsetHeight-stage.offsetHeight))*4}
function updateCopy(p){const i=p<.83?0:p<1.92?1:p<3.03?2:p<3.81?3:4;if(i===chapter)return;chapter=i;panels.forEach((el,j)=>{el.classList.toggle('active',i===j);el.inert=i!==j});$('#status').textContent=statuses[i]}
function seekPreview(p){if(!video.duration)return;const t=clamp(p/4)*(video.duration-.045);if(Math.abs(video.currentTime-t)>.025&&!video.seeking){if(capture)return new Promise(resolve=>{video.addEventListener('seeked',resolve,{once:true});video.currentTime=t});video.currentTime=t}}
async function fallback(err){console.warn('3D unavailable:',err);rendererName='recorded-3d';mode.textContent='3D VIDEO PREVIEW';document.body.classList.add('fallback-only');canvas.style.visibility='hidden';
try{const r=await fetch('recipe-motion.json');if(!r.ok)throw Error('preview unavailable');const manifest=await r.json();const data=await Promise.all(manifest.parts.map(async path=>{const response=await fetch(path);if(!response.ok)throw Error('preview segment unavailable');return response.arrayBuffer()}));video.src=URL.createObjectURL(new Blob(data,{type:'video/mp4'}));await new Promise((resolve,reject)=>{video.addEventListener('loadeddata',resolve,{once:true});video.addEventListener('error',reject,{once:true})});video.classList.add('on');$('#loading').classList.remove('on');renderFn=(t,p)=>seekPreview(p);seekPreview(pos);}
catch(e){rendererName='static-preview';mode.textContent='STATIC PREVIEW';console.warn(e);}
window.__CHILI_RECIPE.ready=true;}
let last=performance.now(),start=last;
function tick(t){if(capture)return;requestAnimationFrame(tick);let dt=Math.min(.06,(t-last)/1000);last=t;pos=reduced?target:mix(pos,target,1-Math.exp(-dt*8));updateCopy(pos);$('#bar').style.width=(pos*25)+'%';if(journey.getBoundingClientRect().bottom>0)renderFn((t-start)/1000,pos)}
window.addEventListener('scroll',scrollState,{passive:true});scrollState();
window.__CHILI_RECIPE={get renderer(){return rendererName},get phase(){return pos},frame(p,t){pos=clamp(p,0,4);updateCopy(pos);$('#bar').style.width=(pos*25)+'%';return renderFn(t,pos)}};requestAnimationFrame(tick);
async function moduleLoad(){const r=await fetch('three.webgpu.min.js.gz');if(!r.ok)throw Error('3D library failed to load');let bytes=await r.arrayBuffer();if(new Uint8Array(bytes)[0]===31&&new Uint8Array(bytes)[1]===139){bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{return await import(url)}finally{URL.revokeObjectURL(url)}}
(async()=>{try{if(forcePreview){await fallback("preview requested");return;}
const T=await moduleLoad();
await Promise.all([document.fonts.load('900 140px Barlow'),document.fonts.load('bold 30px DM')]);
const renderer=new T.WebGPURenderer({canvas,antialias:true,alpha:true,forceWebGL:forceGL,powerPreference:'high-performance'});await renderer.init();rendererName=renderer.backend.isWebGPUBackend?'webgpu':'webgl2';mode.textContent=rendererName==='webgpu'?'WEBGPU · LIVE 3D':'WEBGL2 · LIVE 3D';renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,40);camera.position.set(0,0,8.7);camera.lookAt(0,0,0);
function canvasTex(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');draw(ctx,w,h);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex}
const studio=canvasTex(512,256,(c,w,h)=>{c.fillStyle='#22120f';c.fillRect(0,0,w,h);function box(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.35,col);g.addColorStop(1,'#12080600');c.fillStyle=g;c.fillRect(0,0,w,h)}box(144,88,92,'#fff4e0');box(377,106,75,'#fcb08c');box(260,14,67,'#fef7ed');c.fillStyle='#ffedcc';c.fillRect(107,42,30,109);c.fillStyle='#d1e6ff';c.fillRect(382,52,13,122);c.fillStyle='#3a0d08';c.fillRect(0,204,w,52)});studio.mapping=T.EquirectangularReflectionMapping;scene.environment=studio;scene.environmentIntensity=.98;
scene.add(new T.HemisphereLight(0xffb99a,0x3f0a04,1.8));function light(color,intensity,x,y,z){let l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l)}light(0xffe5c1,3.0,-3,5,5);light(0xff5d24,2.8,4,3,-4);light(0xb4d8ff,1.7,4,0,4);light(0xf9a56b,.85,-3,-3,3);
let seed=43;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const saucePhoto=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src='sauce-texture.webp'});
function sauceMap(i){return canvasTex(1024,768,(c,w,h)=>{c.fillStyle='#7b160a';c.fillRect(0,0,w,h);const x=780,y=495,sw=450,sh=96;for(let r=0;r<4;r++){for(let q=0;q<2;q++){c.save();c.translate(q*512+(q%2?512:0),r*192+(r%2?192:0));c.scale(q%2?-1:1,r%2?-1:1);c.drawImage(saucePhoto,x,y,sw,sh,0,0,512,192);c.restore()}}c.fillStyle='rgba(84,7,1,.15)';c.fillRect(0,0,w,h);})}
function labelMap(i){return canvasTex(2048,700,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);if(i){g.addColorStop(0,'#edb44a');g.addColorStop(.5,'#eaa23c');g.addColorStop(1,'#a74b1b')}else{g.addColorStop(0,'#a9150d');g.addColorStop(.52,'#8d0805');g.addColorStop(1,'#470805')}c.fillStyle=g;c.fillRect(0,0,w,h);for(let k=0;k<20000;k++){c.fillStyle=rand()<.5?'#fade9930':'#48000626';c.fillRect(rand()*w,rand()*h,1+rand()*2,1+rand()*2)}c.strokeStyle=i?'#632f16':'#fca554';c.lineWidth=4;c.strokeRect(20,22,w-40,h-44);c.strokeStyle=i?'#74371166':'#e99b6966';c.lineWidth=2;c.strokeRect(32,34,w-64,h-68);c.fillStyle=i?'#451909':'#fff0d3';c.textAlign='center';const text=(s,x,y,f)=>{c.font=f;c.fillText(s,x,y)};text('CHILI CHILLS.',1024,126,'900 63px Barlow');c.fillStyle=i?'#5a220d':'#fff6e1';text(i?'PAHADI':'DRAGON’S',1024,291,'900 164px Barlow');text(i?'CHUKH':'BREATH',1024,441,'900 164px Barlow');c.fillStyle=i?'#5b2207':'#fac884';text(i?'HIMACHALI CHILI DIP':'CHILI SAUCE',1024,506,'bold 36px DM');c.strokeStyle=i?'#61220c':'#fbad65';c.lineWidth=2;c.beginPath();c.moveTo(780,540);c.lineTo(1268,540);c.stroke();text('BOLD FLAVOUR. NO FILTER.',1024,586,'bold 26px DM');text('CONCEPT PACKAGING',1024,640,'bold 22px DM');c.textAlign='left';c.fillStyle=i?'#64250e':'#ffddb8';text('THE HEAT IS REAL',160,145,'900 31px Barlow');['C O N C E P T  E D I T I O N','A BOLDER FLAVOUR EXPERIENCE','DISCOVER THE RANGE','INDEPENDENT DESIGN'].forEach((s,j)=>text(s,160,220+j*45,'bold 19px DM'));text('CHILICHILLS.COM',1515,193,'900 31px Barlow');for(let j=0;j<9;j++){c.fillStyle=(i?'#5e230c':'#ffe6ce')+'80';c.fillRect(1515,230+j*23,218-(j%3)*25,3)}c.fillStyle=i?'#63290e':'#f8d5af';for(let j=0;j<66;j++){const x=1560+j*3.5;c.fillRect(x,508,1+(j%3),80)}text('PRODUCT CONCEPT',1560,622,'bold 20px DM')})}
const sauceMaps=[sauceMap(0)], labelMaps=[labelMap(0)];
const sauceTopMat=new T.MeshBasicMaterial({map:sauceMaps[0],color:0xf7d0ac,side:T.DoubleSide});
const sauceMat=new T.MeshPhysicalMaterial({map:sauceMaps[0],color:0x9c3111,roughness:.68,metalness:0,clearcoat:.12,clearcoatRoughness:.35,envMapIntensity:.18});
const glassMat=new T.MeshPhysicalMaterial({color:0xcdb5a5,roughness:.095,metalness:.08,transparent:true,opacity:.09,depthWrite:false,side:T.FrontSide,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.25});
const edgeMat=new T.MeshPhysicalMaterial({color:0xdec0a3,roughness:.098,metalness:.18,transparent:true,opacity:.21,depthWrite:false,clearcoat:1,envMapIntensity:1.3});
const labelMat=new T.MeshPhysicalMaterial({map:labelMaps[0],color:0xffffff,roughness:.47,metalness:.02,clearcoat:.22,clearcoatRoughness:.36,envMapIntensity:.66});
const capMat=new T.MeshPhysicalMaterial({color:0x171312,roughness:.25,metalness:.77,clearcoat:.88,clearcoatRoughness:.15,envMapIntensity:1.2});
const capEdge=new T.MeshPhysicalMaterial({color:0x282322,roughness:.24,metalness:.78,clearcoat:.8});const foilMat=new T.MeshPhysicalMaterial({color:0xd9a252,metalness:.82,roughness:.29,clearcoat:.6});
const model=new T.Group();scene.add(model);const jarBody=new T.Group(),cap=new T.Group(),core=new T.Group(),wrap=new T.Group(),seal=new T.Group();model.add(core,jarBody,wrap,cap,seal);
function lathe(points,mat,parent,seg=112){const m=new T.Mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),seg),mat);parent.add(m);return m}
function ring(r,t,y,mat,parent,seg=96){const m=new T.Mesh(new T.TorusGeometry(r,t,12,seg),mat);m.rotation.x=Math.PI/2;m.position.y=y;parent.add(m);return m}
function cyl(rt,rb,h,y,mat,parent,seg=96,open=false){let m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg,1,open),mat);m.position.y=y;parent.add(m);return m}
const bodyProfile=[[0,-1.16],[.56,-1.16],[.69,-1.145],[.765,-1.115],[.81,-1.04],[.823,-.94],[.823,.6],[.812,.70],[.77,.80],[.715,.87],[.705,.96],[.705,1.055],[.735,1.07],[.735,1.11],[.68,1.13],[.655,1.095],[.65,.92],[.68,.82],[.748,.69],[.765,.59],[.765,-.94],[.747,-1.035],[.65,-1.075],[0,-1.075]];
const body=lathe(bodyProfile,glassMat,jarBody);body.renderOrder=5;
[[-1.07,.765,.025],[-.97,.814,.013],[.78,.763,.019],[.94,.705,.018],[1.04,.716,.024]].forEach(([y,r,t])=>{let m=ring(r,t,y,edgeMat,jarBody);m.renderOrder=6});
const sauce=lathe([[0,-1.06],[.58,-1.06],[.71,-1.025],[.75,-.94],[.75,.59],[.725,.69],[.69,.77],[.67,.845],[.63,.865],[0,.88]],sauceMat,core);const jarSurface=new T.Mesh(new T.CircleGeometry(.67,80),sauceTopMat);jarSurface.rotation.x=-Math.PI/2;jarSurface.position.y=.866;core.add(jarSurface);
const label=cyl(.829,.829,1.23,-.14,labelMat,wrap,144,true);label.rotation.y=Math.PI;label.renderOrder=7;
const rim1=ring(.826,.008,.48,edgeMat,wrap),rim2=ring(.826,.008,-.75,edgeMat,wrap);rim1.renderOrder=rim2.renderOrder=8;
lathe([[0,1.31],[.57,1.31],[.72,1.305],[.783,1.286],[.817,1.24],[.828,1.18],[.829,1.065],[.814,1.015],[.78,1.002],[.759,1.012],[.759,1.10],[.74,1.16],[0,1.16]],capMat,cap);
ring(.8,.023,1.035,capEdge,cap);ring(.795,.015,1.253,capEdge,cap);ring(.718,.008,1.307,capEdge,cap);
let ridges=new T.InstancedMesh(new T.BoxGeometry(.016,.158,.019),capEdge,112);let o=new T.Object3D();for(let j=0;j<112;j++){let a=j/112*Math.PI*2;o.position.set(Math.sin(a)*.827,1.15,Math.cos(a)*.827);o.rotation.set(0,a,0);o.updateMatrix();ridges.setMatrixAt(j,o.matrix)}cap.add(ridges);
cyl(.684,.684,.029,1.115,foilMat,seal);ring(.68,.016,1.13,foilMat,seal);const foiltab=new T.Mesh(new T.BoxGeometry(.22,.024,.19),foilMat);foiltab.position.set(.11,1.135,.65);seal.add(foiltab);
const skinPhoto=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src='pepper-texture.webp'});
const skin=canvasTex(512,512,(c,w,h)=>{for(let r=0;r<2;r++)for(let q=0;q<3;q++)c.drawImage(skinPhoto,1224,338,104,218,q*171,r*256,171,256);c.fillStyle='#a61a0920';c.fillRect(0,0,w,h);});
const chiliMat=new T.MeshPhysicalMaterial({map:skin,color:0xe1926b,roughness:.43,metalness:.01,clearcoat:.56,clearcoatRoughness:.28,envMapIntensity:.55});
const greenMat=new T.MeshStandardMaterial({color:0x516b24,roughness:.62});
function pepper(){const group=new T.Group();const pts=[], normals=[],uv=[],idx=[],n=66,m=30;const centers=[];for(let j=0;j<=n;j++){let t=j/n;centers.push(new T.Vector3(.69*Math.sin(t*2.75)-.2*t,-1.35*t+.17*Math.sin(t*3),.17*Math.sin(t*3.3)))}
for(let j=0;j<=n;j++){let t=j/n,p=centers[j],tangent=centers[Math.min(n,j+1)].clone().sub(centers[Math.max(0,j-1)]).normalize();let side=new T.Vector3(0,0,1).cross(tangent).normalize(),up=tangent.clone().cross(side).normalize();let rad=(.195*Math.pow(Math.sin(Math.PI*(.11+.89*t)),.78)+.003)*(1-.45*t);if(j===n)rad=.004;for(let k=0;k<=m;k++){let a=k/m*Math.PI*2;let r=rad*(1+.062*Math.sin(5*a+t*15)+.03*Math.sin(t*41+a*3));let v=p.clone().addScaledVector(side,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r);pts.push(v.x,v.y,v.z);uv.push(k/m,t);if(j<n&&k<m){let q=j*(m+1)+k;idx.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1)}}}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();let mesh=new T.Mesh(geo,chiliMat);group.add(mesh);const stem=new T.CatmullRomCurve3([new T.Vector3(-.015,-.01,0),new T.Vector3(-.10,.10,0),new T.Vector3(-.18,.23,.04),new T.Vector3(-.15,.36,.08)]);group.add(new T.Mesh(new T.TubeGeometry(stem,18,.043,10,false),greenMat));return group}
// Single connected 3D scene: all objects persist in one stage, animated by scroll.
const world=new T.Group();scene.add(world);world.add(model);
const stoneMap=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#42332b';c.fillRect(0,0,w,h);for(let i=0;i<26000;i++){let v=Math.floor(35+rand()*85);c.fillStyle='rgba('+v+','+Math.floor(v*.83)+','+Math.floor(v*.72)+','+(.15+rand()*.45)+')';c.beginPath();c.ellipse(rand()*w,rand()*h,.6+rand()*3,.5+rand()*1.7,rand()*6.28,0,6.28);c.fill()}});
const stoneMat=new T.MeshPhysicalMaterial({map:stoneMap,color:0x76706a,roughness:.75,metalness:.09,bumpMap:stoneMap,bumpScale:.07,clearcoat:.12,envMapIntensity:.5});
const edgeStone=new T.MeshPhysicalMaterial({map:stoneMap,color:0x9b8070,roughness:.48,metalness:.12,clearcoat:.25,bumpMap:stoneMap,bumpScale:.025});
const bowl=new T.Group();world.add(bowl);
const bowlProfile=[[0,-.56],[.62,-.56],[.82,-.50],[1.06,-.34],[1.23,-.11],[1.34,.15],[1.37,.32],[1.34,.39],[1.28,.40],[1.24,.34],[1.19,.12],[1.10,-.08],[.93,-.22],[.69,-.32],[0,-.32]];
lathe(bowlProfile,stoneMat,bowl,112);ring(1.31,.035,.36,edgeStone,bowl);ring(.82,.018,-.49,edgeStone,bowl);
const saucePool=lathe([[0,-.29],[.65,-.29],[.94,-.22],[1.10,-.10],[1.18,.11],[1.16,.15],[1.04,.17],[.68,.175],[0,.18]],sauceMat,bowl,112);
const sauceDisk=new T.Mesh(new T.CircleGeometry(1.10,96),sauceTopMat);sauceDisk.rotation.x=-Math.PI/2;sauceDisk.position.y=.178;bowl.add(sauceDisk);
const pestle=new T.Group();world.add(pestle);
lathe([[0,-.74],[.22,-.74],[.33,-.68],[.36,-.56],[.345,-.38],[.27,-.2],[.19,.22],[.20,.72],[.24,.85],[.21,.97],[.13,1.04],[0,1.05]],stoneMat,pestle,80);ring(.203,.012,.74,edgeStone,pestle);
const raw=new T.Group();bowl.add(raw);let whole=[];for(let i=0;i<6;i++){const q=pepper();raw.add(q);whole.push(q)}
// The extra ingredient pieces illustrate a generic chilli-sauce preparation, not a verified recipe.
const cloveMat=new T.MeshPhysicalMaterial({color:0xeacba0,roughness:.53,clearcoat:.16,envMapIntensity:.28});
const cloveGeo=new T.LatheGeometry([[0,-.28],[.105,-.25],[.155,-.18],[.17,-.04],[.13,.10],[.07,.22],[.015,.32],[0,.34]].map(v=>new T.Vector2(...v)),36);
const cloves=Array.from({length:4},(_,i)=>{let g=new T.Mesh(cloveGeo,cloveMat);g.scale.set(1,.9,1.23);raw.add(g);return g});
// Textured pieces of crushed chilli, physically inside the mortar.
const minced=new T.InstancedMesh(new T.IcosahedronGeometry(.10,1),new T.MeshPhysicalMaterial({color:0xa2270d,roughness:.38,clearcoat:.55,clearcoatRoughness:.24}),92);minced.frustumCulled=false;bowl.add(minced);
const seeds=new T.InstancedMesh(new T.SphereGeometry(.035,8,5),new T.MeshStandardMaterial({color:0xd9a44c,roughness:.68}),84);seeds.frustumCulled=false;bowl.add(seeds);
const scatterData=Array.from({length:92},(_,i)=>({a:i*2.399963,r:.92*Math.sqrt((i+.6)/92),y:rand(),x:rand(),s:rand()}));
const stageBase=new T.Group();world.add(stageBase);const baseMat=new T.MeshPhysicalMaterial({color:0x170a05,metalness:.18,roughness:.75,clearcoat:.12,envMapIntensity:.18});cyl(1.56,1.63,.15,-1.63,baseMat,stageBase);ring(1.56,.012,-1.554,new T.MeshBasicMaterial({color:0x9a4522}),stageBase);
const floorShadow=canvasTex(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#040100cc');g.addColorStop(1,'#04010000');c.fillStyle=g;c.fillRect(0,0,w,h)});
let shadow=new T.Mesh(new T.PlaneGeometry(2.7,2.7),new T.MeshBasicMaterial({map:floorShadow,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.55;stageBase.add(shadow);
// Streaming sauce surface: a 3D tube that changes shape, with droplets from a compute pass.
const nr=48,ns=18,streamGeo=new T.BufferGeometry(),sPos=new Float32Array((nr+1)*(ns+1)*3),sUV=new Float32Array((nr+1)*(ns+1)*2),sIdx=[];
for(let j=0;j<=nr;j++){for(let k=0;k<=ns;k++){let q=j*(ns+1)+k;sUV[q*2]=k/ns;sUV[q*2+1]=j/nr*2;if(j<nr&&k<ns)sIdx.push(q,q+ns+1,q+1,q+1,q+ns+1,q+ns+2)}}
streamGeo.setAttribute('position',new T.BufferAttribute(sPos,3));streamGeo.setAttribute('uv',new T.BufferAttribute(sUV,2));streamGeo.setIndex(sIdx);
const streamMat=new T.MeshPhysicalMaterial({map:sauceMaps[0],color:0xe0833b,roughness:.28,metalness:.015,clearcoat:1,clearcoatRoughness:.13,side:T.DoubleSide,envMapIntensity:.8});
const stream=new T.Mesh(streamGeo,streamMat);stream.frustumCulled=false;world.add(stream);
const streamStart=new T.Vector3(),streamEnd=new T.Vector3();
function updateStream(t,strength){const v=streamEnd.clone().sub(streamStart);for(let j=0;j<=nr;j++){let u=j/nr;const x=mix(streamStart.x,streamEnd.x,u)+.16*Math.sin(Math.PI*u)+.031*Math.sin(11*u-t*6)*Math.sin(u*Math.PI);const y=mix(streamStart.y,streamEnd.y,u);const z=mix(streamStart.z,streamEnd.z,u)+.035*Math.cos(t*4+u*10)*Math.sin(u*Math.PI);for(let k=0;k<=ns;k++){let a=k/ns*6.283185,r=(.09+(.028*Math.sin(u*22-t*8)+.017*Math.cos(a*3+u*15+t*3))+.045*(1-u))*strength;let q=(j*(ns+1)+k)*3;sPos[q]=x+Math.cos(a)*r;sPos[q+1]=y+.011*Math.sin(a)*r;sPos[q+2]=z+Math.sin(a)*r}}streamGeo.attributes.position.needsUpdate=true;streamGeo.computeVertexNormals();}
let particles,computeNode,clockUniform,fromUniform,toUniform,flowUniform,computeEnabled=false;const count=100,dropletGeo=new T.IcosahedronGeometry(.048,1),dropletMat=new T.MeshPhysicalMaterial({color:0xa12c08,roughness:.27,clearcoat:1,clearcoatRoughness:.16});
if(rendererName==='webgpu'){try{
const attrib=new T.StorageInstancedBufferAttribute(count,3),write=T.storage(attrib,'vec3',count),read=T.storage(attrib,'vec3',count).toReadOnly(),fi=T.float(T.instanceIndex),clock=clockUniform=T.uniform(0),from=fromUniform=T.uniform(new T.Vector3()),to=toUniform=T.uniform(new T.Vector3()),flow=flowUniform=T.uniform(1);
computeNode=T.Fn(()=>{const u=T.fract(fi.mul(.0737).add(clock.mul(1.35))),fall=u.mul(u),a=fi.mul(2.399963),spread=T.sin(u.mul(3.14159)).mul(.16).add(.025);
 const x=T.mix(from.x,to.x,u).add(T.cos(a).mul(spread)).add(T.sin(u.mul(3.14159)).mul(.12));
 const y=T.mix(from.y,to.y,fall).add(T.sin(a.add(clock.mul(3))).mul(.025));
 const z=T.mix(from.z,to.z,u).add(T.sin(a).mul(spread));write.element(T.instanceIndex).assign(T.vec3(x,y,z));})().compute(count);
const pm=new T.MeshStandardNodeMaterial({color:0xd44b0e,roughness:.28,metalness:.03});pm.positionNode=T.positionLocal.add(read.element(T.instanceIndex));
particles=new T.InstancedMesh(dropletGeo,pm,count);for(let i=0;i<count;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(.35+(i%7)*.09,.55+(i%5)*.15,.35+(i%7)*.09);o.updateMatrix();particles.setMatrixAt(i,o.matrix)}particles.frustumCulled=false;world.add(particles);await renderer.computeAsync(computeNode);computeEnabled=true;
}catch(err){console.warn('GPU droplet compute unavailable',err);if(particles)world.remove(particles);particles=null;}}
if(!particles){particles=new T.InstancedMesh(dropletGeo,dropletMat,count);particles.frustumCulled=false;world.add(particles)}
// A real label strip progressively winds onto the cylinder rather than appearing as a flat overlay.
const labelSeg=96,stripGeo=new T.BufferGeometry(),stripPos=new Float32Array((labelSeg+1)*2*3),stripUV=new Float32Array((labelSeg+1)*2*2),stripIdx=[];
for(let j=0;j<=labelSeg;j++){for(let row=0;row<2;row++){let q=j*2+row;stripUV[q*2]=j/labelSeg;stripUV[q*2+1]=row;if(j<labelSeg&&row===0)stripIdx.push(q,q+2,q+1,q+1,q+2,q+3)}}
stripGeo.setAttribute('position',new T.BufferAttribute(stripPos,3));stripGeo.setAttribute('uv',new T.BufferAttribute(stripUV,2));stripGeo.setIndex(stripIdx);
const stripMat=labelMat.clone();stripMat.side=T.DoubleSide;const strip=new T.Mesh(stripGeo,stripMat);strip.frustumCulled=false;strip.renderOrder=8;model.add(strip);
function windLabel(frac){for(let j=0;j<=labelSeg;j++){let u=j/labelSeg,theta=Math.PI+Math.PI*2*Math.min(u,frac),a=u>frac?(u-frac)*Math.PI*2*.829:0;let bend=Math.min(a,.47)*(1-frac);let x=Math.sin(theta)*.829+Math.cos(theta)*bend,z=Math.cos(theta)*.829-Math.sin(theta)*bend;for(let row=0;row<2;row++){let q=(j*2+row)*3;stripPos[q]=x;stripPos[q+1]=-.755+1.23*row;stripPos[q+2]=z}}stripGeo.attributes.position.needsUpdate=true;stripGeo.computeVertexNormals()}
const finishAccents=new T.Group();world.add(finishAccents);let finishPeppers=[pepper(),pepper()];finishPeppers.forEach(q=>finishAccents.add(q));
function resize(){let w=stage.clientWidth,h=stage.clientHeight;mobile=w<741;camera.aspect=w/h;camera.position.set(0,mobile?.85:.62,mobile?11.1:8.8);camera.fov=mobile?39:34;camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.2:1.45));renderer.setSize(w,h,false)}
resize();window.addEventListener('resize',resize,{passive:true});
let calls=0;renderFn=(t,p)=>{
 const drop=seg(p,.08,.83),crush=seg(p,.96,1.82),pourPrep=seg(p,1.80,2.18),pourFlow=seg(p,2.16,2.87),finishPour=seg(p,2.87,3.14),pack=seg(p,3.05,3.85),final=seg(p,3.78,4);
 const flowStrength=seg(p,2.12,2.27)*(1-seg(p,2.82,2.98));const fill=seg(p,2.16,2.95);
 world.position.set(mobile?0:1.54,mobile?1.43:-.12,0);world.scale.setScalar(mobile?.92:1.16);
 const cameraPull=1-.05*Math.sin(Math.PI*crush)+.10*pourPrep*(1-finishPour)-.03*final;camera.position.z=(mobile?11.1:8.8)*cameraPull;camera.lookAt(0,0,0);
 bowl.visible=p<3.16;bowl.position.set(mix(0,-.84,pourPrep)-.79*finishPour,mix(-.66,1.28,pourPrep)+1.35*finishPour,mix(0,-.08,pourPrep));bowl.scale.setScalar(mix(1.02,.74,pourPrep)*(1-.18*finishPour));bowl.rotation.set(.08+pourPrep*.17,0,-.70*pourPrep-.37*finishPour);
 raw.visible=crush<.94&&p<2.05;whole.forEach((q,i)=>{let a=i*2.399963+t*.08*(1-drop),di=seg(drop,i*.07,Math.min(1,.57+i*.07));let s=(.87+(i%3)*.12)*(1-.9*seg(crush,.05,.88));q.scale.setScalar(s);q.position.set(Math.cos(a)*mix(.89,.70,di),mix(1.34+.17*Math.sin(i*2),.20+(.13*(i%3)),di)-.15*crush,Math.sin(a)*mix(.78,.65,di));q.rotation.set(.55*Math.sin(i),1.1*i+.32*di,Math.PI*.5+Math.sin(i*2)*.55+.55*di);q.visible=s>.105});
 cloves.forEach((q,i)=>{let a=i*1.78+1.05,di=seg(drop,.10+i*.06,.76+i*.05),k=1-.97*seg(crush,.06,.77);q.position.set(Math.cos(a)*mix(.68,.48,di),mix(1.15+.16*i,.13+.08*i,di)-.20*crush,Math.sin(a)*mix(.64,.43,di)+.21);q.rotation.set(.6+1.2*i,.6*i,1.1+i*.92);q.scale.set(k*.9,k*.88,k*1.12);q.visible=k>.1});
 minced.visible=crush>.02&&p<2.3;seeds.visible=crush>.01&&p<2.3;
 for(let i=0;i<scatterData.length;i++){let d=scatterData[i],rad=d.r*(.65+.35*crush),lift=Math.sin(crush*Math.PI*3+i*.7)*Math.sin(crush*Math.PI)*.18;let sc=(.40+.52*d.s)*Math.sin(crush*Math.PI)*1.65;
 o.position.set(rad*Math.cos(d.a),-.10+.18*d.y+lift,rad*Math.sin(d.a));o.rotation.set(d.a,i*1.7,d.x*3);o.scale.set(sc*1.45,sc*.58,sc);o.updateMatrix();minced.setMatrixAt(i,o.matrix);
 if(i<84){o.position.set(rad*Math.cos(d.a+.07),-.01+.16*d.y+lift,rad*Math.sin(d.a+.07));o.scale.set(sc*1.1,sc*.44,sc*.73);o.updateMatrix();seeds.setMatrixAt(i,o.matrix)}}minced.instanceMatrix.needsUpdate=true;seeds.instanceMatrix.needsUpdate=true;
 saucePool.visible=crush>.03;sauceDisk.visible=saucePool.visible;let ps=clamp(crush,.08,1)*(1-.86*fill);saucePool.scale.set(1,ps,1);saucePool.position.y=-.24+.24*ps;sauceDisk.scale.setScalar(mix(.73,1,ps));sauceDisk.position.y=-.25+.43*ps;
 const pestleIn=seg(p,.74,1.05)*(1-seg(p,1.77,2.02));pestle.visible=pestleIn>.02;let pound=Math.sin((crush*3.0)*Math.PI*2),press=.5+.5*Math.cos(crush*Math.PI*6);
 pestle.position.set(.50*(1-pestleIn)+.17*Math.sin(crush*Math.PI*5),mix(3.35,.30+.62*press,pestleIn),.10+.16*Math.sin(crush*8));pestle.rotation.set(.10+.13*Math.sin(crush*7),.25*crush,-.23-.24*Math.sin(crush*5));pestle.scale.setScalar(.88);
 model.visible=p>1.87;const jarIn=seg(p,1.87,2.17);model.position.set(mix(2.15,.67,jarIn)*(1-finishPour),mix(-1.05,-.83,jarIn)+.91*finishPour+.10*final,0);
 model.scale.setScalar(mix(.79,1.13,finishPour));model.rotation.set(.018,.16+.08*pourFlow-.21*pack+.10*final,-.08*final);
 core.visible=fill>.008;core.scale.y=clamp(fill,.008,1);core.position.y=-1.06*(1-fill);
 const sealDrop=seg(p,3.00,3.31),capDrop=seg(p,3.22,3.61),labelWrap=seg(p,3.42,3.88);
 seal.visible=p>2.99;seal.position.set(.19*(1-sealDrop),1.66*(1-sealDrop),0);seal.rotation.z=-.21*(1-sealDrop);
 cap.visible=p>3.19;cap.position.set(-.32*(1-capDrop),1.85*(1-capDrop),0);cap.rotation.set(0,-Math.PI*1.7*(1-capDrop),.14*(1-capDrop));
 wrap.visible=labelWrap>.997;strip.visible=labelWrap>.001&&labelWrap<.997;if(strip.visible)windLabel(labelWrap);
 stream.visible=flowStrength>.008;particles.visible=stream.visible;
 if(stream.visible){streamStart.set(.10,1.00,.06);streamEnd.set(.66,mix(-.67,-.12,fill),.04);updateStream(t,flowStrength);
 if(computeEnabled){clockUniform.value=p*5.7+t*.23;fromUniform.value.copy(streamStart);toUniform.value.copy(streamEnd);flowUniform.value=flowStrength;renderer.compute(computeNode)}
 else{for(let i=0;i<count;i++){let u=(i*.0737+p*5.7*1.35+t*.31)%1,a=i*2.399963,r=.025+.16*Math.sin(u*Math.PI);o.position.set(mix(streamStart.x,streamEnd.x,u)+Math.cos(a)*r+.12*Math.sin(u*Math.PI),mix(streamStart.y,streamEnd.y,u*u),mix(streamStart.z,streamEnd.z,u)+Math.sin(a)*r);o.rotation.set(0,0,0);o.scale.set(.35+(i%7)*.09,.55+(i%5)*.15,.35+(i%7)*.09);o.updateMatrix();particles.setMatrixAt(i,o.matrix)}particles.instanceMatrix.needsUpdate=true}}
 stageBase.position.set(mix(0,.48,pourPrep)*(1-finishPour),mix(.29,-.54,pourPrep)*(1-finishPour),0);stageBase.scale.setScalar(mix(.94,.79,pourPrep)+.10*finishPour);stageBase.visible=p<1.82||p>2.0;
 finishAccents.visible=final>.01;finishPeppers.forEach((q,i)=>{let a=i*Math.PI+.8+t*.15;q.position.set(Math.cos(a)*(1.37+.2*final),Math.sin(a+.6)*1.04,Math.sin(a)*.38-.25);q.scale.setScalar(final*(i?.73:.87));q.rotation.set(.5,1.2+a,a*.5-.9);});
 calls++;renderer.render(scene,camera);if(capture&&renderer.backend.isWebGPUBackend)return renderer.backend.device.queue.onSubmittedWorkDone();
};
if(computeEnabled)mode.textContent='WEBGPU · GPU DROPLETS';
window.__CHILI_RECIPE.compute=computeEnabled;window.__CHILI_RECIPE.renderCount=()=>calls;renderFn(0,0);if(renderer.backend.isWebGPUBackend)await renderer.backend.device.queue.onSubmittedWorkDone();$('#loading').classList.remove('on');window.__CHILI_RECIPE.ready=true;
}catch(err){await fallback(err);}
})();
