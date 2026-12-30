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
const scenes=[
['ring','The ring','Jewellery animation','One ring. <br>Every variation.','I built two apps to swap ring parts and render product videos. The team finished the batch in one month. The manual estimate was six to seven months.','Drag to turn the ring'],
['watch','The watch','Clockbook','Whose time <br>is it?','When a task changes hands, its hours still have to add up. I built a shared timesheet that keeps assignments and hours in sync across the team.','Drag to set the hands'],
['count','The abacus','Metricwise AI','After the <br>payment.','I connected Stripe to Metricwise so a payment updates the customer’s subscription and triggers an email. I also built the dashboards people use to explore their data.','Slide the beads'],
['stamp','The seal','DovalidSign','A signature <br>has a story.','Who can open a document, leave a note or sign it? I built the invitations and permission checks behind each step.','Press the seal']]

const dlg=$('dialog')
let still=matchMedia('(prefers-reduced-motion: reduce)').matches
const url=(id,i=0)=>'objects/'+id+String(i).padStart(2,'0')+'.webp'
function play(){
 $('#motion').textContent=still?'Play motion':'Pause motion'
 $('#motion').setAttribute('aria-pressed',String(!still))
}
play()
$('#motion').onclick=()=>{still=!still;play()}
const headlines=['Jewellery <em>in motion.</em>','Clock<em>book.</em>','Metricwise <em>AI.</em>','Dovalid<em>Sign.</em>']
const descriptions=[
'I built two desktop apps to swap 3D ring parts, queue renders and deliver the finished videos. The team completed the batch in one month. The manual estimate was six to seven months.',
'When a task changes hands, its hours still have to add up. I built shared timesheets that keep assignments and hours in sync across a team.',
'I built the analytics dashboards customers use and connected Stripe payments to subscription updates and confirmation emails.',
'I built the flow from uploading a document to inviting someone to sign it, including who can read, annotate and sign each file.'
]
scenes.forEach(([id,name,cat,title,copy,hint],current)=>{
 const row=document.createElement('section')
 row.id=id
 const [kind,project,,,stack,...storyText]=projects[current]
 const steps=[['GLB parts','Cinema 4D','Octane','S3'],['Task','Timesheet','Live report'],['Payment','Webhook','Subscription'],['Upload','Invite','Sign']]
 const features=['I automated video production for a jewellery catalogue. The batch took one month against a manual estimate of six to seven months.','I built a live timesheet so teams can reassign a task without losing track of hours.','I built the analytics dashboards and connected Stripe payments to subscription updates.','I built the document workflow that controls who can review, annotate and sign each file.']
 row.innerHTML='<div class="details"><div class="kind">0'+(current+1)+' / '+kind+'</div><h2>'+headlines[current]+'</h2><p>'+features[current]+'</p><div class="flow">'+steps[current].join(' <span>→</span> ')+'</div><div class="stack">'+stack+'</div></div>'
 const notes=document.createElement('details')
 notes.innerHTML='<summary>How I built it</summary><div class="notes">'+storyText.map((item,i)=>'<div><h3>'+['The problem','My approach','In production'][i]+'</h3><p>'+item+'</p></div>').join('')+'</div>'
 const fig=$('template').content.cloneNode(true)
 if(current!==1)fig.querySelector('svg').remove()
 row.append(fig,notes);$('#list').append(row)
 const obj=row.querySelector('.object'),model=row.querySelector('.model'),art=row.querySelector('.art')
 art.src=url(id);obj.setAttribute('aria-label',hint)
 row.querySelector('.hint').textContent=hint

 let frame=0,known=-1,offset=0,start=null,paused=false,clock=0,prev=0,goal=0,stamped=false,visible=false,loaded=false
 let cache={}
 const observer=new IntersectionObserver(entries=>{
  visible=entries[0].isIntersecting
  if(!visible)return
  if(!loaded){
   loaded=true
   cache[id]=Array.from({length:({ring:36,count:8}[id]||1)},(_,i)=>{let m=new Image();m.src=url(id,i);return m})
  }
  prev=performance.now();if(current!==3)requestAnimationFrame(rotate)
 },{threshold:0})
 observer.observe(row)
function rotate(time){
 if(!visible)return
 requestAnimationFrame(rotate)
 let dt=Math.min(.06,(time-prev)/1000);prev=time
 if(dlg.open||document.hidden)return
 if(!still&&!start&&!paused)clock+=dt
 if(current===1){
 let t=clock+offset;for(let [id,a] of [['hour',-58+t/120],['minute',57+t/10],['second',184+t*6]])$('#'+id).setAttribute('transform','rotate('+a+')')
 return
 }
 if(current===3)return
 if(!start)frame+=(goal-frame)*(still?1:1-Math.exp(-dt*12))
 let n=current===0?36:8,idx=((Math.round(frame)+n)%n+n)%n
 let im=cache[scenes[current][0]][idx]
 if(idx!==known&&im.complete&&im.naturalWidth){art.src=im.src;known=idx}
}
function act(){
 if(current===0){goal+=9}
 if(current===1)offset+=900
 if(current===2)goal=goal>3?0:7
 if(current===3){
 stamped=!stamped
 let tl=gsap.timeline({defaults:{overwrite:true}});let d=still?0:1
 tl.to(model,{rotation:-24,yPercent:11,xPercent:-13,duration:.22*d,ease:'power2.in'}).set(row.querySelector('.imprint'),{opacity:stamped?1:0}).to(model,{rotation:stamped?7:0,xPercent:stamped?13:0,yPercent:stamped?-9:0,duration:.58*d,ease:'back.out(1.3)'})
 row.querySelector('.hint').textContent=stamped?'Press again to reset':'Press the seal'
 }
}
obj.onpointerdown=e=>{obj.setPointerCapture(e.pointerId);start=[e.clientX,frame,offset];paused=true}
obj.onpointermove=e=>{if(!start)return
 let dx=(e.clientX-start[0])/obj.clientWidth
 if(current===0)goal=frame=start[1]+dx*40
 if(current===1)offset=start[2]+dx*7200
 if(current===2)goal=frame=Math.max(0,Math.min(7,start[1]+dx*13))}
obj.onpointerup=e=>{if(start&&(Math.abs(e.clientX-start[0])<5||current===3))act();start=null;paused=false}
obj.onpointercancel=()=>{start=null;paused=false}
obj.onclick=e=>{if(!e.detail)act()}
obj.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();let d=e.key==='ArrowRight'?1:-1
 if(!current)goal+=d;else if(current===1)offset+=d*300;else if(current===2)goal=Math.max(0,Math.min(7,goal+d));else act()}

})
function reveal(html){
 $('article').innerHTML=html
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 if(!still)gsap.fromTo(dlg,{opacity:0,x:35},{opacity:1,x:0,duration:.45,ease:'power3.out',overwrite:true})
}
$('#about').onclick=()=>{
 reveal('<h2 id="subtitle">I’m Dixit Parmar.</h2><p>I’m a senior full-stack engineer based in Surat, India. My work runs from the React interface someone opens every morning to the Rust app that runs a render queue overnight.</p><p>The projects here have one thing in common. At some point, a person had to stop what they were doing and move work from one place to another. That’s usually where I start.</p><h3>LA NET TEAM Software Solution</h3><p>Senior Full-Stack Software Engineer<br>January 2023 – present</p><h3>ProExeLancers</h3><p>Software Developer Intern · 2022</p><h3>Government Engineering College, Gandhinagar</h3><p>Bachelor of Engineering · 2019–2023</p><button id="talk">Get in touch</button>')
 $('#talk').onclick=contact
}
function contact(){
 reveal('<h2 id="subtitle">What are you building?</h2><p>Tell me about your product, the part that’s taking too long, or the idea you want to test.</p><div><a href="https://x.com/dixitp18">Say hello on X ↗</a><a href="https://github.com/dixit18">GitHub ↗</a></div>')
}
$('#contact').onclick=contact;dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close()}

$('#connect').onclick=contact
const tabs=[...document.querySelectorAll('.index a')]
let ticking=false
function highlight(){
 ticking=false
 const active=tabs.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.46).pop()||tabs[0]
 tabs.forEach(a=>a===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(highlight)}},{passive:true})
highlight()
if(tabs.some(a=>a.hash===location.hash))$(location.hash).scrollIntoView({behavior:'instant'})
