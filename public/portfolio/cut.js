;(async()=>{
 const canvas=document.querySelector('#jewel canvas'),ctx=canvas.getContext('2d')
 if(!ctx)return
 const {instance}=await WebAssembly.instantiate(await (await fetch('cut.wasm')).arrayBuffer())
 const {cut_vertex,cut_light}=instance.exports
 const vertices=[],faces=[]
 function ring(n,r,h,phase){
   return Array.from({length:n},(_,i)=>{
     const angle=(i+phase)*2*Math.PI/n
     return vertices.push([r*Math.cos(angle),h,r*Math.sin(angle)])-1
   })
 }
 function face(...idx){
   const [p,q,r]=idx.map(i=>vertices[i])
   const [x,y,z]=q.map((v,i)=>v-p[i]),[u,v,w]=r.map((v,i)=>v-p[i])
   const norm=[y*w-z*v,z*u-x*w,x*v-y*u],length=Math.hypot(...norm)
   faces.push({idx,norm:norm.map(n=>n/length)})
 }
 function shape(n){
   vertices.length=faces.length=0
   const cap=ring(n,.54,.52,0),mid=ring(n,.82,.39,.5),edge=ring(2*n,1,.19,0),belt=ring(2*n,.99,.125,0),base=ring(n,.54,-.35,.5),tip=vertices.push([0,-.91,0])-1
   face(...cap)
   for(let i=0;i<n;i++){
     const j=(i+1)%n,k=2*i
     face(cap[i],cap[j],mid[i])
     face(cap[i],mid[i],edge[k])
     face(cap[j],edge[2*j],mid[i])
     face(mid[i],edge[k],edge[k+1])
     face(mid[i],edge[k+1],edge[2*j])
     face(belt[k],belt[k+1],base[i])
     face(belt[k+1],belt[2*j],base[i])
     face(base[i],belt[2*j],base[j])
     face(base[i],base[j],tip)
   }
   edge.forEach((p,i)=>{const j=(i+1)%edge.length;face(p,edge[j],belt[j],belt[i])})
 }
 shape(8)
 let yaw=.24,pitch=.37,drag=null,last=0,raf=0,visible=false
 const still=()=>document.documentElement.classList.contains('quiet')
 function render(){
   const rot=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch)]
   const pts=vertices.map(p=>[0,1,2].map(axis=>cut_vertex(...p,...rot,axis)))
   for(const f of faces)f.depth=f.idx.reduce((z,i)=>z+pts[i][2],0)/f.idx.length
   faces.sort((a,b)=>a.depth-b.depth)
   ctx.clearRect(0,0,650,650)
   ctx.lineJoin='round'
   for(const f of faces){
     const light=cut_light(...f.norm,...rot)
     ctx.beginPath()
     for(const i of f.idx){const [x,y]=pts[i];ctx.lineTo(325+x*267,316-y*267)}
     ctx.closePath()
     const lum=Math.min(99,7+light*81)
     const col=(l)=>'hsl('+(232-light*23)+' 88% '+l+'%)'
     const gradient=ctx.createLinearGradient(120,120,490,490)
     gradient.addColorStop(0,col(lum+15));gradient.addColorStop(1,col(lum-7))
     ctx.fillStyle=gradient;ctx.strokeStyle=gradient;ctx.lineWidth=1.9;ctx.stroke();ctx.fill()
     ctx.strokeStyle='rgba(206,241,255,.48)';ctx.lineWidth=.9;ctx.stroke()
   }
 }
 function tick(now){
   raf=0
   if(!visible||drag||still()||document.hidden){last=0;return}
   yaw+=last?Math.min(now-last,48)*.00034:0;last=now;render();resume()
 }
 function resume(){if(!raf)raf=requestAnimationFrame(tick)}
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
   if(!drag)return
   yaw=drag[2]+(e.clientX-drag[0])*.014
   pitch=drag[3]+(e.clientY-drag[1])*.01;render()
 }
 canvas.onlostpointercapture=()=>{drag=null;resume()}
 canvas.onkeydown=e=>{
   if(!e.key.startsWith('Arrow'))return
   e.preventDefault()
   yaw+=e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0
   pitch+=e.key==='ArrowDown'?.18:e.key==='ArrowUp'?-.18:0;render()
 }
 document.querySelectorAll('#tools details').forEach((el,i)=>el.addEventListener('toggle',()=>{
   if(el.open){shape([8,6,10,5,12,9,7][i]);render()}
 }))
 new MutationObserver(resume).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 document.addEventListener('visibilitychange',resume)
 render()
 canvas.previousElementSibling.hidden=true;canvas.hidden=false
 document.querySelector('#tip').textContent='Drag to rotate · Rendered live in Blood + WebAssembly'
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(canvas)
})().catch(()=>{/* Keep the jewellery still when WebAssembly is unavailable. */})
