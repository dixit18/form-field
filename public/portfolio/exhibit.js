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
const shows=[
 ['ring','Jewellery','A catalogue rendered in one month. The manual estimate was six to seven.','#03382f','#197b65','#9aebce','Separate setting','Assemble ring'],
 ['watch','Clockbook','I kept hours and assignments in sync, even when a task changed hands.','#362014','#aa6030','#ffcf90','Advance one hour','Reset time'],
 ['count','Metricwise','I connected live dashboards, subscriptions and the services behind them.','#0a2444','#1864ac','#91ccff','Reshape data','Restore data'],
 ['stamp','DovalidSign','I built the path from uploading a document to collecting a signature.','#261341','#7045a8','#d7aeff','Sign document','Reset document']
]
const dialog=$('dialog'),article=$('article'),lens=$('#lens'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const jump=i=>'#'+shows[i][0]
let current=-1,ticking=false,states=[0,0,0,0],stone=0
window.showcase={states,stone,progress:0,current:0}
shows.forEach(([id,title],i)=>{
 $('#marks').insertAdjacentHTML('beforeend','<section id="'+id+'" aria-label="'+title+'"></section>')
 $('#display').insertAdjacentHTML('beforeend','<h2 style="--fs:'+([21,19.6,18.9,18][i])+'vw">'+title+'</h2>')
 $('.rail').insertAdjacentHTML('beforeend','<a aria-label="'+title+'" href="#'+id+'">0'+(i+1)+'</a>')
})
function setAction(){
 $('#act').textContent=shows[current][6+states[current]]
 $('#stage').setAttribute('aria-label',shows[current][1]+'. Drag or use arrows to rotate. Tap to '+$('#act').textContent.toLowerCase())
}
$('#act').onclick=()=>{states[current]=1-states[current];setAction();window.dispatchEvent(new Event('modelchange'))}
$('#stage').onclick=e=>{if(!e.detail)$('#act').click()}
function update(){
 ticking=false
 let step=$('#marks section').offsetHeight
 const p=Math.max(0,Math.min(3,scrollY/step)),i=Math.round(p),d=p-i
 window.showcase.progress=p;window.showcase.current=i
 if(current!==i){
  current=i
  let [id,title,result,bg,glow,accent]=shows[i]
  ;[bg,glow,accent].forEach((c,n)=>lens.style.setProperty(['--bg','--glow','--accent'][n],c))
  $('.rail').querySelectorAll('a').forEach((a,j)=>j===i?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  $('#kind').textContent='0'+(i+1)+' / 04   —   '+projects[i][0]
  $('#result').textContent=result;setAction()
  if(!reduced.matches)$('footer').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:370})
  $('#swatches').hidden=!!i
  $('.scroll').href=jump((i+1)%4);$('.scroll').textContent=i===3?'Back to top ↑':'Scroll ↓'
  if(!reduced.matches)$('#stage').animate([{opacity:.15,scale:'.86'},{opacity:1,scale:'1'}],{duration:420,easing:'cubic-bezier(.22,.85,.34,1)'})
 }
 const headings=$('#display').children
 for(let j=0;j<4;j++){
  let k=j-p,h=headings[j];h.setAttribute('aria-hidden',i!==j)
  h.style.opacity=+(j===i)
  h.style.transform='translate(-50%,-50%) translateY('+(reduced.matches?0:Math.max(-1,Math.min(1,k))*8)+'vh)'
 }
 $('.line').style.transform='scaleX('+((p+1)*.25)+')'
 window.dispatchEvent(new Event('modelchange'))
}
$('#controls').insertAdjacentHTML('beforeend','<div id="swatches"></div>')
;['Emerald','Sapphire','Ruby'].forEach((name,i)=>{
 const button=document.createElement('button')
 button.title=name;button.setAttribute('aria-label',name);button.setAttribute('aria-pressed',i===0)
 button.style.setProperty('--stone',['#1cdc94','#5480ff','#ed3762'][i])
 button.onclick=()=>{window.showcase.stone=i;for(let b of $('#swatches').children)b.setAttribute('aria-pressed',b===button);window.dispatchEvent(new Event('modelchange'))}
 $('#swatches').append(button)
})
function schedule(){if(!ticking){ticking=true;requestAnimationFrame(update)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule)
function present(html){article.innerHTML=html;dialog.showModal();dialog.scrollTop=0}
$('#menu').onclick=()=>present('<small>Selected work</small>'+shows.map(([id,name],i)=>'<a href="#'+id+'"><small>0'+(i+1)+'</small> '+name+' </a>').join(''))
article.addEventListener('click',e=>{if(e.target.closest('a'))dialog.close()})
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
$('#study').onclick=e=>{
 e.preventDefault()
 let [category,name,desc,,stack,...steps]=projects[current]
 present('<small>'+category+'</small><h2>'+name+'</h2><p>'+desc+'</p><div class="stack">'+stack+'</div>'+steps.map((v,j)=>'<h3><small>0'+(j+1)+'</small> '+['The problem','What I built','In production'][j]+'</h3><p>'+v+'</p>').join('')+'<a href="./#contact">Get in touch <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14L14 2M3 2H14V13" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></a>')
}
const direct=shows.findIndex(([id])=>'#'+id===location.hash)
if(direct>=0)$(jump(direct)).scrollIntoView({behavior:'instant'})
update()
