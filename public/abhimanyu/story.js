const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog');
const pages=[
['cover',68,'Kurukshetra  •  Day thirteen','Abhimanyu','Inside the Chakravyuha','Begin story'],
['p0',50,'I   /   Dawn','The moving wall','By the time the dust lifted, the road to Drona had vanished. In its place stood the Chakravyuha. Rank after rank of men turned like the spokes of a wheel. Arjuna was fighting miles away. His son was here.'],
['p1',41,'II   /   The promise','“I can get us in.”','Abhimanyu drew a circle in the dust on the rail of his chariot. “But if I’m cut off, I don’t know the way out.” Bhima laid a hand on his shoulder. “Then listen for my wheels. I’ll be right behind you.”'],
['p2',50,'III   /   The breach','One chariot wide','Two shields parted. Abhimanyu saw daylight between them and called to his driver, “Now, Sumitra!” The horses sprang forward. Behind him, a hundred wheels struck the hard earth.'],
[null,50,'IV   /   Inside the formation','Listen.','One by one the other wheels fell silent. Abhimanyu held his breath. Even at a gallop he could hear the little brass ring on his own bow knock against the wood.','Look back'],
[null,50,'V   /   The closing ranks','Where was Bhima?','Beyond the outer ranks, Jayadratha held the Pandavas back. The gap closed shield by shield. Somewhere on the other side of that wall, Bhima was still trying to keep his word.','Turn the formation'],
['wheel',50,'VI   /   The last stand','The wheel','They cut his bow. They broke his sword and shattered his shield. Abhimanyu reached into the dust for a wheel from a ruined chariot. For a moment, the whole army looked up.'],
['p3',43,'VII   /   Dusk','The way home','The wheel splintered. Abhimanyu fought on with a mace until he fell. That evening Arjuna rode back to camp. All the way down the row of tents, he kept looking for the boy who always ran out to meet him.','Read again']
];
let page=0,angle=0,turn=0,entered=0,ctx,timer,wind;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
$('#rays').innerHTML=Array.from({length:16},(_,i)=>'<path transform="rotate('+i*22.5+')" d="M0 4V15M-2 18L0 23L2 18"/>').join('');
pages.forEach(([pic,x,,title],i)=>{
 if(pic){let img=new Image();img.src=pic+'.webp';img.id=pic;img.alt='';img.style.setProperty('--focus',x+'%');$('#art').append(img)}
 for(let el of [$('nav'),$('section')]){
 let b=document.createElement('button');b.ariaLabel=title;
 if(el.tagName==='SECTION')b.innerHTML='<small style="display:block">0'+i+'</small>'+title;
 b.onclick=()=>{dialog.close();show(i)};el.append(b)}
});
function show(n){
 if(n<0||n>=pages.length)return;
 const old=page;page=n;entered=performance.now();turn=n===5?Math.PI:0;if(n===4||old!==4&&n===5)angle=0;
 document.body.className=n?'':'cover';
 let [pic,,tag,title,copy,action]=pages[n];
 for(let img of $('#art').children)img.classList.toggle('show',pic===img.id);
 main.innerHTML='<article><small>'+tag+'</small>'+(n?'<h2>'+title+'</h2><p>'+copy+'</p>':'<h1>'+title+'</h1><em>'+copy+'</em>')+(action?'<button id="action">'+action+'<span aria-hidden="true">'+(n===7||n===5?'↻':'→')+'</span></button>':'')+'</article>';
 if(action)$('#action').onclick=()=>{if(page===5)turn+=Math.PI/2;else show((page+1)%8)};
 for(let parent of [$('nav'),$('section')])Array.from(parent.children).forEach((b,i)=>b.setAttribute('aria-current',i===n));
 $('#next').style.visibility=n===7?'hidden':'visible';
 if(ctx?.state==='running')thud(.38);
}
$('#home').onclick=()=>show(0);$('#next').onclick=()=>show(page+1);$('#back').onclick=()=>show(page-1);
$('#menu').onclick=()=>dialog.showModal();$('#close').onclick=()=>dialog.close();
let last=-1000,down;
addEventListener('wheel',e=>{if(dialog.open||e.ctrlKey)return;let t=performance.now();if(t-last>650&&Math.abs(e.deltaY)>8){show(page+Math.sign(e.deltaY));last=t}},{passive:true});
addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.ctrlKey)return;
 if(e.key===' '&&e.target.tagName==='BUTTON')return;
 if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key))show(page+1);
 if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))show(page-1);
});
addEventListener('pointerdown',e=>{if(!dialog.open&&!e.target.closest('button'))down=[e.clientX,e.clientY,turn]});
addEventListener('pointermove',e=>{if(down&&[4,5].includes(page))turn=down[2]+(e.clientX-down[0])*5/innerWidth});
addEventListener('pointercancel',()=>down=null);
addEventListener('pointerup',e=>{if(!down)return;let dy=down[1]-e.clientY;if(Math.abs(dy)>40&&Math.abs(e.clientX-down[0])<Math.abs(dy))show(page+Math.sign(dy));down=null});
function thud(level){
 let t=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator();
 o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(36,t+.15);
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(level,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.42);
 o.connect(g).connect(ctx.destination);o.start();o.stop(t+.45);
}
let enabled=false;
$('#sound').onclick=()=>{
 if(!ctx){
 ctx=new AudioContext();let s=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 s.buffer=b;s.loop=true;wind=ctx.createBiquadFilter();wind.frequency.value=310;
 let g=ctx.createGain();g.gain.value=.34;s.connect(wind).connect(g).connect(ctx.destination);s.start();
 timer=setInterval(()=>{if(!enabled||document.hidden)return;
 wind.frequency.setTargetAtTime((page===4?80:page===3?680:220)+Math.random()*100,ctx.currentTime,.3);
 if(page===3||page===4&&performance.now()-entered<1200)thud((.22+Math.random()*.17)*(page===4?Math.max(0,1-(performance.now()-entered)/1200):1));
 },165)}
 enabled=!enabled;if(enabled){ctx.resume();thud(.3)}else ctx.suspend();
 $('#sound').setAttribute('aria-pressed',enabled);$('#sound b').textContent=enabled?'Sound on':'Sound off';
};
document.onvisibilitychange=()=>{if(enabled)document.hidden?ctx.suspend():ctx.resume()};
show(0)
