const $=q=>document.querySelector(q),projects=[
['3D automation','Jewellery in motion','I automated a batch of jewellery videos that would have taken an estimated six to seven months by hand. The full batch finished in one month.','Separate the setting','Rust · Python · Tauri · Cinema 4D · OctaneRender · Amazon S3',
'Each combination of ring head and shank needed its own animation. An operator had to replace the models in Cinema 4D, export a scene and wait six to seven hours for a render before starting another job.',
'I built a Rust app that runs Python inside Cinema 4D. It swaps one GLB model or combines several parts while keeping the animation intact. Each variation becomes an Alembic file.',
'A second app built with Tauri queues the files for OctaneRender and uploads finished videos to S3. The same workflow can take another jewellery design without rebuilding the animation.'],
['Time tracking','Clockbook','I built a shared view of hours and assignments so teams could see changes as they happened.','Move the hands','Next.js · TypeScript · GraphQL · XState · MongoDB',
'A task can change hands while someone is logging hours. The timesheet, project and team workload all need to agree.',
'I modelled the states of timesheets and projects in XState, then designed the GraphQL schema and resolvers. The assignment logic considers priority and the work each person already has.',
'Server-sent events and push notifications carry updates to teammates. Managers can review the same data in charts or export it for reporting.'],
['Analytics','Metricwise AI','I built interactive dashboards and the services behind sign-in, subscriptions and deployment.','Reshape the chart','Next.js · Redux Toolkit · Express · MongoDB · AWS · NGINX',
'The product needed to show analytics across different screen sizes and keep subscription changes in sync with customer accounts.',
'I built responsive charts, managed requests with RTK Query and implemented sessions with refresh token rotation. Stripe webhooks update subscriptions and SendGrid handles transactional email.',
'I deployed the backend on AWS with load balancing and automatic scaling, configured NGINX for TLS and routing, and added monitoring and logs to trace performance issues.'],
['Digital signatures','DovalidSign','I built the path from uploading a document to inviting the right people to review and sign it.','Fan out the pages','React · Node.js · Express · MongoDB · OAuth · JWT',
'Opening a document, adding a note and inviting a signer are separate actions. Different people need different permissions at each step.',
'I built upload, preview and annotation tools for multiple formats, then connected invitations to roles and document permissions.',
'I integrated OAuth sign-in, two-factor verification with one-time codes and SMS, and server-side checks for request limits and input validation.']]
const stones=['Emerald','Sapphire','Ruby'],colors=['#4bf5b9','#5b99ff','#ff607e']
const job=window.job={stone:0,amount:24,split:3,bad:new Set,open:false,signed:false}
const mark=$('#mark'),ink=mark.getContext('2d'),ticket=$('#ticket'),art=ticket.getContext('2d')
const swatches=[...document.querySelectorAll('.stones button')]
const timeLabel=h=>['8 PM','9 PM','10 PM','11 PM','12 AM','1 AM','2 AM','3 AM','4 AM'][h]
const signal=()=>window.dispatchEvent(new Event('jobchange'))
function drawPass(){
 const c=art,tone=colors[job.stone]
 c.fillStyle='#edf2ff';c.fillRect(0,0,900,1120)
 function label(s,x,y,size,weight=500,font='Inter, sans-serif'){
 c.font=weight+' '+size+'px '+font;c.fillText(s,x,y)
 }
 c.fillStyle='#09133a';label('DIXIT PARMAR',72,91,28,750);label('SURAT    /    IN',610,91,24,550,'monospace')
 label('Night Shift',60,228,135,740)
 c.save();c.beginPath();c.rect(0,272,900,305);c.clip()
 const gradient=c.createLinearGradient(0,0,900,350);gradient.addColorStop(0,'#07143c');gradient.addColorStop(.57,'#153eb2');gradient.addColorStop(1,'#091126')
 c.fillStyle=gradient;c.fillRect(0,272,900,305)
 c.lineWidth=1.3
 for(let j=0;j<85;j++){
 c.strokeStyle=j%6===0?tone:'#90b7ff99'
 c.beginPath()
 for(let x=0;x<=910;x+=5)c.lineTo(x,310+j*3+67*Math.sin(x*.009+j*.02)+27*Math.cos(x*.015-j*.014))
 c.stroke()
 }
 c.translate(450,421);c.rotate(-.17)
 for(let i=0;i<12;i++){
 const v=(r,a)=>[r*Math.cos(a*Math.PI/6),r*Math.sin(a*Math.PI/6)]
 for(let [j,arr] of [[1.0, [v(132,i),v(132,i+1),v(72,i+.5)]],[.54,[v(72,i+.5),v(132,i+1),v(72,i+1.5)]],[.86,[v(72,i+.5),v(72,i+1.5),[0,0]]]]){
 c.globalAlpha=j*(.69+.28*Math.cos(i*5+j*8));c.fillStyle=tone;c.strokeStyle='#fff'
 c.beginPath();for(let xy of arr)c.lineTo(...xy);c.closePath();c.fill();c.stroke()
 }}
 c.restore()
 c.fillStyle='#09133a'
 label(stones[job.stone]+' edition',72,659,48,650)
 label((job.amount-job.bad.size)+' / '+job.amount+' READY',594,657,26,650,'monospace')
 label('8 PM   —   '+timeLabel(job.split)+' HANDOFF   —   4 AM',74,718,27,500,'monospace')
 c.save();c.setLineDash([11,10]);c.strokeStyle='#6d7ca8';c.beginPath();c.moveTo(0,766);c.lineTo(900,766);c.stroke();c.restore()
 if(!job.signed){c.fillStyle='#7182ae';label('Draw here',76,887,49,500)}
 c.fillStyle='#09133a';c.fillRect(74,980,752,2)
 label('STUDIO PASS    /    SOUVENIR',74,1055,22,600,'monospace')
 for(let i=0;i<76;i++)c.fillRect(566+i*3.4,1014,1+Math.cos(i*17)*.95,55)
}
function update(){
 const ready=job.amount-job.bad.size
 document.documentElement.style.setProperty('--stone',colors[job.stone])
 $('#quantity').textContent=job.amount+' clips'
 $('#lots').setAttribute('aria-valuetext',job.amount+' clips')
 $('#switchTime').textContent=timeLabel(job.split)
 $('.dialring').style.setProperty('--hand',job.split*45+'deg');$('#transfer').setAttribute('aria-valuetext',timeLabel(job.split))
 $('.ticker').style.setProperty('--cut',100*(job.split-1)/6+'%')
 $('#first').textContent='Mira   /   '+job.split+' h'
 $('#second').textContent='Dev   /   '+(8-job.split)+' h'
 $('.batchname').textContent=stones[job.stone]+'   /   Sample render queue'
 $('#accepted').textContent=ready;$('#total').textContent=' / '+job.amount+' ready'
 $('#summary').textContent=job.bad.size?job.bad.size+' flagged':'All clips ready'
 $('#redo').textContent=job.bad.size?'Retry flagged ↻':'Reset review ↻'
 $('#guidance').textContent=job.bad.size?'Tap an amber clip to retry it':'Your studio pass is ready below ↓'
 drawPass();signal()
}
function resetBatch(){
 job.amount=Number($('#lots').value)*8;job.bad.clear()
 let html=''
 for(let i=0;i<job.amount;i++){
  let bad=i%8===2+job.stone
  if(bad)job.bad.add(i)
  html+='<button class="frame" data-id="'+i+'" aria-label="Clip '+(i+1)+(bad?' retry':' ready')+'" '+(bad?'':'disabled')+'><img loading="lazy" alt="" src="objects/ring'+String((i*5)%36).padStart(2,'0')+'.webp">'+(bad?'<i>↻</i>':'')+'</button>'
 }
 $('#film').innerHTML=html;$('#film').style.setProperty('--cols',job.amount>32?8:job.amount===24?6:job.amount===8?4:8)
 update()
}
function resolve(b){
 b.disabled=true;b.querySelector('i')?.remove();b.setAttribute('aria-label','Clip '+(+b.dataset.id+1)+' ready')
 job.bad.delete(Number(b.dataset.id))
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)b.animate([{transform:'rotateX(85deg)',filter:'brightness(3)'},{transform:'none',filter:'none'}],{duration:460})
}
$('#film').onclick=e=>{let b=e.target.closest('button');if(b&&!b.disabled){resolve(b);update()}}
$('#redo').onclick=()=>{if(!job.bad.size)return resetBatch();document.querySelectorAll('.frame:enabled').forEach(resolve);update()}
swatches.forEach((b,i)=>b.onclick=()=>{if(job.stone===i)return;job.stone=i;swatches.forEach(el=>el.setAttribute('aria-pressed',el===b));resetBatch()})
$('#lots').oninput=resetBatch
$('#transfer').oninput=e=>{job.split=+e.target.value;update()}
let active=null
mark.addEventListener('keydown',e=>{
 if(!['Enter',' '].includes(e.key))return
 e.preventDefault();ink.beginPath()
 for(let i=0;i<=160;i++){let a=i*Math.PI/80;ink.lineTo(376+164*Math.sin(a*2),92+70*Math.sin(3*a))}
 ink.strokeStyle='#1539aa';ink.lineWidth=6;ink.stroke();job.signed=true;update()
})
function stroke(e){
 const r=mark.getBoundingClientRect(),x=(e.clientX-r.left)*752/r.width,y=(e.clientY-r.top)*184/r.height
 ink.lineWidth=7;ink.lineCap='round';ink.lineJoin='round';ink.strokeStyle='#1539aa'
 if(active===null){ink.beginPath();ink.moveTo(x-.1,y)}
 ink.lineTo(x,y);ink.stroke()
}
mark.onpointerdown=e=>{if(active!==null)return;mark.setPointerCapture(e.pointerId);stroke(e);active=e.pointerId;job.signed=true;update()}
mark.onpointermove=e=>{if(active===e.pointerId)stroke(e)}
mark.onlostpointercapture=()=>active=null
$('#clear').onclick=()=>{ink.clearRect(0,0,752,184);job.signed=false;update()}
$('#save').onclick=()=>{
 const a=document.createElement('a');const c=document.createElement('canvas')
 c.width=900;c.height=1120;let g=c.getContext('2d')
 g.drawImage(ticket,0,0);g.drawImage(mark,74,789)
 a.download='Night-Shift-'+stones[job.stone]+'.png';a.href=c.toDataURL();a.click()
}
const notes=$('#notes')
document.querySelectorAll('.inspect').forEach((b,i)=>b.onclick=()=>{
 const [tag,name,desc,,stack,...text]=projects[i]
 $('article').innerHTML='<small>'+tag+'</small><h2>'+name+'</h2><p>'+desc+'</p><div class="stack">'+stack+'</div>'+text.map((v,j)=>'<h3>'+['The problem','What I built','In production'][j]+'</h3><p>'+v+'</p>').join('')+'<a href="#contact" class="pill">Talk to me</a>'
 notes.showModal();notes.scrollTop=0
})
notes.onclick=e=>{if(e.target.closest('a')||e.target===notes&&e.clientX<notes.getBoundingClientRect().left)notes.close()}
const links=[...document.querySelectorAll('.tracknav a')]
const observer=new IntersectionObserver(events=>{for(let e of events)if(e.isIntersecting)links.forEach(a=>a.hash==='#'+e.target.id?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))},{rootMargin:'-30% 0px -40% 0px'})
links.forEach(a=>observer.observe($(a.hash)))
resetBatch();document.fonts.ready.then(drawPass)
const preview=$('#film')
preview.addEventListener('pointermove',e=>{
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const r=preview.getBoundingClientRect()
 const frame=Math.floor(Math.max(0,Math.min(.999,(e.clientX-r.left)/r.width))*36)
 if(preview.last===frame)return
 preview.last=frame
 for(const b of preview.children){
   const i=(frame+(+b.dataset.id)*5)%36
   b.firstChild.src='objects/ring'+String(i).padStart(2,'0')+'.webp'
 }
})
