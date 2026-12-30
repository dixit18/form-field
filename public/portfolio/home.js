const $=s=>document.querySelector(s),dialog=$('dialog'),sky=document.documentElement
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let paused=reduce.matches
function motion(){
 sky.classList.toggle('quiet',paused)
 $('#motion').setAttribute('aria-label',paused?'Play motion':'Pause motion')
 $('#motion path').setAttribute('d',paused?'M6 4L20 12 6 20Z':'M7 5h3v14H7zM14 5h3v14h-3z')
 }
$('#motion').onclick=()=>{paused=!paused;motion()}
reduce.addEventListener('change',()=>{paused=reduce.matches;motion()})
motion()
function show(key){
 $('article').innerHTML=key==='about'?
 '<h2>Hi, I’m <em>Dixit Parmar.</em></h2><p>I’m a senior full-stack engineer in Surat, India. I’ve worked at LA NET TEAM Software Solution since 2023.</p><p>At work I move between React, Node.js and desktop tools built with Rust and Python. I like to start with a question for the person using the software. Which step do you wish you could skip?</p><p>Outside work, I’m interested in 3D storytelling and a question I’m still figuring out as a developer. How do you find the first person who needs something you’ve built?</p><a href="#tools" onclick="this.closest(&quot;dialog&quot;).close()">My toolkit</a><a href="work.html">Selected work</a><button id="say">Say hello</button>':
 '<h2>What’s on <em>your mind?</em></h2><p>I’m interested in part-time engineering work and collaborations. A rough idea is enough to start a conversation.</p><p>If you’re building something unusual in a browser, I’d love to see it.</p><div><a href="https://x.com/dixitp18">Say hello on X ↗</a><a href="https://github.com/dixit18">GitHub ↗</a></div>'
 $('article h2').id='title';dialog.setAttribute('aria-labelledby','title')
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 if(!paused)gsap.fromTo(dialog,{opacity:0,y:30},{opacity:1,y:0,duration:.4,ease:'power3.out'})
 if($('#say'))$('#say').onclick=()=>show('hello')
}
document.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>show(el.dataset.open))
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
