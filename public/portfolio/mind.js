(()=>{
const $=s=>document.querySelector(s),canvas=$('#dust'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const clock=()=> $('time').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})
clock();setInterval(clock,30000)
const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'})
const ctx=gl?null:canvas.getContext('2d')
let w,h,dpr,points,N,program,buffer,raf=0,px=-2000,py=-2000,tx=0,ty=0,mobile,visible=true
let strength=0,pressed=0,aimX=0,aimY=0,previous=0
// cinema.js moves this camera while the page scrolls
const camera=window.camera
const clamp=v=>Math.max(0,Math.min(1,v))
const photo=new Image()
photo.src='dixit.webp'
function measure(){
 w=canvas.clientWidth;h=canvas.clientHeight;mobile=w<761
 dpr=Math.min(devicePixelRatio,gl?1.35:1,Math.sqrt(1500000/(w*h)))
 canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr)
 if(gl)gl.viewport(0,0,canvas.width,canvas.height)
 wake()
}
function setup(){
 if(gl){
 program=gl.createProgram()
 for(let [type,source] of [[gl.VERTEX_SHADER,`#version 300 es
 in vec4 face;in vec4 seed;uniform float power,ratio,fly,glow;uniform vec4 dims,mouse;uniform float eye;out vec4 col;
 void main(){
 vec2 size=dims.xy;
 vec2 p=(face.xy+mouse.zw*face.z*.066)*dims.z+vec2(dims.w,eye);
 // some points sit nearer the lens and pass it as the camera moves in
 float near=step(.87,fract(seed.x*7.13))*fly;
 p+=(p-vec2(dims.w,eye))*near*(.35+seed.y*1.1);
 float falloff=max(0.,1.-distance(p,mouse.xy)/96.);
 p+=(p-mouse.xy+vec2(.1))*2.6*power*falloff*falloff;
 float lum=face.w;
 vec3 cobalt=mix(vec3(.035,.16,.69),vec3(.62,.83,1.),smoothstep(.03,.83,lum));
 col=vec4(cobalt,(.12+.6*lum)*(.5+.3*sin(seed.x*21.))*mix(1.,glow,smoothstep(.1,.3,distance(face.xy,vec2(0.))))*mix(1.,smoothstep(.2,.5,distance(p,vec2(dims.w,eye))/dims.z)*1.7,step(.01,near)));
 gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 gl_PointSize=clamp(dims.z/430.,1.25,2.65)*(.76+.57*lum)*ratio*(1.+near*1.1);
 }`],[gl.FRAGMENT_SHADER,`#version 300 es
 precision mediump float;in vec4 col;out vec4 frag;
 void main(){frag=vec4(col.rgb,col.a*(1.-smoothstep(.22,.5,length(gl_PointCoord-.5))));}`]]){
 let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
 }
 gl.linkProgram(program);gl.useProgram(program)
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
 for(let [i,key] of ['face','seed'].entries()){let loc=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,i*16)}
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE)
 }
}
function build(){
 let c=document.createElement('canvas');c.width=c.height=460
 let g=c.getContext('2d');g.drawImage(photo,0,0,460,460)
 let data=g.getImageData(0,0,460,460).data
 const rand=Math.random,all=[]
 for(let y=48;y<460;y++)for(let x=21;x<435;x++){
 const o=(y*460+x)*4,a=data[o+3]/255
 let l=(data[o]*.35+data[o+1]*.4+data[o+2]*.25)/255
 if(a<.55||rand()>(gl?(mobile?.3:.42):.12))continue
 let X=(x-237+rand())/460,Y=(y-191+rand())/460
 if(!gl&&Math.hypot(X,Y)<.29)continue
 let z=Math.sqrt(Math.max(0,1-X*X*22-Y*Y*13))
 all.push(X,Y,z,Math.min(1,l*1.25+.05)*clamp((460-y)/90),rand()*6.28,.28+rand()*1.11,(rand()-.5)*rand()*2,0)
 }
 points=new Float32Array(all);N=points.length/8;setup();wake()
}
function paint(now){
 raf=0
 if(!points||document.hidden||!visible)return
 const f=1-Math.exp(-Math.min(.08,(now-previous)*.001)*17)
 previous=now
 strength+=(pressed-strength)*f;tx+=(aimX-tx)*f;ty+=(aimY-ty)*f
 const S=camera.size
 if(gl){
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform1f(gl.getUniformLocation(program,'power'),strength)
  gl.uniform1f(gl.getUniformLocation(program,'ratio'),dpr)
  gl.uniform4f(gl.getUniformLocation(program,'dims'),w,h,S,camera.x)
  for(const key of ['fly','glow'])gl.uniform1f(gl.getUniformLocation(program,key),camera[key])
  gl.uniform1f(gl.getUniformLocation(program,'eye'),camera.y)
  gl.uniform4f(gl.getUniformLocation(program,'mouse'),px,py,tx,ty)
  gl.drawArrays(gl.POINTS,0,N)
 }else{
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,w,h)
  ctx.globalCompositeOperation='lighter'
  const palette=['#143191','#2e59cb','#5489eb','#87b5ff','#c3ddff','#e3f4ff']
  for(let i=0;i<points.length;i+=8){
   const l=points[i+3],d=Math.max(1.55,S/430)*(.76+.66*l)
   ctx.fillStyle=palette[Math.floor(l*5)];ctx.globalAlpha=.20+.34*l
   ctx.fillRect(camera.x+points[i]*S,camera.y+points[i+1]*S,d,d)
  }
 }
 if(Math.abs(pressed-strength)+Math.abs(tx-aimX)+Math.abs(ty-aimY)>.002)wake()
}
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(paint)}
window.repaint=()=>{cancelAnimationFrame(raf);paint(performance.now())}
let timer
function reset(){pressed=aimX=aimY=0;wake()}
function touch(e){
 if(!gl||reduce.matches||!visible)return
 px=e.clientX;py=e.clientY-canvas.getBoundingClientRect().top;pressed=1;aimX=px/w-.5;aimY=py/h-.5
 clearTimeout(timer);timer=setTimeout(reset,550);wake()
}
for(const name of ['pointerdown','pointermove'])$('#intro').addEventListener(name,touch,{passive:true})
$('#intro').addEventListener('pointercancel',reset)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)reset()}).observe(canvas)
new ResizeObserver(measure).observe(canvas)
document.addEventListener('visibilitychange',wake)
measure();photo.decode().then(build).catch(()=>{canvas.hidden=true})
// Only start the 3D bundle as the first illustration approaches.
const lazy=new IntersectionObserver(entries=>{
 if(!entries.some(e=>e.isIntersecting))return
 lazy.disconnect()
 const script=document.createElement('script');script.src='viewer.js?v=cine1';document.body.append(script)
},{rootMargin:'0px'})
document.querySelectorAll('.stage,.workmodel').forEach(el=>lazy.observe(el))
})()
