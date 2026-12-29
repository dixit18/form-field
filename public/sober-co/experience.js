/* Sober & Co — independent 3D experience.
   Particle trajectories are computed by the compiled Blood module; Three is the GPU drawing host.
   No remote runtime dependencies. Original geometry, label art and procedural fruit textures. */
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},seg=(p,a,b)=>smooth((p-a)/(b-a)),TAU=Math.PI*2;
const params=new URLSearchParams(location.search),capture=params.has('capture'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,stage=$('.stage'),journey=$('.experience'),canvas=$('#world'),visual=$('.visual'),panels=$$('.copy');
const flavors=[
 {name:'Yuzu Soda',short:'YUZU',top:'JAPANESE CITRUS',sub:'LOW SUGAR',bg:'#dce94d',light:'#f1efac',accent:'#4f630e',ink:'#1b1e18',label:'#ffbd39',dark:'#191919',fruit:'#edd34a',pulp:'#f3d76c',drink:0xdba22b,hero:'Bright Japanese citrus. A little less sweet, a lot more alive.',ingredient:'BRIGHT<br>BY<br><em>NATURE.</em>',detail:'Fragrant yuzu brings floral, honeyed lemon notes. Light, crisp, never ordinary.'},
 {name:'Grapefruit Soda',short:'GRAPEFRUIT',top:'TART CITRUS SODA',sub:'LOW SUGAR',bg:'#f6a69d',light:'#ffe0cb',accent:'#ad3444',ink:'#271c1b',label:'#fa8580',dark:'#762b3a',fruit:'#edaa55',pulp:'#f06c67',drink:0xde655a,hero:'A bright, tart grapefruit hit. Crisp refreshment with a clean finish.',ingredient:'FRESH.<br>TART.<br><em>ALIVE.</em>',detail:'Real grapefruit flavour: zesty, bright and deliberately low in sugar.'},
 {name:'Ginger Ale',short:'GINGER ALE',top:'GINGER + LIME',sub:'ZERO SUGAR',bg:'#b8de73',light:'#e8f4c9',accent:'#285831',ink:'#23281c',label:'#b4d980',dark:'#285c36',fruit:'#91bd45',pulp:'#c6e47a',drink:0xdca83c,hero:'A crisp ginger kick and a hint of kaffir lime. Zero sugar.',ingredient:'A LITTLE<br>MORE<br><em>KICK.</em>',detail:'Natural ginger meets a refreshing hint of kaffir lime for a bright, zero-sugar ginger ale.'},
 {name:'Tonic Water',short:'TONIC WATER',top:'CRISP BOTANICALS',sub:'ZERO SUGAR',bg:'#f3c45c',light:'#ffedbe',accent:'#8e491b',ink:'#29221c',drink:0xede2c5,hero:'Crisp tonic, with bright botanical character.',ingredient:'A CLASSIC.<br><em>YOUR TWIST.</em>',detail:'A crisp tonic to serve chilled or dress up with a twist of lemon. The citrus is a suggested garnish.'},
 {name:'Soda Water',short:'SODA WATER',top:'CLEAN CARBONATION',sub:'ZERO SUGAR',bg:'#a8d9f4',light:'#e0f2fb',accent:'#1d5686',ink:'#152b3b',drink:0xeaf5fa,hero:'Clean carbonation. Make it your own.',ingredient:'KEEP IT<br><em>SIMPLE.</em>',detail:'Just sparkling water: a refreshing base for whatever you want to add. Try a lime wheel as a garnish.'}
];
let extraIce=0,garnishOn=false,dragYaw=0,dragStart=0,pulse=0,iceAt=0,garnishAt=0,flavorChanged=0;
let current=0,targetPhase=0,phase=0,ready=false,backend='loading',particleMode='pending',frameCount=0,simulationMs=0,bodyReady=false,active=0,render=()=>{},resize=()=>{},lenis=null,held=0,hand={x:0,y:0,power:0},lastTime=0,quality=1,slowFrames=0,fastFrames=0;
let lastUiChoice=-1;
function ui(p,immediate=false){
 const f=flavors[current],n=p<.65?0:p<1.26?1:p<1.77?2:p<2.62?3:4;
 if(active!==n||immediate||lastUiChoice!==current){active=n;lastUiChoice=current;panels.forEach((el,i)=>{el.classList.toggle('active',i===n);el.inert=i!==n});}else{return;}
 const dark=n===0||n===2||n===3;
 stage.classList.toggle('dark-studio',dark);
 $('.nav').classList.toggle('scene-dark',dark&&journey.getBoundingClientRect().bottom>innerHeight*.7);
 stage.style.setProperty('--bg',dark?'#101714':n===4?'#eee9d5':f.bg);stage.style.setProperty('--ink',dark?'#f6f7e6':f.ink);
 stage.style.setProperty('--accent',dark?f.bg:f.accent);
 stage.style.setProperty('--flavor-glow',f.bg);
 stage.dataset.chapter=String(n);
}
function choose(n){if(!Number.isInteger(n)||n<0||n>=flavors.length)return;if(current!==n){flavorChanged=performance.now()/1000;extraIce=0;garnishOn=false;garnishAt=0;updateServeButtons()}current=n;let f=flavors[n];$('[data-flavour]').textContent=f.name;$('[data-hero]').textContent=f.hero;$('[data-ingredient]').innerHTML=f.ingredient;$('[data-detail]').textContent=f.detail;$$('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.choice===n?'true':'false'));const fallback=$('.fallback img');fallback.src='./assets/brand/'+['yuzu','grapefruit','ginger','tonic','soda'][n]+'.webp';fallback.alt='Sober & Co '+f.name;ui(phase,true)}
$$('[data-choice]').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.choice)));
function scrollToPhase(p){let top=journey.offsetTop+(journey.offsetHeight-stage.offsetHeight)*p/3;lenis?lenis.scrollTo(top,{duration:1.22}):window.scrollTo({top,behavior:reduced?'instant':'smooth'})}
$$('[data-phase]').forEach(b=>b.addEventListener('click',()=>scrollToPhase(+b.dataset.phase)));
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const h=a.getAttribute('href');e.preventDefault();if(h==='#pour')return scrollToPhase(2);if(h==='#home')return scrollToPhase(0);let el=document.getElementById(h.slice(1));if(!el)return;lenis?lenis.scrollTo(el,{offset:-75,duration:1.15}):el.scrollIntoView({behavior:reduced?'instant':'smooth'})}));
if(!capture&&!reduced&&window.Lenis){lenis=new Lenis({duration:1.13,lerp:.1,smoothWheel:true,syncTouch:false});}
function updateServeButtons(){const a=$('#ice-button'),b=$('#garnish-button');if(a){a.textContent=extraIce>=3?'Ice added':'Add ice';a.disabled=extraIce>=3}if(b){b.setAttribute('aria-pressed',String(garnishOn));b.textContent=garnishOn?'Remove citrus':'Add citrus'}}
$('#ice-button')?.addEventListener('click',()=>{extraIce=Math.min(3,extraIce+1);iceAt=performance.now()/1000;pulse=1;updateServeButtons()});
$('#garnish-button')?.addEventListener('click',()=>{garnishOn=!garnishOn;garnishAt=performance.now()/1000;pulse=.8;updateServeButtons()});
$('#fizz-button')?.addEventListener('click',()=>{pulse=1.5});
function pointer(e){if(reduced)return;let r=visual.getBoundingClientRect();hand.x=(e.clientX-r.left)/r.width*5.8-2.9;hand.y=(.5-(e.clientY-r.top)/r.height)*5.8;hand.power=held?1.85:.4;if(held&&e.pointerType!=='touch'){dragYaw=clamp(dragYaw+(e.clientX-dragStart)*.012,-1.2,1.2);dragStart=e.clientX;}}
visual.addEventListener('pointermove',pointer);visual.addEventListener('pointerdown',e=>{held=1;dragStart=e.clientX;pulse=.9;pointer(e)});window.addEventListener('pointerup',()=>held=0);visual.addEventListener('pointerleave',()=>held=0);
window.__SOBER={get ready(){return ready},get backend(){return backend},get particleMode(){return particleMode},get phase(){return phase},get frames(){return frameCount},get simulationMs(){return simulationMs},get choice(){return current},get serve(){return {ice:extraIce,citrus:garnishOn,pulse}},choose,scrollToPhase,async frame(p,t=0,choice=current){if(choice!==current)choose(choice);phase=clamp(p,0,3);ui(phase,true);return render(t,phase)},async card(n){return window.__soberCard(n)}};
choose(0);
let lastReducedKey='';
function tick(t){if(capture)return;requestAnimationFrame(tick);if(lenis)lenis.raf(t);const h=journey.offsetHeight-stage.offsetHeight;targetPhase=clamp((scrollY-journey.offsetTop)/h*3,0,3);let dt=lastTime?Math.min(.05,(t-lastTime)/1000):.016;lastTime=t;phase=reduced?targetPhase:mix(phase,targetPhase,1-Math.exp(-dt*10.5));hand.power*=Math.exp(-dt*(held?.6:2.6));if(!reduced)pulse*=Math.exp(-dt*.85);if(!held)dragYaw*=Math.exp(-dt*1.25);if(!reduced&&ready&&backend==='WebGL2'&&journey.getBoundingClientRect().bottom>0){if(dt>.041){slowFrames++;fastFrames=0}else{fastFrames++;slowFrames=0}if(slowFrames>20&&quality>.66){quality=Math.max(.66,quality-.12);slowFrames=0;resize()}else if(fastFrames>140&&quality<1){quality=Math.min(1,quality+.08);fastFrames=0;resize()}}ui(phase);if(ready&&journey.getBoundingClientRect().bottom>0&&document.visibilityState==='visible'){let key=reduced?[phase,current,extraIce,garnishOn,pulse,visual.clientWidth,visual.clientHeight].join('|'):'';if(!reduced||key!==lastReducedKey){lastReducedKey=key;render(reduced?0:t/1000,phase)}}}
requestAnimationFrame(tick);
async function engine(){let a=await fetch('vendor/three-engine.js.gz');if(!a.ok)throw Error('3D bundle unavailable');const b=await a.arrayBuffer();let arr=new Uint8Array(b)[0]===31?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b;let u=URL.createObjectURL(new Blob([arr],{type:'text/javascript'}));try{return await import(u)}finally{URL.revokeObjectURL(u)}}
async function blood(){let r=await fetch('assets/fizz.wasm');if(!r.ok)throw Error('Blood module unavailable');let bytes=await r.arrayBuffer();let mod=await WebAssembly.compile(bytes),instance=await WebAssembly.instantiate(mod,{}),e=instance.exports;e.__wasm_call_ctors?.();if(!e.soda_particles)throw Error('Missing Blood export');return e}
(async()=>{
try{
const [T,wasm]=await Promise.all([engine(),blood(),document.fonts.ready]);particleMode='Blood 0.0.26 / WASM';
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:capture});backend='WebGL2';renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.05,40),rig=new T.Group();scene.add(rig);
const vec=(x,y,z)=>new T.Vector3(x,y,z);let seed=92637;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function texture(w,h,draw,srgb=true){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
// A procedural studio HDR environment gives the aluminium, droplets and glass
// broad softbox reflections instead of flat point-light-only shading.
const envScene=new T.Scene();envScene.background=new T.Color(0x69746c);
function softbox(w,h,x,y,z,color,intensity){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),toneMapped:false,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envScene.add(m);}
softbox(4.5,6.5,-4.5,3,5,0xfff4da,5);softbox(2,5,5,2,1,0xd6e8ff,5);softbox(5,1.2,0,6,-1,0xffffff,7);softbox(3.5,4,0,2,-6,0xffe8bc,4);softbox(8,5,0,-5,0,0xa8bca9,.7);
const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(envScene,.06).texture;scene.environmentIntensity=.87;pmrem.dispose();
function material(color,roughness=.4,metalness=0,more={}){let opts={color,roughness,metalness,envMapIntensity:1.05};for(let k of ['map','bumpMap','bumpScale','transparent','opacity','depthWrite','side','clearcoat','clearcoatRoughness','transmission','thickness','ior','attenuationColor','attenuationDistance','emissive','emissiveIntensity'])if(more[k]!==undefined)opts[k]=more[k];return new T.MeshPhysicalMaterial(opts)}
function mesh(geo,mat,parent,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
function lathe(profile,mat,parent){return mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),64),mat,parent)}
function ring(radius,tube,mat,parent,y){let q=mesh(new T.TorusGeometry(radius,tube,12,96),mat,parent,0,y,0);q.rotation.x=Math.PI/2;return q}
scene.add(new T.HemisphereLight(0xfff6d9,0x28381f,.77));
function light(col,int,x,y,z){let l=new T.DirectionalLight(col,int);l.position.set(x,y,z);scene.add(l)}light(0xffedd2,2.05,-3,5,5);light(0xffffff,2.8,4,2,-5);light(0xd9fff0,.40,4,1,4);
const silver=material(0xc9d2cf,.22,.92,{clearcoat:.4}),silverDark=material(0x8faaa5,.32,.93),innerDark=material(0x263e34,.28,.65),seal=material(0x4a5957,.4,.85);
const sphere=new T.SphereGeometry(1,8,5);
const keys=['yuzu','grapefruit','ginger','tonic','soda'],loader=new T.TextureLoader();async function loadTexture(url){let tex=await loader.loadAsync(url);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex}
const labelMaps=await Promise.all(keys.map(k=>loadTexture('assets/label-'+k+'.webp'))),labelMats=labelMaps.map(map=>material(0xffffff,.37,.07,{map,clearcoat:.62,clearcoatRoughness:.21}));
function can(index){let g=new T.Group();rig.add(g);let body=mesh(new T.CylinderGeometry(.645,.645,2.75,64,1,true),labelMats[index],g);body.rotation.y=Math.PI;const side=lathe([[.46,-1.55],[.54,-1.535],[.59,-1.49],[.632,-1.42],[.645,-1.375]],silver,g);ring(.53,.023,silver,g,-1.545);
 lathe([[.645,1.375],[.635,1.43],[.607,1.49],[.547,1.535],[.53,1.555]],silver,g);
 mesh(new T.CylinderGeometry(.527,.527,.025,96),silver,g,0,1.553,0);ring(.53,.028,silver,g,1.567);ring(.444,.012,silverDark,g,1.566);
 const hole=mesh(new T.CylinderGeometry(.115,.145,.009,32),innerDark,g,0,1.572,.235);hole.scale.set(1,1,1.45);const lidCover=mesh(new T.CylinderGeometry(.117,.147,.010,40),silver,g,0,1.578,.235);lidCover.scale.set(1,1,1.45);
 const tab=new T.Group();g.add(tab);tab.position.set(0,1.6,.055);let q=mesh(new T.TorusGeometry(.105,.032,12,32),silver,tab,0,0,-.09);q.rotation.x=Math.PI/2;q.scale.set(1,1.30,.85);let nose=mesh(new T.CylinderGeometry(.092,.092,.025,24),silver,tab,0,0,.065);nose.scale.set(1,1,1.13);mesh(new T.CylinderGeometry(.035,.035,.022,20),silverDark,tab,0,.015,.02);
 // Tiny condensation beads, physically attached to the cylindrical wall.
 const wet=new T.InstancedMesh(sphere,material(0xdffff2,.065,.05,{transparent:true,opacity:.67,depthWrite:false,clearcoat:1,clearcoatRoughness:.04}),115);wet.frustumCulled=false;g.add(wet);let d=new T.Object3D();for(let i=0;i<115;i++){let a=rand()*TAU,y=(rand()-.5)*2.53,r=.010+Math.pow(rand(),2.5)*.028;d.position.set(Math.sin(a)*.649,y,Math.cos(a)*.649);d.scale.set(r,r*(.8+rand()*.65),r*.78);d.rotation.set(0,a,0);d.updateMatrix();wet.setMatrixAt(i,d.matrix)}wet.instanceMatrix.needsUpdate=true;
 return {g,body,tab,hole,lidCover,set:i=>body.material=labelMats[i]}
}
const hero=can(0),lineup=[];
// Citrus cross sections: individual reflective pulp vesicles plus pith and peel.
const citrusMats=await Promise.all(['yuzu','grapefruit','ginger','yuzu','ginger'].map(async k=>{let [cut,peel]=await Promise.all([loadTexture('assets/optical-'+k+'.webp'),loadTexture('assets/peel-'+k+'.webp')]);return {pulp:material(0xffffff,.48,0,{map:cut,bumpMap:cut,bumpScale:.020}),peel:material(0xffffff,.75,0,{map:peel,bumpMap:peel,bumpScale:.032})}}));
function citrusHalf(){let g=new T.Group();rig.add(g);let h=new T.SphereGeometry(.70,48,24,0,TAU,0,Math.PI/2);h.rotateX(-Math.PI/2);let rind=mesh(h,citrusMats[0].peel,g);let face=mesh(new T.CircleGeometry(.700,48),citrusMats[0].pulp,g,0,0,.004);return {g,rind,face,set:i=>{rind.material=citrusMats[i].peel;face.material=citrusMats[i].pulp}}}
let fruitA=citrusHalf(),fruitB=citrusHalf(),fruitC=citrusHalf();
// Ginger root with knuckle branches, finely textured organic surface.
const gingerTex=texture(256,256,(c,w,h)=>{c.fillStyle='#c6a171';c.fillRect(0,0,w,h);for(let i=0;i<10000;i++){c.fillStyle=rand()>.5?'#fff1bc44':'#77503835';c.fillRect(rand()*w,rand()*h,1+rand()*3,.6+rand()*2)}for(let i=0;i<20;i++){c.strokeStyle='#875d3940';c.lineWidth=rand()*1.6+.5;c.beginPath();let y=rand()*h;c.moveTo(0,y);c.bezierCurveTo(80,y+10,150,y-10,w,y+5);c.stroke()}}),gingerMat=material(0xf6dfb4,.76,0,{map:gingerTex,bumpMap:gingerTex,bumpScale:.05}),ginger=new T.Group();rig.add(ginger);for(const a of [[0,0,0,.95,.36,.42,.3],[.6,.24,-.04,.52,.24,.28,-.6],[-.48,.24,.05,.40,.25,.27,1.2],[.20,-.23,.28,.47,.24,.26,-.4],[-.66,-.17,-.06,.32,.27,.24,-.3]]){let [x,y,z,sx,sy,sz,rot]=a;let m=mesh(new T.SphereGeometry(1,32,22),gingerMat,ginger,x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rot;}
const glassGroup=new T.Group();rig.add(glassGroup);
let glassMat=material(0xcce6e5,.095,0,{transparent:true,opacity:.15,depthWrite:false,clearcoat:1,clearcoatRoughness:.035,side:T.DoubleSide}),glassRim=material(0xe8fff7,.13,.15,{transparent:true,opacity:.55,clearcoat:1,depthWrite:false}),liquidMat=material(flavors[0].drink,.15,.04,{transparent:true,opacity:.73,depthWrite:false,clearcoat:1,clearcoatRoughness:.09}),iceMat=material(0xc5eaff,.095,.03,{transparent:true,opacity:.40,depthWrite:false,clearcoat:1,clearcoatRoughness:.10});
const glassShape=[[.48,-1.48],[.56,-1.455],[.61,-1.38],[.67,.42],[.665,.48],[.638,.48],[.637,.42],[.585,-1.36],[.55,-1.40],[.48,-1.42]];
let glass=lathe(glassShape,glassMat,glassGroup);glass.renderOrder=4;ring(.655,.026,glassRim,glassGroup,.47).renderOrder=6;ring(.54,.026,glassRim,glassGroup,-1.433).renderOrder=6;const baseGlass=mesh(new T.CylinderGeometry(.547,.51,.09,72),glassMat,glassGroup,0,-1.42,0);baseGlass.renderOrder=4;
const liquid=mesh(new T.CylinderGeometry(.626,.56,1.73,84),liquidMat,glassGroup,0,-.49,0);liquid.renderOrder=2;const liquidTop=mesh(new T.CircleGeometry(.625,80),material(0xffda83,.12,.05,{transparent:true,opacity:.75,clearcoat:1,depthWrite:false}),glassGroup,0,.39,0);liquidTop.rotation.x=-Math.PI/2;liquidTop.renderOrder=3;
// Subtle highball grooves; a thick glass base catches the light.
for(let i=0;i<12;i++){let a=i/12*TAU, geo=new T.CylinderGeometry(.004,.006,1.10,5);let q=mesh(geo,glassRim,glassGroup,Math.cos(a)*.621,-.82,Math.sin(a)*.621);q.rotation.z=-Math.cos(a)*.055;q.rotation.x=Math.sin(a)*.055;q.renderOrder=5}
// Rounded, irregular clear cocktail ice rather than flat faceted cubes.
let iceGeo=new T.BoxGeometry(.53,.53,.53,8,8,8),posIce=iceGeo.attributes.position,normalIce=iceGeo.attributes.normal;
for(let i=0;i<posIce.count;i++){let v=vec(posIce.getX(i),posIce.getY(i),posIce.getZ(i)),core=vec(clamp(v.x,-.180,.180),clamp(v.y,-.180,.180),clamp(v.z,-.180,.180)),n=v.clone().sub(core).normalize();
 let w=.085+.012*Math.sin(v.x*31+v.z*19)*Math.cos(v.y*21),r=core.addScaledVector(n,w);posIce.setXYZ(i,r.x,r.y,r.z);normalIce.setXYZ(i,n.x,n.y,n.z);}
const ice=Array.from({length:8},(_,i)=>{let q=mesh(iceGeo,iceMat,glassGroup);q.renderOrder=3;return q});
// A sliced fruit separates in depth, including a whole irregular peel and
// thin cross-section discs. All geometry is lit in the same 3D scene.
function sliceFruit(){const g=new T.Group();rig.add(g);const edge=mesh(new T.CylinderGeometry(.70,.70,.11,64,1,true),citrusMats[0].peel,g);edge.rotation.x=Math.PI/2;let fronts=[];for(let sign of [-1,1]){let m=mesh(new T.CircleGeometry(.70,64),citrusMats[0].pulp,g,0,0,sign*.056);if(sign<0)m.rotation.y=Math.PI;fronts.push(m)}return {g,set:i=>{edge.material=citrusMats[i].peel;fronts.forEach(m=>m.material=citrusMats[i].pulp)}}}
const slices=Array.from({length:4},sliceFruit);
const wholeFruit=new T.Group();rig.add(wholeFruit);let wholeGeom=new T.SphereGeometry(.81,64,40);
for(let i=0;i<wholeGeom.attributes.position.count;i++){let p=wholeGeom.attributes.position,v=new T.Vector3(p.getX(i),p.getY(i),p.getZ(i));let wave=1+.025*Math.sin(v.x*23+v.z*11)*Math.cos(v.y*26);v.multiplyScalar(wave);p.setXYZ(i,v.x,v.y*.93,v.z)}
wholeGeom.computeVertexNormals();const wholeMesh=mesh(wholeGeom,citrusMats[0].peel,wholeFruit);
// A continuous, irregular liquid sheet with distinct thickness and ragged edges.
// An analytical mesh: never a flat billboard, film, or sprite.
const NR=96,NW=10,arcPositions=new Float32Array((NR+1)*(NW+1)*3),arcIndices=[];
for(let i=0;i<NR;i++)for(let k=0;k<NW;k++){let a=i*(NW+1)+k;arcIndices.push(a,a+1,a+NW+1,a+1,a+NW+2,a+NW+1)}
const arcGeo=new T.BufferGeometry();arcGeo.setAttribute('position',new T.BufferAttribute(arcPositions,3));arcGeo.setIndex(arcIndices);
const arcMat=material(0xffd48a,.066,.09,{transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false,clearcoat:1,clearcoatRoughness:.06});
const splashSheet=mesh(arcGeo,arcMat,rig);splashSheet.frustumCulled=false;splashSheet.renderOrder=2;
function arcUpdate(p,t,amt,mode=0,fill=0){
 splashSheet.visible=amt>.02;if(!splashSheet.visible)return;
 arcMat.opacity=.22+.38*amt;
 for(let j=0;j<=NR;j++){let u=j/NR,a=-.67+u*4.9+(mode===1?1.4:0),edge=Math.pow(Math.sin(Math.PI*u),.60);
  const rr=(mode===1?.63:1.59)+(mode===1?.24:.22)*Math.sin(u*8+t*.75);
  for(let k=0;k<=NW;k++){let v=k/NW-.5;let jagged=.62+.26*Math.sin(u*37+t*2)+.18*Math.sin(u*93-t*3);let r=rr+v*(mode===1?.31:.57)*edge*jagged;
    let q=(j*(NW+1)+k)*3;
    if(mode===1){const v2=k/NW,theta=u*TAU,r2=.18+v2*(.38+.035*Math.cos(theta*6+t*3));const surface=-1.36+1.73*fill;arcPositions[q]=.35+Math.cos(theta)*r2;arcPositions[q+1]=surface+Math.pow(v2,1.6)*(.06+.13*Math.pow(.5+.5*Math.sin(theta*7+t*3),2));arcPositions[q+2]=Math.sin(theta)*r2;}
    else{arcPositions[q]=Math.cos(a)*r;arcPositions[q+1]=Math.sin(a)*r*1.25+v*.37;arcPositions[q+2]=-.30+Math.sin(u*9+t*.7)*.53+v*.49;}
  }
 }
 arcGeo.attributes.position.needsUpdate=true;arcGeo.computeVertexNormals();
}
const glassFruit=citrusHalf();glassFruit.g.visible=false;
// A continuous curved jet with a varying elliptical cross-section; matches the Blood droplet stream.
const PN=52,PK=12,pbuf=new Float32Array((PN+1)*(PK+1)*3),inds=[];for(let j=0;j<PN;j++)for(let k=0;k<PK;k++){let a=j*(PK+1)+k;inds.push(a,a+1,a+PK+1,a+1,a+PK+2,a+PK+1)}let jetGeo=new T.BufferGeometry();jetGeo.setAttribute('position',new T.BufferAttribute(pbuf,3));jetGeo.setIndex(inds);const jetMat=material(flavors[0].drink,.15,.05,{transparent:true,opacity:.84,depthWrite:false,clearcoat:1});let jet=mesh(jetGeo,jetMat,rig);jet.frustumCulled=false;jet.renderOrder=3;
function jetUpdate(strength,t,fill){jet.visible=strength>.01;if(!jet.visible)return;for(let j=0;j<=PN;j++){let u=j/PN,px=-.33+u*.68,py=1.49-.65*u-(2.24-1.73*fill)*u*u,pz=.06;let r=(.078+.040*Math.sin(u*9-t*6)+.02*Math.sin(u*17-t*12))*strength*(1-.31*u);for(let k=0;k<=PK;k++){let a=k/PK*TAU,ix=(j*(PK+1)+k)*3;pbuf[ix]=px+Math.cos(a)*r;pbuf[ix+1]=py+Math.cos(a)*r*.24;pbuf[ix+2]=pz+Math.sin(a)*r}}jetGeo.attributes.position.needsUpdate=true;jetGeo.computeVertexNormals();}
const particleCount=matchMedia('(max-width:720px)').matches?265:520,ptr=wasm.blood_alloc(particleCount*16,16)>>>0;if(!ptr)throw Error('Blood particle buffer allocation failed');const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,5),material(0xfff4dd,.075,.07,{transparent:true,opacity:.62,depthWrite:false,clearcoat:1,clearcoatRoughness:.03}),particleCount);drops.frustumCulled=false;drops.renderOrder=4;rig.add(drops);const dummy=new T.Object3D();
const shadowMap=texture(256,256,(c,w,h)=>{let g=c.createRadialGradient(w/2,h/2,6,w/2,h/2,w/2);g.addColorStop(0,'#17372055');g.addColorStop(.55,'#17372029');g.addColorStop(1,'#17372000');c.fillStyle=g;c.fillRect(0,0,w,h)});const shadow=mesh(new T.PlaneGeometry(5.5,3.6),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),rig,0,-1.86,0);shadow.rotation.x=-Math.PI/2;
// A polished cylindrical tasting plinth anchors both objects in the final frame.
const pedestal=new T.Group();rig.add(pedestal);const pedestalMat=material(0xcbd4aa,.48,.1,{clearcoat:.3});
const pedestalBody=lathe([[0,-.15],[1.76,-.15],[1.84,-.10],[1.87,-.03],[1.84,.025],[1.78,.075],[0,.075]],pedestalMat,pedestal);
const topShadow=mesh(new T.PlaneGeometry(3.5,2.55),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),pedestal,0,.083,0);topShadow.rotation.x=-Math.PI/2;
function visible(o,v){o.visible=v>.012;o.scale.setScalar(Math.max(.012,v))}
let lastChoice=-1,cardMode=false,entranceStart=performance.now()/1000;
const lerpVec=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const keysPose=(p,keys)=>{if(p<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(p<=keys[i][0])return lerpVec(keys[i-1][1],keys[i][1],seg(p,keys[i-1][0],keys[i][0]));return keys.at(-1)[1]};
const bumpy=(t,i)=>Math.sin(t*.8+i*1.8);
function update(p,t){
 const f=flavors[current];
 if(lastChoice!==current){hero.set(current);[fruitA,fruitB,fruitC,glassFruit,...slices].forEach(o=>o.set(current));wholeMesh.material=citrusMats[current].peel;liquidMat.color.setHex(f.drink);jetMat.color.setHex(f.drink);liquidTop.material.color.setHex(f.drink);arcMat.color.setHex(f.drink).lerp(new T.Color(0xfff4d5),.15);pedestalMat.color.set(f.bg).lerp(new T.Color(0xc9cdb5),.48);lastChoice=current}
 // The hero physically moves out of the ingredient path, comes forward for
 // the macro tab reveal, and tips into the glass. No model swap between shots.
 const pos=keysPose(p,[[0,[.18,.12,.60]],[.66,[.25,.62,.10]],[1.02,[1.42,.75,-1.0]],[1.36,[0,.0,0]],[1.62,[.0,-.25,0]],[1.95,[-1.28,1.49,0]],[2.45,[-1.28,1.49,0]],[2.90,[-.87,-.10,-.07]],[3,[-.87,-.10,-.07]]]);
 let cs=keysPose(p,[[0,[1.18]],[.7,[.97]],[1.06,[.61]],[1.34,[1.18]],[1.65,[1.04]],[1.96,[.77]],[2.45,[.77]],[2.96,[.93]]])[0];
 let ro=keysPose(p,[[0,[.05,-.10,-.30]],[.62,[.15,-.35,.23]],[1.04,[.10,-.45,.27]],[1.40,[1.27,-.12,-.06]],[1.64,[1.18,-.12,-.10]],[1.97,[-.08,-.22,-Math.PI*.60]],[2.46,[-.08,-.22,-Math.PI*.60]],[2.95,[.045,-.05,.09]]]);
 const canReveal=seg(p,1.65,1.96)*(1-seg(p,2.46,2.79));hero.g.visible=true;hero.g.scale.setScalar(cs);hero.g.position.set(...pos);hero.g.position.y+=Math.sin(t*1.1)*.045*(1-canReveal);hero.g.rotation.set(ro[0],ro[1]+dragYaw*(1-canReveal)+Math.sin(t*.5)*.07*(1-canReveal),ro[2]);
 let open=seg(p,1.35,1.56);hero.tab.rotation.x=-1.0*open;hero.lidCover.visible=open<.48;
 if(p<.28&&!reduced){const entry=seg(capture?t:Math.max(0,t-entranceStart),0,1.18),w=(1-entry)*(1-seg(p,.05,.28));hero.g.position.y-=w*1.12;hero.g.position.z-=w*.75;hero.g.rotation.z-=w*.75;hero.g.rotation.y-=w*.85;hero.g.scale.multiplyScalar(1-w*.18);}
 const mouth=vec(0,1.572,.235).applyQuaternion(hero.g.quaternion).multiplyScalar(cs);
 hero.g.position.x=mix(hero.g.position.x,-.33-mouth.x,canReveal);hero.g.position.y=mix(hero.g.position.y,1.49-mouth.y,canReveal);hero.g.position.z=mix(hero.g.position.z,.06-mouth.z,canReveal);
 // Flavour: full fruit travels into the focal plane, opens into sections, and
 // travels past the camera. Ginger root is shown on Ginger Ale; citrus on
 // mixers is a serving garnish rather than a claim about the formula.
 const reveal=seg(p,.42,.86),split=seg(p,.68,1.10),leave=seg(p,1.1,1.36),ingredient=(1-leave);
 const fruitStrength=(1-seg(p,.48,.70))*1.0;
 visible(fruitA.g,fruitStrength*.89);fruitA.g.position.set(-1.3,-.93,.55);fruitA.g.rotation.set(.14,-.5,t*.12);
 visible(fruitB.g,fruitStrength*.59);fruitB.g.position.set(1.38,.92,-.28);fruitB.g.rotation.set(-.18,.4,-t*.18);
 visible(fruitC.g,0);
 let wf=reveal*(1-split)*ingredient;if(current===2)wf=0;
 visible(wholeFruit,wf*1.34);wholeFruit.position.set(-.3,-.06,.6);wholeFruit.rotation.set(.29,t*.37,.25);
 ginger.visible=current===2&&ingredient>.04&&reveal>.02;ginger.scale.setScalar(reveal*ingredient*1.24);ginger.position.set(-.35,-.25,.58);ginger.rotation.set(.2,t*.4,.15);
 slices.forEach((o,i)=>{let v=split*ingredient*(current===2?.72:1),j=i-1.5;
  visible(o.g,v*(.87+Math.sin(i*1.6)*.08));o.g.position.set(-.33+j*.79*split,Math.sin(i*1.9)*.6*split-.04,j*.56*split+.54);
  o.g.rotation.set(-.15+j*.15,.36-j*.45+Math.sin(t*.65+i)*.10,j*.22+t*.12);
 });
 let macro=seg(p,1.15,1.38)*(1-seg(p,1.66,1.84)),pop=seg(p,1.38,1.51);
 drops.material.color.setHex(current===1?0xffd5ce:0xfff1cc);
 let gs=seg(p,1.64,1.97);visible(glassGroup,gs*mix(1,1.12,seg(p,2.65,2.98)));glassGroup.position.set(mix(.35,.83,seg(p,2.62,2.98)),-.04,0);
 const fill=seg(p,1.92,2.49);liquid.scale.y=Math.max(.018,fill);liquid.position.y=-1.36+.865*fill;liquidTop.position.y=-1.36+1.73*fill;liquidTop.visible=fill>.026;liquidTop.rotation.z=.035*Math.sin(t*5)*canReveal;
 ice.forEach((q,i)=>{const base=i<5,added=i-4,show=base||extraIce>=added;let fall=base?1:reduced?1:seg(t,iceAt+(added-extraIce)*.1,iceAt+.7);
 q.visible=show;const angle=i*2.399,rad=.19+(i%2)*.09;
 q.position.set(Math.cos(angle)*rad,Math.min(.24,-1.04+i*.16+fill*.61)+(1-fall)*3.05,Math.sin(angle)*rad);q.rotation.set(.43+i*.53,.22+i*.71,i*.42+bumpy(t,i)*.049);
 q.scale.setScalar(base?1:.83);
 });
 const serveReveal=seg(p,2.52,2.90);visible(glassFruit.g,(garnishOn?1:0)*serveReveal*.66);let drop=garnishOn?(reduced?1:seg(t,garnishAt,garnishAt+.65)):0;glassFruit.g.position.set(1.39,.39+(1-drop)*2.5,.06);glassFruit.g.rotation.set(.10,-.32,.25+(1-drop)*1.1);
 jetUpdate(seg(p,1.90,2.04)*(1-seg(p,2.43,2.59)),t,fill);
 const heroWave=(1-seg(p,.65,.94))*(.86+.14*Math.sin(t*1.3));let splash=seg(p,1.98,2.1)*(1-seg(p,2.40,2.64))*.68;
 arcUpdate(p,t,Math.max(heroWave,splash),splash>heroWave?1:0,fill);
 lineup.forEach(({g})=>{g.visible=false});
 // Blood drives the rising carbonation, fruit burst and pour particles. Map
 // its stable phase contract to the longer cinematographic sequence.
 const bp=p<1.25?mix(0,1.15,seg(p,0,1.25)):p<1.85?1.13:mix(1.68,2.35,seg(p,1.85,2.56));
 let before=performance.now(),n=wasm.soda_particles(ptr,particleCount*4,t,bp,hand.x,hand.y,hand.power+pulse,fill);simulationMs=performance.now()-before;if(n!==particleCount)throw Error('Blood returned unexpected particle count');
 let buffer=new Float32Array(wasm.memory.buffer,ptr,particleCount*4),fade=1-seg(p,2.50,2.95)*.22;
 drops.visible=true;for(let i=0;i<particleCount;i++){let a=i*4,r=buffer[a+3]*fade,isJet=i<particleCount/4;let x=buffer[a],y=buffer[a+1],z=buffer[a+2];
 if(macro>.01){let k=i*2.399,age=(t*1.4+i*.071)%1;let rad=.08+age*.73;x=mix(x,Math.cos(k)*rad,macro);z=mix(z,.52+Math.sin(k)*rad,macro);y=mix(y,.40+age*.74,macro);r*=mix(1,pop*(.45+.45*Math.sin(Math.PI*age)),macro);}
 if(p>2.45){if(isJet)r*=1-seg(p,2.45,2.61);x+=.48*serveReveal; if(!isJet){y+=pulse*.12*Math.sin(i*.99+t*5);r*=1+pulse*.68;}}
 if(p<.64){r*=1.1+Math.min(.9,pulse)+(i%13===0?.95:0);x*=1.20;z+=.16}
 dummy.position.set(x,y,z);dummy.scale.set(r,r*(isJet&&p>1.9?1.38:1),r);dummy.updateMatrix();drops.setMatrixAt(i,dummy.matrix)}
 drops.instanceMatrix.needsUpdate=true;
 shadow.position.y=-1.94;shadow.scale.setScalar(mix(1.13,1.0,macro));shadow.visible=macro<.56&&serveReveal<.3;visible(pedestal,serveReveal);pedestal.position.set(-.04,-1.68,0);pedestal.scale.set(serveReveal*1.25,Math.max(.02,serveReveal),serveReveal*.79);
}
let lastW=0,lastH=0,lastRatio=0;
function adjust(){let w=visual.clientWidth,h=visual.clientHeight;let ratio=capture?1:Math.min(devicePixelRatio||1,innerWidth<720?1.25:1.65)*quality;if(!w||!h||w===lastW&&h===lastH&&ratio===lastRatio)return;lastW=w;lastH=h;lastRatio=ratio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
resize=adjust;window.addEventListener('resize',resize);adjust();
render=(t,p)=>{if(cardMode)return;adjust();update(p,t);
 const mobile=innerWidth<=720;
 const cam=keysPose(p,[[0,[.13,.18,8.75]],[.65,[.3,.17,9.0]],[1.05,[-.55,.20,7.45]],[1.42,[.0,.85,4.8]],[1.65,[.22,.8,4.85]],[1.95,[.18,.16,8.7]],[2.5,[.20,.18,8.35]],[2.95,[.12,.20,8.6]]]);
 const look=keysPose(p,[[0,[0,0,0]],[1.05,[0,.08,.10]],[1.4,[0,.20,.45]],[1.65,[0,.06,.55]],[1.95,[0,.08,0]],[3,[0,0,0]]]);
 const mobileOffset=keysPose(p,[[0,[2.05]],[.66,[1.6]],[1.02,[1.2]],[1.42,[.85]],[1.65,[.85]],[2.05,[2.05]],[2.5,[2.05]],[2.95,[1.8]]])[0];
 const mobilePourCenter=mobile?-.34*seg(p,1.72,1.99)*(1-seg(p,2.51,2.84)):0;
 camera.position.set(cam[0]+mobilePourCenter,cam[1],cam[2]+(mobile?mobileOffset+Math.max(0,.88-camera.aspect)*2.7:0));camera.lookAt(look[0]+mobilePourCenter,look[1],look[2]);rig.rotation.set(0,0,0);renderer.render(scene,camera);frameCount++};
window.__soberCard=async(n)=>{cardMode=true;choose(n);update(0,0);[fruitA.g,fruitB.g,fruitC.g,ginger,glassGroup,glassFruit.g,jet,drops,shadow,...lineup.map(x=>x.g)].forEach(o=>o.visible=false);hero.g.visible=true;hero.g.scale.setScalar(1.07);hero.g.position.set(0,0,0);hero.g.rotation.set(.08,-.11,-.11);camera.position.set(0,0,7.35);camera.lookAt(0,0,0);rig.rotation.set(0,0,0);renderer.render(scene,camera);await new Promise(r=>requestAnimationFrame(r));return canvas.toDataURL('image/png')};
render(0,0);document.body.classList.add('ready');ready=true;
}catch(error){console.error('3D experience unavailable',error);backend='fallback';particleMode='unavailable';document.body.classList.add('fallback-mode');document.querySelectorAll('.serve-controls button').forEach(b=>b.disabled=true);ready=true;render=()=>{}}
})();
