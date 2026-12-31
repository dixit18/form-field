(()=>{
const $=s=>document.querySelector(s),canvas=$('#dust'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const clock=()=> $('time').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})
clock();setInterval(clock,30000)
const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'})
const ctx=gl?null:canvas.getContext('2d')
const details=[...document.querySelectorAll('#tools details')]
const orbit=$('.orbit')
const badges=['Rust','React','Node.js','SQL','Tauri','AWS','Git'].map((name,i)=>{
 const b=document.createElement('button');b.textContent=name
 b.onclick=()=>{details.forEach((d,j)=>d.open=i===j);details[i].querySelector('summary').focus({preventScroll:true});if(details[i].getBoundingClientRect().bottom>innerHeight)details[i].scrollIntoView({block:'center'})}
 orbit.append(b);return b
})
let orbitVisible=false
new IntersectionObserver(([e])=>{orbitVisible=e.isIntersecting;wake()}).observe(orbit)
let quality=1,late=0,fast=0,stars=0
let w,h,H,dpr,points,N,program,buffer,first=0,raf=0,previous=0,px=-2000,py=-2000,tx=0,ty=0,contact,sceneCenters=[],mobile
const clamp=v=>Math.max(0,Math.min(1,v)),ease=x=>x*x*(3-2*x)
const photo=new Image()
photo.src='portrait.webp'
function measure(){
 w=canvas.clientWidth;h=canvas.clientHeight;H=$('#intro').offsetHeight;mobile=w<761
 dpr=Math.min(devicePixelRatio,gl?(mobile?1.5:1.35):1)
 canvas.width=w*dpr;canvas.height=h*dpr
 if(gl)gl.viewport(0,0,canvas.width,canvas.height)
 contact=$('#contact').offsetTop
 sceneCenters=[...document.querySelectorAll('.stage,.workmodel,#jewel')].filter(el=>el.offsetWidth).map(el=>{let r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+scrollY+r.height*.46,el.dataset.model,r.width]})
 wake()
}
// Integrate light through two slices of a noisy volume once, then move them
// independently. This leaves the GPU available for the interactive portrait.
const haze=[]
function atmosphere(){
 const n=208,field=new Float32Array(32**3)
 let seed=854
 for(let i=0;i<field.length;i++)field[i]=(seed=Math.imul(seed,16807)>>>0)/4294967296
 function noise(x,y,z){
  const a=x|0,b=y|0,c=z|0,u=x-a,v=y-b,r=z-c
  const row=(j,k)=>{
   const i=((j&31)<<5)+((k&31)<<10)
   return field[i+(a&31)]*(1-u)+field[i+((a+1)&31)]*u
  }
  return (row(b,c)*(1-v)+row(b+1,c)*v)*(1-r)+(row(b,c+1)*(1-v)+row(b+1,c+1)*v)*r
 }
 for(let layer=0;layer<2;layer++){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=n
  sheet.style.cssText='position:fixed;left:-8%;top:-9%;width:116%;height:118lvh;pointer-events:none;mix-blend-mode:screen'
  sheet.setAttribute('aria-hidden','true')
  const g=sheet.getContext('2d'),data=g.createImageData(n,n)
  for(let j=0;j<n*n;j++){
   const x=j%n/n-.5,y=(j/n|0)/n
   let light=0,T=1
   for(let i=0;i<12;i++){
    const z=(i+12*layer)/24-.5,X=x*(1+z*.46),Y=y*(1+z*.46)
    const density=.066*noise(9+X*8,4+Y*6,8+z*7)*noise(15+X*23,14+Y*15,17+z*19)
    const a=(X+.215)/(Y+.24)
    const beam=Math.exp(-((a-.28)**2)*22)+.7*Math.exp(-((a-.66)**2)*106)+.8*Math.exp(-((a+.02)**2)*120)
    const falloff=Math.exp(-((z-.07)**2)*16-4*Y*Y)
    light+=T*density*falloff*(.34+beam*2.6)
    T*=1-density
   }
   data.data.set([39,103,255,Math.min(155,light*530)*Math.min(1,y*8)*Math.max(0,1-y*y)],j*4)
  }
  g.putImageData(data,0,0);canvas.before(sheet);haze.push(sheet)
 }
}
// The drifting points carry momentum after the pointer moves away.
let velocity
function drift(dt,t){
 if(!velocity)velocity=new Float32Array(stars*2)
 const step=Math.min(.04,dt),damp=Math.exp(-step*3.4)
 for(let i=0;i<stars;i++){
  const j=(N-stars+i)*8,k=i*2
  const dx=points[j]*w-px,dy=points[j+1]*h-py
  const force=strength*760/(1100+dx*dx+dy*dy)
  velocity[k]=velocity[k]*damp+step*((dx-dy*.65)*force*11+15*Math.sin(t+i))
  velocity[k+1]=velocity[k+1]*damp+step*((dy+dx*.65)*force*11-10-18*points[j+7])
  points[j]=(1+points[j]+step*velocity[k]/w)%1
  points[j+1]=(1+points[j+1]+step*velocity[k+1]/h)%1
 }
 gl.bufferSubData(gl.ARRAY_BUFFER,(N-stars)*32,points,(N-stars)*8,stars*8)
}

