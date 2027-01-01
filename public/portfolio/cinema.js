// The scroll camera and the exploded ring. Nothing runs unless the page moves.
(()=>{
const $=s=>document.querySelector(s),root=document.documentElement
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width:820px)')
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const intro=$('#intro'),set=$('.set'),name=$('#intro h1'),subject=$('#subject'),closer=$('.closer'),labels=[$('#intro .meta'),$('#intro .down')]
const props=[...set.querySelectorAll('.near')].map(el=>({el,depth:+el.dataset.depth}))
const ring=$('#ring'),bench=$('.bench'),parts=$('.parts'),story=$('#ring .story'),contact=$('#contact')
const layers={};for(const k of ['band','pave','head','stone','front'])layers[k]=parts.querySelector('.'+k)
// lift of each layer, callout height and where its line starts, in % of the render
const lift={band:0,pave:-17,head:-35,stone:-57,front:-35}
const notes=[...document.querySelectorAll('.callouts li')].map((el,i)=>({el,y:[17-57,19-35,36-17,58][i],x:[66,66,79,83][i],at:[.34,.43,.52,.61][i]}))
// shared with the particle portrait in mind.js
const camera=window.camera={x:0,y:0,size:0,fly:0,glow:1,lens:0}
let box={},raf=0,hero=true,made=true,pointer=[0,0],drift=[0,0]

function measure(){
 const still=reduce.matches
 box={w:set.clientWidth,h:set.clientHeight,left:subject.offsetLeft,top:subject.offsetTop,size:subject.offsetWidth,travel:intro.offsetHeight-set.offsetHeight}
 // On a phone the story leaves the pinned scene and follows it.
 if(narrow.matches){if(story.parentNode===bench)ring.append(story)}else if(story.parentNode!==bench)bench.append(story)
 const end=narrow.matches?90:92
 for(const n of notes){n.el.style.left=n.x+'%';n.el.style.top=n.y+'%';n.el.style.setProperty('--line','calc(var(--u)*'+(end-n.x)+')')}
 if(still)explode(1)
 draw()
}
function film(){
 const p=reduce.matches||box.travel<2?0:clamp(-intro.getBoundingClientRect().top/box.travel)
 const k=smooth(0,.86,p),phone=narrow.matches
 const zoom=1+(phone?.34:.98)*k
 // pan from the centre to the side that leaves room for the second line
 const eyeX=box.left+box.size*.515,eyeY=box.top+box.size*.415
 const panX=phone?0:box.w*.2*k,panY=((phone?.37:.47)*box.h-eyeY)*k
 const mx=drift[0],my=drift[1]
 subject.style.transform=`translate3d(${panX-mx*10}px,${panY-my*6}px,0) scale(${zoom})`
 camera.x=eyeX+panX-mx*10;camera.y=eyeY+panY-my*6;camera.size=box.size*zoom
 camera.fly=k;camera.glow=1+.5*smooth(.3,.9,p)
 name.style.transform=`translate3d(${mx*14+panX*.35}px,${my*8-k*box.h*.05}px,0) scale(${1+.3*k})`
 name.style.opacity=1-smooth(.12,.46,p)
 for(const {el,depth} of props){
  // the closer a prop is to the lens, the faster it leaves the frame
  const cx=el.offsetLeft+el.offsetWidth/2-box.w/2,cy=el.offsetTop+el.offsetHeight/2-box.h*.42,s=1+k*depth*1.7
  el.style.transform=`translate3d(${cx*(s-1)*.9-mx*34*depth}px,${cy*(s-1)*.9-my*22*depth}px,0) scale(${s})`
  el.style.opacity=1-smooth(.22,.62,p)
 }
 for(const el of labels){const o=1-smooth(.04,.22,p);el.style.opacity=o;el.style.visibility=o?'':'hidden'}
 const c=smooth(.38,.64,p)
 closer.style.opacity=c;closer.style.visibility=c?'visible':'hidden'
 closer.style.translate='0 '+(1-c)*34+'px'
 window.repaint?.()
}
function explode(k){
 parts.style.transform=`translate3d(0,calc(var(--u)*${-27*(1-smooth(0,.8,k))}),0)`
 for(const key in layers){
  const e=clamp(k*1.25-({stone:0,head:.06,front:.06,pave:.14,band:.2}[key]))
  layers[key].style.transform=`translate3d(0,calc(var(--u)*${lift[key]*smooth(0,1,e)}),0)`
 }
 for(const n of notes)n.el.style.setProperty('--draw',smooth(n.at,n.at+.24,k)),n.el.style.visibility=k>n.at?'':'hidden'
}
function draw(){
 raf=0
 if(document.hidden)return
 const top=intro.getBoundingClientRect().bottom
 root.classList.toggle('onstage',top>90||contact.getBoundingClientRect().top<60)
 if(hero)film()
 if(made&&!reduce.matches){
  const reel=bench.parentNode.getBoundingClientRect(),travel=reel.height-bench.offsetHeight
  explode(clamp((-reel.top+innerHeight*.12)/Math.max(1,travel*.8+innerHeight*.12)))
 }
 const dx=pointer[0]-drift[0],dy=pointer[1]-drift[1]
 if(hero&&Math.abs(dx)+Math.abs(dy)>.004){drift[0]+=dx*.09;drift[1]+=dy*.09;ask()}
}
function ask(){if(!raf)raf=requestAnimationFrame(draw)}
new IntersectionObserver(([e])=>{hero=e.isIntersecting;ask()}).observe(intro)
new IntersectionObserver(([e])=>{made=e.isIntersecting;ask()},{rootMargin:'30%'}).observe(ring)
set.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!reduce.matches){pointer=[e.clientX/box.w-.5,e.clientY/box.h-.5];ask()}},{passive:true})
set.addEventListener('pointerleave',()=>{pointer=[0,0];ask()})
addEventListener('scroll',ask,{passive:true})
document.addEventListener('visibilitychange',ask)
for(const q of [reduce,narrow])q.addEventListener('change',measure)
new ResizeObserver(measure).observe(set)
measure()
})()
