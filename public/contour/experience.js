import * as T from './three.module.min.js';

const stage=document.querySelector('#stage'), loader=document.querySelector('#loader');
const sections=[...document.querySelectorAll('[data-panel]')], buttons=[...document.querySelectorAll('[data-jump]')], flavors=[...document.querySelectorAll('[data-flavour]')];
const capture=new URLSearchParams(location.search).has('capture');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t)}, TAU=Math.PI*2;
let current=0, target=0, active=-1, flavor=0, flavorMotion=0, mouseX=0, mouseY=0;
let small=innerWidth<701;
const description=['Deep cacao. A bold, balanced expression of dark chocolate.','Bright, tart cranberry meets deep, smooth cacao.','Roasted Arabica notes meet rich, dark chocolate.'];
const bg=['#ead9ba','#26100c','#edcfa8','#3b2117'];
const flavorBg=['#3b2117','#772735','#263d2e'];
let bgNow=new T.Color(bg[0]), bgGoal=new T.Color(bg[0]);
function scrollState(){
  target=clamp(scrollY/Math.max(1,document.querySelector('.chapter').offsetHeight),0,3);
  document.querySelector('#progress').style.width=(25+target/3*75)+'%';
}
function activate(i){
 if(i===active)return; active=i;
 sections.forEach((e,j)=>{e.classList.toggle('active',j===i);e.setAttribute('aria-hidden',String(j!==i));e.inert=j!==i;});
 buttons.forEach((e,j)=>e.classList.toggle('active',j===i));
 document.querySelector('#phase').textContent='0'+(i+1)+' / 04';
 const dark=i===1||i===3;stage.classList.toggle('dark',dark);
 document.body.style.setProperty('--foreground',dark?'#fff0d7':'#3a2114');
}
function jump(i){document.querySelectorAll('.chapter')[i].scrollIntoView({behavior:reduce?'instant':'smooth'})}
buttons.forEach(b=>b.addEventListener('click',()=>jump(+b.dataset.jump)));
flavors.forEach(b=>b.addEventListener('click',()=>{flavor=+b.dataset.flavour;flavors.forEach((f,i)=>f.setAttribute('aria-pressed',i===flavor?'true':'false'));document.querySelector('#flavour-description').textContent=description[flavor];flavorMotion=1;}));
window.addEventListener('scroll',scrollState,{passive:true});window.addEventListener('resize',scrollState);window.addEventListener('pointermove',e=>{mouseX=(e.clientX/innerWidth-.5)*2;mouseY=(e.clientY/innerHeight-.5)*2},{passive:true});scrollState();
function startFallback(){
 const el=document.querySelector('#fallback');el.classList.add('visible');stage.classList.add('film');
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.setAttribute('aria-hidden','true');el.appendChild(v);let blobUrl;let loadNumber=0;async function loadFilm(){const n=++loadNumber;try{let response=await fetch(small?'./fallback-phone.mp4':'./fallback-wide.mp4');if(!response.ok)throw Error('Film unavailable');let blob=await response.blob();if(n!==loadNumber)return;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(blob);v.src=blobUrl;v.load()}catch(e){loader.classList.add('hide')}}loadFilm();
 function update(){activate(Math.round(target));if(v.readyState>=1){let ix=Math.round(target/3*61)+(target>2.98?flavor:0);let tm=Math.min(v.duration-.01,ix/20+.009);if(Math.abs(v.currentTime-tm)>.015)v.currentTime=tm}}
 v.addEventListener('loadedmetadata',update);v.addEventListener('loadeddata',()=>{el.classList.add('video-ready');loader.classList.add('hide');update()});v.addEventListener('error',()=>{v.remove();loader.classList.add('hide')});
 window.addEventListener('scroll',update,{passive:true});flavors.forEach(f=>f.addEventListener('click',update));window.addEventListener('resize',()=>{let phone=innerWidth<701;if(phone!==small){small=phone;loadFilm()}update()});
 setTimeout(()=>loader.classList.add('hide'),1800);activate(0);update();
}
let renderer;
try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(capture?1:Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;stage.prepend(renderer.domElement);}
catch(e){startFallback();}
if(renderer){
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(36,innerWidth/innerHeight,.1,120);
camera.position.set(0,0,12);
const hemi=new T.HemisphereLight(0xffebcd,0x674535,2.1);scene.add(hemi);
const light=(color,intensity,x,y,z)=>{const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);return l};
light(0xffe1b5,2.6,-4,6,7);light(0xcbd7ff,.85,5,3,1);light(0xffbd83,1.6,2,-1,-6);
// An original custom lighting environment, with broad photographic softboxes.
const env=new T.Scene();env.background=new T.Color(0x2c1b14);
function panel(w,h,x,y,z,color,level){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(level),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);}
panel(6,10,-5,4,5,0xffe0be,5);panel(2,9,5,1,2,0xfff0e3,7);panel(9,3,0,6,-2,0xffffff,4);panel(4,6,0,-4,4,0xb8794c,1.9);panel(4,7,3,1,-5,0xffb37d,4);
const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(env,.035).texture;env.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});pmrem.dispose();
function seeded(n){let x=Math.sin(n*123.4567+11.433)*43758.5453;return x-Math.floor(x)}
function noiseTexture(n=256){let c=document.createElement('canvas');c.width=c.height=n;let ctx=c.getContext('2d'),im=ctx.createImageData(n,n);for(let i=0;i<n*n;i++){let v=128+(seeded(i)-.5)*100;im.data.set([v,v,v,255],i*4)}ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,3);return tex;}
const noise=noiseTexture();
const cocoa=new T.MeshPhysicalMaterial({color:0x34170d,roughness:.40,metalness:0,clearcoat:.07,clearcoatRoughness:.4,bumpMap:noise,bumpScale:.016,envMapIntensity:.42});
const cocoaSide=new T.MeshPhysicalMaterial({color:0x28110a,roughness:.46,metalness:0,clearcoat:.10,bumpMap:noise,bumpScale:.045,envMapIntensity:.65});
const liquid=new T.MeshPhysicalMaterial({color:0x34100a,roughness:.22,metalness:.04,clearcoat:.75,clearcoatRoughness:.13,envMapIntensity:1.05});
const podmat=new T.MeshPhysicalMaterial({color:0xc37b2d,roughness:.6,bumpMap:noise,bumpScale:.065,envMapIntensity:.45,vertexColors:true});
const beanmat=new T.MeshPhysicalMaterial({color:0x59402a,roughness:.56,bumpMap:noise,bumpScale:.09,envMapIntensity:.45});
const veinmat=new T.MeshStandardMaterial({color:0x29150c,roughness:.82});
function bevelBox(w,h,d,r,mat){const s=new T.Shape(), x=w/2-r,y=h/2-r;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:r,bevelThickness:r,curveSegments:8});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return new T.Mesh(g,mat)}
function makeTile(w,h,d){const g=new T.Group();const m=bevelBox(w,h,d,.075,cocoa);g.add(m);
 // A fine raised, concentric relief pressed into each chocolate square.
 const lines=new T.Group();for(let j=0;j<3;j++){let pts=[];for(let k=0;k<=40;k++){let a=k/40*TAU;let rr= (.17-j*.043)*(1+.1*Math.cos(a*3+j));pts.push(new T.Vector3(Math.cos(a)*rr,Math.sin(a)*rr*1.34,d/2+.002));}let curve=new T.CatmullRomCurve3(pts,false);let line=new T.Mesh(new T.TubeGeometry(curve,40,.006,5,false),cocoaSide);lines.add(line)}g.add(lines);return g;}