function setup(){
 if(gl){
 program=gl.createProgram()
 for(let [type,source] of [[gl.VERTEX_SHADER,`#version 300 es
 in vec4 face;in vec4 seed;uniform float power;uniform vec3 shift;uniform vec4 dims,phase,mouse,focus;out vec4 col;
 void main(){
 float t=phase.x,blend=phase.y,scatter=phase.z;
 vec2 size=dims.xy;
 float a=seed.x+t*.085+phase.w*.86,r=seed.y;
 float z=sin(a)*r;
 vec2 path=vec2(cos(a)*r,(z*.33+seed.z*.19));
 path.y+=path.x*.21*sin(t*.17+phase.w);
 vec2 spiral=focus.xy+path*focus.z/(1.-z*.28);
 if(shift.x>0.001){
  float u=seed.x/6.283;
  float angle=6.283*u+phase.w*.33+t*.039;
  float radius=(.96+.05*seed.z+.05*sin(5.*angle+seed.y*3.+t));
  vec2 orbit=vec2(cos(angle),sin(angle))*radius;
  float line=fract(seed.y*13.);
  vec2 wave=vec2((u-.5)*4.,.34*sin(11.*u+line*1.4+t*.45)+.115*seed.z+.14*line);
  spiral=mix(spiral,focus.xy+focus.z*mix(orbit,wave,shift.y),shift.x);
 }
 vec2 head=face.xy;
 head+=vec2(mouse.z,mouse.w)*face.z*.066;
 head+=.0018*vec2(sin(t+seed.x),cos(t*1.3+seed.y*12.));
 vec2 p=head*dims.z+vec2(size.x*.5,focus.w);
 float dist=length(p-mouse.xy);
 p+=(p-mouse.xy+vec2(.1))*2.9*power*pow(max(0.,1.-dist/105.),2.);
 p+=(p-vec2(size.x*.5,focus.w))*(scatter*3.5+blend*1.25);
 p+=vec2(sin(seed.x*7.+t),cos(seed.y*21.+t))*scatter*size.y*.4;
 p=mix(p,spiral,smoothstep(.04,1.,blend));
 float lum=face.w;
 float fade=mix(1.-scatter*.7,.14+.38*max(0.,z),blend);
 vec3 cobalt=mix(vec3(.035,.16,.69),vec3(.62,.83,1.),smoothstep(.03,.83,lum));
 cobalt=mix(cobalt,mix(vec3(.14,.51,1.),vec3(.67,.87,1.),seed.y*.72),shift.x*.6);
 fade*=1.-.46*shift.x;
 col=vec4(cobalt,fade*(.28+.72*lum)*(.77+.22*sin(t*1.5+seed.x*21.)));
 float dotSize=mix(clamp(dims.z/430.,1.15,2.65)*(.76+.57*lum),.68+max(0.,z)*1.06,blend);
 if(seed.w>0.){
 p=mod(face.xy*size+vec2(sin(t*.13+seed.x)*17.,seed.z*phase.w*90.+t*2.)+mouse.zw*seed.z*15.,size);
 dotSize=seed.w*1.8+.4;col=vec4(.42,.63,1.,.15+.55*seed.w*seed.w);
 }
 gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=dotSize*dims.w;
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
 let l=data[(y*460+x)*4]/255
 if(l>.79||rand()>(gl?(mobile?.57:.95):.29))continue
 let X=(x-235+rand())/460,Y=(y-218+rand())/460
 let z=Math.sqrt(Math.max(0,1-X*X*22-Y*Y*13))
 all.push(X,Y,z,Math.min(1,l*1.44+.055)*clamp((460-y)/65),rand()*6.28,.28+rand()*1.11,(rand()-.5)*rand()*2,0)
 }
 // Keep a uniform portrait when the frame budget calls for a smaller sample.
 for(let i=all.length-8;i>0;i-=8){
  const j=Math.floor(rand()*(i/8+1))*8
  for(let k=0;k<8;k++){const v=all[i+k];all[i+k]=all[j+k];all[j+k]=v}
 }
 stars=mobile?350:880
 for(let i=0;i<stars;i++)all.push(rand(),rand(),0,0,rand()*6.28,rand()*1.42,rand()-.5,rand())
 points=new Float32Array(all);N=points.length/8;setup();wake();setTimeout(()=>{if(!document.documentElement.classList.contains("live"))atmosphere();wake()},1400)
}
function cpu(t,m,s,X,Y,R,F,S,progress){
 ctx.clearRect(0,0,w,h)
 const palette=['#143191','#2e59cb','#5489eb','#87b5ff','#c3ddff','#e3f4ff']
 ctx.globalCompositeOperation='lighter'
 let mix=ease(m),step=m>.98?32:8
 for(let i=0;i<points.length;i+=step){
 let l=points[i+3],a=points[i+4]+t*.09+progress,r=points[i+5],q=points[i+6],star=points[i+7]
 let x=(points[i]+tx*.06*points[i+2])*S,y=(points[i+1]+ty*.06*points[i+2])*S
 let dx=x+w/2-px,dy=y+F-py,k=2.9*strength*Math.max(0,1-Math.sqrt(dx*dx+dy*dy)/105)**2
 let b=(1+s*4+m)*(1-mix)
 x=w/2*(1-mix)+(x+dx*k+s*q*w)*b+(X+Math.cos(a)*r*R)*mix
 y=F*(1-mix)+(y+dy*k+s*(r-.8)*h)*b+(Y+(Math.sin(a)*r*.35+q*.19)*R)*mix
 let d=Math.max(1.5,S/430)*(.76+.66*l)*(1-.78*m)
 if(star){x=r*w*.7;y=(points[i+4]/6.29*h+h+progress*q*90)%h;d=1+star;l=star}
 ctx.fillStyle=palette[Math.floor(l*5)]
 ctx.globalAlpha=star?.4:(.20+.34*l)*(1-.68*m)*(1-s*.75)
 ctx.fillRect(x,y,d,d)
 }
}
document.addEventListener('workchange',measure)
let strength=0,pressed=0,aimX=0,aimY=0,scroll=0
function frame(now){
 raf=0
 if(!points||document.hidden)return
 if(document.documentElement.classList.contains('boot')){wake();return}
 if(!first){first=now;scroll=scrollY}
 const still=reduce.matches,dt=Math.min(.09,(now-previous)/1000)
 if(!still&&dt<(!gl?.032:.015)){wake();return}
 previous=now
 if(!still&&gl&&now-first>900){
  late=dt>.031?late+1:0;fast=dt<.019?fast+1:0
  if(late>=7){quality=Math.max(.38,quality-.12);late=0}
  if(fast>=90){quality=Math.min(1,quality+.08);fast=0}
 }
 if(still){strength=0;tx=0;ty=0}
 let t=still?0:(now-first)*.001,f=still?1:1-Math.exp(-dt*17)
 strength+=(pressed-strength)*f;scroll+=(scrollY-scroll)*f;scroll=Math.max(scrollY-H*.08,Math.min(scrollY+H*.08,scroll));tx+=(aimX-tx)*f;ty+=(aimY-ty)*f
 let progress=scroll/H,end=clamp((contact-scroll)/H),m=ease(Math.min(clamp(progress*1.18),end)),s=still?0:1-ease(clamp(t/.99))
 const S=Math.min(w*(mobile?1.72:1.07),H*(mobile?1.14:.96))*(1-.24*(1-end))
 let F=H*(mobile?.46:.45)-H*.112*(1-end)
 if(still){s=0;m=m>.5?1:0}
 let X=w/2,Y=H*.48,R=Math.min(w*.42,H*.48)
 let weight=0,wave=0
 for(let [x,y,kind,width] of sceneCenters){
 let distance=y-scroll-H*.5,k=ease(clamp(1-Math.abs(distance)/H))
 X+=(x-X)*k;Y+=(y-scroll-Y)*k;R+=((kind?width*.39:mobile?w*.38:w*.22)-R)*k
 if(kind&&k>weight){weight=k;wave=kind==='watch'||kind==='count'?1:0}
 }
 haze.forEach((el,i)=>{
  const opacity=(1-m)*.88+.12
  el.style.opacity=opacity
  el.style.transform='translate3d('+((tx*.068+.018*Math.sin(t*.29))*(i?1:-1)*100)+'%,'+((ty*.08+.013*Math.cos(t*.36))*(i?1:-1)*100)+'%,0)'
 })
 if(gl){
 if(!still)drift(dt,t)
 gl.uniform3f(gl.getUniformLocation(program,'shift'),weight,wave,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(gl.getUniformLocation(program,"power"),strength)
 gl.uniform4f(gl.getUniformLocation(program,'dims'),w,h,S,dpr/Math.sqrt(quality))
 gl.uniform4f(gl.getUniformLocation(program,'phase'),t,m,s,progress)
 gl.uniform4f(gl.getUniformLocation(program,'mouse'),px,py,tx,ty)
 gl.uniform4f(gl.getUniformLocation(program,'focus'),X,Y,R,F)
 gl.drawArrays(gl.POINTS,0,Math.floor((N-stars)*quality*(1-.78*m)))
 gl.drawArrays(gl.POINTS,N-stars,stars)
 }else cpu(t,m,s,X,Y,R,F,S,progress)
 if(orbitVisible)badges.forEach((el,i)=>{
 const a=i*6.283/7+t*.21
 el.style.transform='translate(-50%,-50%) translate('+Math.cos(a)*orbit.clientWidth*.41+'px,'+Math.sin(a)*orbit.clientHeight*.4+'px) scale('+(1+Math.sin(a)*.1)+')'
 })
 if(!still)wake()
}
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function reset(){pressed=0;aimX=aimY=0}
let timer
function touch(e){
 if(reduce.matches)return
 pressed=1;px=e.clientX;py=e.clientY;aimX=px/w-.5;aimY=py/h-.5
 clearTimeout(timer);timer=setTimeout(reset,e.pointerType==='mouse'?1200:550)
}
for(let name of ['pointerdown','pointermove'])addEventListener(name,touch,{passive:true})
addEventListener('pointercancel',reset)
addEventListener('scroll',wake,{passive:true})
document.addEventListener('visibilitychange',wake);reduce.addEventListener('change',wake)
new ResizeObserver(measure).observe($('main'));new ResizeObserver(measure).observe(canvas)
measure();photo.decode().then(build).catch(()=>{canvas.style.background='center 20% / auto 60% no-repeat url(portrait.webp)';canvas.style.opacity=.24})
})()

