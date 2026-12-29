// Original illustrative geometry, not manufacturer's CAD. Coordinates in metres.
export async function createScene(canvas,stage) {
 const res=await fetch('./vendor/three-engine.js.gz');
 if(!res.ok)throw Error('3D library unavailable');
 let data=await res.arrayBuffer();if(new Uint8Array(data)[0]===31)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const u=URL.createObjectURL(new Blob([data],{type:'text/javascript'}));let T;try{T=await import(u)}finally{URL.revokeObjectURL(u)}
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#e3e0d6');
 const camera=new T.OrthographicCamera(-3,3,3,-3,.01,50);
 const env=new T.Scene();env.background=new T.Color(0x98978b);
 function panel(w,h,x,y,z,color,int){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(int),toneMapped:false,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)}
 panel(5,5,-4,3,5,0xffefd6,4);panel(2,5,5,3,2,0xe4eeff,3);panel(5,2,0,6,-1,0xffffff,5);panel(3,5,0,3,-5,0xfff3d5,2);
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.06).texture;scene.environmentIntensity=.8;pm.dispose();
 scene.add(new T.HemisphereLight(0xfff5e4,0x8c8b7e,2.0));
 const sun=new T.DirectionalLight(0xfff2dd,3.2);sun.position.set(-3,5,4);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:15});sun.shadow.normalBias=.025;sun.shadow.bias=-.00025;sun.shadow.radius=4;scene.add(sun,sun.target);
 const rim=new T.DirectionalLight(0xd8edff,.7);rim.position.set(4,2,-3);scene.add(rim);
 let seed=29;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function tex(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
 const wallMap=tex(512,512,(c,w,h)=>{c.fillStyle='#e9e5d9';c.fillRect(0,0,w,h);for(let i=0;i<24000;i++){c.fillStyle=rand()>.5?'#ffffff12':'#786e4b08';c.fillRect(rand()*w,rand()*h,1+rand()*2,1+rand()*2)}});
 const floorMap=tex(512,512,(c,w,h)=>{c.fillStyle='#c5ab83';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=64){let col=161+rand()*28;c.fillStyle='rgb('+[col,col*.82,col*.60].map(Math.round).join(',')+')';c.fillRect(0,y,w,63);c.fillStyle='#7e654b65';c.fillRect(0,y,w,1.5);let x=(y*2.63)%w;c.fillRect(x,y,1.5,63);for(let j=0;j<35;j++){c.strokeStyle=rand()>.5?'#f3e1b51a':'#5f452921';c.lineWidth=.6+rand();let yy=y+rand()*63;c.beginPath();c.moveTo(0,yy);c.bezierCurveTo(w*.3,yy+rand()*4,w*.7,yy-rand()*5,w,yy);c.stroke()}}});floorMap.wrapS=floorMap.wrapT=T.RepeatWrapping;floorMap.repeat.set(2,2);
 const mats={
 wall:new T.MeshStandardMaterial({map:wallMap,roughness:.92}),floor:new T.MeshStandardMaterial({map:floorMap,roughness:.73}),
 edge:new T.MeshStandardMaterial({color:0xbcb6a7,roughness:.9}),
 aluminium:new T.MeshStandardMaterial({color:0xbfc3bf,metalness:.76,roughness:.29}),
 rod:new T.MeshStandardMaterial({color:0xc3c9c4,metalness:.83,roughness:.26}),
 hardware:new T.MeshStandardMaterial({color:0x9ba29b,metalness:.82,roughness:.28}),
 zone:new T.MeshStandardMaterial({color:0xb96f52,transparent:true,opacity:.22,roughness:.95,depthWrite:false}),
 zoneLine:new T.LineBasicMaterial({color:0xaa694e,transparent:true,opacity:.9}),
 dim:new T.LineBasicMaterial({color:0x4d6851}),rug:new T.MeshStandardMaterial({color:0xa6a997,roughness:.95})
 };
 const room=new T.Group();scene.add(room);let last=null,azimuth=.47,elevation=.48,zoom=1,drag=null,renderId=0,viewBox=null;
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 const box=(w,h,d,mat,parent,x,y,z)=>{let o=new T.Mesh(new T.BoxGeometry(Math.max(.0001,w),Math.max(.0001,h),Math.max(.0001,d)),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
 const cylinder=(top,bottom,hh,mat,parent,x,y,z)=>{let o=new T.Mesh(new T.CylinderGeometry(top,bottom,hh,18),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
 function lines(points,mat,parent){let g=new T.BufferGeometry().setFromPoints(points.map(a=>vec(...a)));let o=new T.LineSegments(g,mat);parent.add(o);return o}
 const decorative=[0x78826e,0x9a5843,0xd2c4a6,0x475d59,0x6b736b,0xe4d6bc].map(c=>new T.MeshStandardMaterial({color:c,roughness:.85}));const papers=new T.MeshStandardMaterial({color:0xe6ddca,roughness:.98});
 function books(g,x,y,z,i){let count=3+i%3;for(let j=0;j<count;j++){let h=.16+(j%3)*.022,w=.026+(j%2)*.009,d=.13+(j%2)*.018,px=x+j*.037;box(w,h,d,decorative[(i+j)%decorative.length],g,px,y+h/2,z);box(w*.83,h*.92,d*.96,papers,g,px,y+h/2,z+.008);box(w,h,d*.17,decorative[(i+j)%decorative.length],g,px,y+h/2,z-d*.42)}}
 const ceramic=new T.MeshStandardMaterial({color:0xa18f73,roughness:.48}),ivory=new T.MeshStandardMaterial({color:0xe3dfd0,roughness:.35});
 function vase(g,x,y,z,wide=false){let profile=(wide?[[0,0],[.071,0],[.085,.024],[.086,.095],[.052,.139],[.041,.15],[.035,.15],[.031,.13],[.055,.093],[.05,.02],[0,.013]]:[[0,0],[.043,0],[.057,.019],[.062,.08],[.044,.135],[.028,.174],[.034,.184],[.025,.184],[.02,.172],[.039,.134],[.048,.08],[.039,.013],[0,.01]]).map(p=>new T.Vector2(...p));let o=new T.Mesh(new T.LatheGeometry(profile,28),wide?ceramic:ivory);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o)}
 function clear(){for(const o of room.children.slice()){o.traverse(m=>{if(m.geometry)m.geometry.dispose()});room.remove(o)}}
 function build(result){
  last=result;clear();const {s,p}=result,W=s.width/1000,H=s.height/1000,D=s.depth/1000,SW=p.width/1000,SH=p.height/1000,SD=p.depth/1000,back=-D/2;
  let wall=box(W,H,.055,mats.wall,room,0,H/2,back-.028);wall.castShadow=false;
  const slab=box(W,.065,D,mats.edge,room,0,-.041,0);slab.castShadow=false;let floor=box(W,.008,D,mats.floor,room,0,-.005,0);floor.castShadow=false;
  box(W,.065,.014,mats.edge,room,0,.032,back+.006);
  // Width / depth planning boundary and reserved strip.
  if(s.obstacle&&s.zoneWidth>0){const zx=(s.zoneStart+s.zoneWidth/2)/1000-W/2,zw=s.zoneWidth/1000;
   let z=box(zw,.004,D,mats.zone,room,zx,.002,0);z.castShadow=false;
   let zz=box(zw,Math.min(H,2.15),.002,mats.zone,room,zx,Math.min(H,2.15)/2,back+.008);zz.castShadow=false;
   const a=zx-zw/2,b=zx+zw/2;lines([[a,.008,back],[a,.008,-back],[b,.008,back],[b,.008,-back],[a,.008,-back],[b,.008,-back]],mats.zoneLine,room);
  }
  const cx=result.left/1000+SW/2-W/2,cz=back+.02+SD/2;
  const shelf=new T.Group();shelf.position.set(cx,0,cz);room.add(shelf);
  // A generic open aluminium shelving silhouette derived only from listed size.
  // Column count/positions are illustrative, not a bill of materials.
  const shelves=[.068,.535,.89];
  for(const y of shelves){box(SW,.012,SD,mats.aluminium,shelf,0,y,0);box(SW,.018,.012,mats.rod,shelf,0,y-.002,SD/2-.005)}
  const m=Math.max(3,Math.round(SW/.24)+1);
  for(let i=0;i<m;i++){const x=-SW/2+.024+(SW-.048)*i/(m-1);for(let row of [-1,1]){
   const xp=x+(row===1&&i>0&&i<m-1?.020:0),z=row*(SD/2-.028);
   for(let k=0;k<shelves.length-1;k++){let y1=shelves[k]+.008,y2=shelves[k+1]-.008;let h=y2-y1;cylinder(.008,.012,h,mats.rod,shelf,xp,(y1+y2)/2,z);cylinder(.018,.01,.029,mats.hardware,shelf,xp,y1+.013,z);cylinder(.01,.018,.022,mats.hardware,shelf,xp,y2-.011,z)}
   cylinder(.013,.019,.054,mats.hardware,shelf,xp,.027,z);cylinder(.019,.019,.005,mats.rod,shelf,xp,.003,z);
  }}
  if(s.styled){const slots=Math.max(3,Math.floor(SW/.32));for(let j=0;j<slots;j++){
   let x=-SW/2+.085+j*(SW-.20)/(slots-1);if(j%3!==1)books(shelf,x,.074,0.035,j);else vase(shelf,x+.06,.074,0.01,true);
   if(j%3===0)vase(shelf,x+.04,.541,-.02,j%2===0);else if(j%3===2)books(shelf,x-.01,.541,0.02,j+2);
  }
  vase(shelf,-SW/2+.16,.898,.01,true);vase(shelf,SW/2-.15,.898,-.025,false);
  }
  // Slight silhouette indication of actual footprint, red if not fitting.
  const outlineMat=result.geometricFit?mats.dim:mats.zoneLine;const x1=cx-SW/2,x2=cx+SW/2,z1=cz-SD/2,z2=cz+SD/2;
  lines([[x1,.015,z1],[x2,.015,z1],[x2,.015,z1],[x2,.015,z2],[x2,.015,z2],[x1,.015,z2],[x1,.015,z2],[x1,.015,z1]],outlineMat,room);
  const minX=Math.min(-W/2,x1),maxX=Math.max(W/2,x2),maxZ=Math.max(D/2,z2),maxY=Math.max(H,.9);
  viewBox={minX,maxX,minZ:back-.09,maxZ,maxY,center:vec((minX+maxX)/2,maxY*.42,(back+maxZ)/2)};
  render();
 }
 function render(){if(!last||!viewBox)return;const w=stage.clientWidth,h=stage.clientHeight;if(w<5||h<5)return;renderer.setSize(w,h,false);const {minX,maxX,minZ,maxZ,maxY,center}=viewBox;
  let dist=Math.max(maxX-minX,maxY,maxZ-minZ)*2.8+3;
  camera.position.copy(center).add(vec(Math.sin(azimuth)*Math.cos(elevation)*dist,Math.sin(elevation)*dist,Math.cos(azimuth)*Math.cos(elevation)*dist));camera.lookAt(center);camera.updateMatrixWorld();
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
  for(let x of [minX,maxX])for(let y of [0,maxY])for(let z of [minZ,maxZ]){let p=vec(x,y,z).applyMatrix4(camera.matrixWorldInverse);a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.y);d=Math.max(d,p.y)}
  const aspect=w/h,half=Math.max((d-c)/2,(b-a)/2/aspect)*1.13,midX=(a+b)/2,midY=(c+d)/2;
  camera.left=midX-half*aspect;camera.right=midX+half*aspect;camera.top=midY+half;camera.bottom=midY-half;camera.zoom=zoom;camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 function request(){if(renderId)return;renderId=requestAnimationFrame(()=>{renderId=0;render()})}
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,azimuth,elevation};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;azimuth=Math.max(-.63,Math.min(.96,drag.azimuth-(e.clientX-drag.x)*.007));elevation=Math.max(.16,Math.min(.92,drag.elevation+(e.clientY-drag.y)*.005));request()});
 ['pointerup','pointercancel','lostpointercapture'].forEach(k=>canvas.addEventListener(k,()=>drag=null));
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.65,Math.min(2.4,zoom*Math.exp(-e.deltaY*.001)));request()},{passive:false});
 const obs=new ResizeObserver(request);obs.observe(stage);
 return {build,render,zoomBy:n=>{zoom=Math.max(.65,Math.min(2.4,zoom*n));request()},reset:()=>{azimuth=.47;elevation=.48;zoom=1;request()}};
}