const bar=new T.Group();scene.add(bar);const slab=bevelBox(2.45,4.32,.25,.072,cocoaSide);bar.add(slab);const tiles=[];
for(let row=0;row<5;row++)for(let col=0;col<3;col++){let tile=makeTile(.735,.765,.29);let x=(col-1)*.79,y=(2-row)*.83;tile.position.set(x,y,.18);bar.add(tile);tiles.push({tile,x,y,n:row*3+col});}
// Cacao pod: ridged organic geometry with per-vertex colour and tapered ends.
function pod(){const g=new T.SphereGeometry(1,72,52);const p=g.attributes.position;let colors=[];for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),ridge=(.5+.5*Math.cos(10*a+2.7*y));let taper=1-.16*y+.10*Math.cos(y*3.2);let r=(.91+.115*ridge)*taper;let k=1+.023*Math.sin(21*a+18*y);p.setXYZ(i,x*r*k,y*1.5,z*r*k);let c=new T.Color().setHSL(.065+.035*ridge+.013*Math.sin(y*7+a*3),.63,.31+.12*ridge+.06*y);colors.push(c.r,c.g,c.b)}g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();let group=new T.Group();group.add(new T.Mesh(g,podmat));let stem=new T.Mesh(new T.CylinderGeometry(.10,.16,.39,12),veinmat);stem.position.set(.02,1.55,.02);stem.rotation.z=.25;group.add(stem);return group;}
const origin=new T.Group();scene.add(origin);const cacao=pod();cacao.scale.setScalar(1.16);origin.add(cacao);
const beans=[];
for(let i=0;i<18;i++){const g=new T.Group();const geom=new T.SphereGeometry(1,24,16);let p=geom.attributes.position;for(let k=0;k<p.count;k++){let x=p.getX(k),y=p.getY(k),z=p.getZ(k);p.setXYZ(k,x*.33*(1+.07*Math.sin(y*11)),y*.51,z*.22*(1-.2*Math.cos(x*7)))}geom.computeVertexNormals();g.add(new T.Mesh(geom,beanmat));let pts=[];for(let j=0;j<=20;j++){let y=(j/20-.5)*.84;pts.push(new T.Vector3(.036*Math.sin(j*.71),y,.225*Math.sqrt(Math.max(0,1-y*y/.26))));}g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.013,5,false),veinmat));origin.add(g);beans.push({g,i});}
// Molten chocolate: an actual animated sculpted mesh, with flowing spiral waves.
const meltGroup=new T.Group();scene.add(meltGroup);
const surf=new T.PlaneGeometry(27,20,96,76);const sp=surf.attributes.position;const coords=[];for(let i=0;i<sp.count;i++)coords.push([sp.getX(i),sp.getY(i)]);
const molten=new T.Mesh(surf,liquid);molten.rotation.x=-.25;meltGroup.add(molten);
const drips=[];for(let i=0;i<9;i++){let m=new T.Mesh(new T.SphereGeometry(.25,32,24),liquid);meltGroup.add(m);drips.push(m)}
// Pack artwork is an original texture cropped from the existing generated concept photography.
const packGroup=new T.Group();scene.add(packGroup);const packs=[];
const packColors=[0x362016,0x67232c,0x213a29]; 
function canvasArt(color, label){let c=document.createElement('canvas');c.width=500;c.height=920;let ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,500,920);ctx.strokeStyle='#c6a16d';ctx.lineWidth=1.6;for(let j=0;j<18;j++){ctx.beginPath();for(let y=0;y<935;y+=5){let x=40+j*27+65*Math.sin(y/110+j*.2)+43*Math.sin(y/150-j*.5);if(y===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke()}ctx.fillStyle=color;ctx.fillRect(0,322,500,240);ctx.fillStyle='#e9c58b';ctx.textAlign='center';ctx.font='56px Georgia';ctx.fillText('c o n t o u r',250,413);ctx.font='25px Georgia';ctx.fillText('70% CACAO',250,464);ctx.font='19px Arial';ctx.fillText(label.toUpperCase(),250,514);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const fallbackColors=['#38251b','#6c2637','#233829'];
for(let i=0;i<3;i++){
 const f=new T.MeshPhysicalMaterial({map:canvasArt(fallbackColors[i],['Classic dark','Cranberry','Arabica'][i]),roughness:.72,clearcoat:.06,envMapIntensity:.5});
 const side=new T.MeshPhysicalMaterial({color:packColors[i],roughness:.76,envMapIntensity:.4});
 // Box geometry has printable front, solid back and narrow folded seams.
 const mesh=new T.Mesh(new T.BoxGeometry(2.38,5.02,.35),[side,side,side,side,f,side]);let g=new T.Group();g.add(mesh);
 const edge=new T.Mesh(new T.BoxGeometry(2.39,.035,.36),new T.MeshStandardMaterial({color:packColors[i],roughness:.8}));edge.position.y=2.49;g.add(edge);packGroup.add(g);packs.push({g,f});
}
const bitmap=new Image();bitmap.onload=()=>{[[413,139,188,431],[625,139,190,461],[840,139,191,461]].forEach(([x,y,w,h],i)=>{let c=document.createElement('canvas');c.width=512;c.height=1100;const ctx=c.getContext('2d');ctx.drawImage(bitmap,x,y,w,h,0,0,512,1100);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();packs[i].f.map.dispose();packs[i].f.map=tex;packs[i].f.needsUpdate=true;});};bitmap.src='./collection.webp';
// A soft, spatial contact shadow underneath the suspended object.
let shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=256;let sh=shadowCanvas.getContext('2d'),grad=sh.createRadialGradient(128,128,0,128,128,125);grad.addColorStop(0,'rgba(43,20,8,.32)');grad.addColorStop(.45,'rgba(43,20,8,.14)');grad.addColorStop(1,'rgba(43,20,8,0)');sh.fillStyle=grad;sh.fillRect(0,0,256,256);
const shadow=new T.Mesh(new T.PlaneGeometry(6,2.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));scene.add(shadow);
let lastTime=performance.now(),start=lastTime, frame=0;
function tick(now,forced=null){
 if(!capture)requestAnimationFrame(tick);let dt=Math.min(.05,(now-lastTime)/1000), t=(now-start)/1000;lastTime=now;
 current=forced!==null?forced:reduce?target:lerp(current,target,1-Math.exp(-dt*7));let phase=Math.round(current);activate(phase);
 let base=small?0:3.0, py=small?1.38:0, scale=small?.70:1;
 let from0=1-ease((current-.20)/.85), into1=ease((current-.18)/.65), out1=1-ease((current-1.16)/.67), to2=ease((current-1.27)/.67), from2=1-ease((current-2.28)/.62), to3=ease((current-2.32)/.66);
 let meltWeight=into1*out1, barWeight=Math.max(from0,to2*from2);
 let targetBg=new T.Color(phase===3?flavorBg[flavor]:bg[phase]);bgNow.lerp(targetBg,1-Math.exp(-dt*3.8));stage.style.background=bgNow.getStyle();
 // Sculptural bar rotates into the melt; emerges from the melt and opens into an exploded composition.
 bar.visible=barWeight>.045;
 let explode=ease((current-1.75)/.55)*from2;
 let bScale=scale*(.96+.04*from0)*Math.max(.025,barWeight);
 bar.scale.setScalar(bScale);
 bar.position.set(lerp(base,-base*.88,ease((current-1.1)/.75)),py+.16*Math.sin(t*.7)-.12*(1-from0),.4);
 bar.rotation.set(-.16+.18*from0+.1*Math.sin(t*.7)*(reduce?0:1),-.36+from0*.13+(reduce?0:mouseX*.13),-.23+from0*.05+explode*.17);
 slab.scale.setScalar(1-.97*explode);slab.visible=explode<.965;
 for(const {tile,x,y,n} of tiles){let delay=ease(explode*1.22-n*.012);tile.position.set(x*(1+delay*.48)+Math.sin(n*3.18)*.16*delay,y*(1+delay*.26)+Math.cos(n*2.4)*.13*delay,.18+delay*(.12+seeded(n)*1.0));tile.rotation.set(delay*Math.sin(n*2)*.4,delay*Math.cos(n*2.4)*.52,delay*Math.sin(n*1.1)*.21);}
 origin.visible=from0>.045;origin.scale.setScalar(scale*Math.max(.01,from0));
 origin.position.set(base,py,0);
 cacao.position.set(1.54,-1.19,-.65);cacao.rotation.set(.24,.62+t*.17,-.95);
 for(const {g,i} of beans){let a=i/18*TAU;let radius=2.1+seeded(i+18)*.65;g.position.set(Math.cos(a+t*.10)*radius,Math.sin(a+t*.10)*radius*.85-.05,Math.sin(i*4.2)*.8-.2);g.rotation.set(i*.4+t*.21,i*.92+t*.15,i*.52);g.scale.setScalar(.43+seeded(i+50)*.3);}
 // Full-screen liquid close-up, smoothly flowing around a sculpted vortex.
 meltGroup.visible=meltWeight>.003;
 meltGroup.position.set(lerp(base,0,meltWeight),0,-2.6+(meltWeight-.9)*3.6);
 meltGroup.scale.setScalar(.04+1.01*ease(meltWeight));
 meltGroup.rotation.z=.16+current*.22;
 if(meltGroup.visible && (capture||frame%2===0)){
   for(let i=0;i<sp.count;i++){let [x,y]=coords[i],dx=x-2.0,dy=y-.6,r=Math.sqrt(dx*dx+dy*dy)+.03,ang=Math.atan2(dy,dx);let spiral=r*2.12+ang*2.0-t*.85;let z=.61*Math.sin(spiral)*Math.exp(-r*.075)+.27*Math.cos(x*.7+y*.95+t*.43)+.18*Math.sin(r*3.1-ang*1.6+t*.5)+.12*Math.sin(x*1.2-y*.7);z+=.57*Math.exp(-r*r*.12);sp.setZ(i,z);}
   sp.needsUpdate=true;surf.computeVertexNormals();
 }
 drips.forEach((m,i)=>{let a=i/9*TAU+t*.13, r=2.6+seeded(i+44)*3;m.position.set(2+Math.cos(a)*r,.6+Math.sin(a)*r,.7+seeded(i)*.7);m.scale.setScalar(.30+seeded(i+5)*.55);});
 // Packs orbit into the foreground, with a physical rotation when selecting a new flavour.
 packGroup.visible=to3>.005;packGroup.position.set(small?0:base*.83,py-.03,.3);packGroup.scale.setScalar(Math.max(.01,to3)*scale*.86);
 flavorMotion*=Math.exp(-dt*3);let activeX=flavor*1.0;
 for(let i=0;i<3;i++){let {g}=packs[i];let rel=i===flavor?0:((i-flavor+3)%3===1?-1:1);let desired=new T.Vector3(rel*1.60,rel===0?.08:-.27,rel===0?1.0:-.9);g.position.lerp(desired,1-Math.exp(-dt*6));let desiredScale=rel===0?1:.80;g.scale.lerp(new T.Vector3(desiredScale,desiredScale,desiredScale),1-Math.exp(-dt*5.6));g.rotation.y=lerp(g.rotation.y,rel===0?-.13+mouseX*.12+flavorMotion*2.1:rel*.35,1-Math.exp(-dt*5));g.rotation.z=lerp(g.rotation.z,rel*.09,1-Math.exp(-dt*5));g.rotation.x=.04+Math.sin(t*.5+i)*.035; }
 packGroup.rotation.y=-.08+Math.sin(t*.45)*.035;packGroup.rotation.z=.025*Math.sin(t*.6);
 shadow.visible=barWeight>.03||to3>.05;shadow.position.set(lerp(bar.position.x,base,to3),py-2.78,-1.3);shadow.scale.setScalar(scale);shadow.material.opacity=.8*Math.max(barWeight,to3);
 // Subtle perspective response to pointer, never hijacking the user's scroll.
 camera.position.x=lerp(camera.position.x,(reduce?0:mouseX)*.18,dt*2.8);camera.position.y=lerp(camera.position.y,(reduce?0:-mouseY)*.10,dt*2.8);camera.lookAt(0,0,0);
 renderer.render(scene,camera);frame++;if(frame===2)loader.classList.add('hide');
}
function resize(){small=innerWidth<701;renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(capture?1:Math.min(devicePixelRatio,1.5));camera.aspect=innerWidth/innerHeight;camera.fov=small?50:36;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();window.__CONTOUR={renderer,scene,version:'2.0',get phase(){return current},...(capture?{renderAt:(phase,seconds,f=flavor)=>{if(f!==flavor){flavors[f].click()}window.scrollTo({top:phase*document.querySelector('.chapter').offsetHeight,behavior:'instant'});scrollState();const now=start+seconds*1000;tick(now,phase);loader.classList.add('hide')}}:{})};if(capture){tick(start,0);loader.classList.add('hide')}else requestAnimationFrame(tick);

}
