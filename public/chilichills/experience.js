(() => {
 const journey=document.querySelector('.journey'), stage=document.querySelector('.stage'), canvas=document.querySelector('#cinema'), ctx=canvas.getContext('2d',{alpha:false});
 const panels=[...document.querySelectorAll('.copy')], steps=[...document.querySelectorAll('[data-go]')], labels=['hero','chilli','pour','plate'];
 const load=n=>{const im=new Image();im.src=n+'.webp';im.decoding='async';return im};const imgs=labels.map(load),splash=load('splash'),bowl=load('bowl'),jar=load('dragon'),layer=document.createElement('canvas'),lc=layer.getContext('2d');const all=[...imgs,splash,bowl,jar];
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), ease=x=>{x=clamp(x);return x*x*(3-2*x)}, lerp=(a,b,t)=>a+(b-a)*t;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let target=0, pos=0, active=-1, w=1,h=1, cw=1,ch=1, mobile=false, time=0, pointerX=0,pointerY=0, last=performance.now();
 const capture=new URLSearchParams(location.search).has('capture');
 const shadow=document.querySelector('.shade'), head=document.querySelector('#top'), collection=document.querySelector('#collection');
 function size(){w=stage.clientWidth;h=stage.clientHeight;mobile=w<701;const ratio=Math.min(devicePixelRatio,1.5);cw=Math.round(w*ratio);ch=Math.round(h*ratio);canvas.width=cw;canvas.height=ch;layer.width=cw;layer.height=ch;}
 function targetState(){const range=Math.max(1,journey.offsetHeight-stage.offsetHeight);target=clamp(-journey.getBoundingClientRect().top/range)*3;head.classList.toggle('light',collection.getBoundingClientRect().top<80&&collection.getBoundingClientRect().bottom>80);}
 function activate(i){if(i===active)return;active=i;panels.forEach((p,j)=>{p.classList.toggle('active',i===j);p.inert=i!==j;p.setAttribute('aria-hidden',String(i!==j))});steps.forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-current',i===j?'step':'false')});document.querySelector('#count').textContent='0'+(i+1)+' / 04'}
 function frameRect(im,scene,anim,t){
   const wide=im.naturalWidth/im.naturalHeight;let sx,sy,sw,sh;
   const t1=reduce?0:Math.sin(t*.65+scene*1.7)*.009, move=reduce?0:Math.sin(anim*Math.PI)*.03;
   let zoom=1.025+move+.012*Math.sin(t*.52+scene);
   if(!mobile){
     if(w/h>wide){sw=im.naturalWidth/zoom;sh=sw/(w/h);sx=(im.naturalWidth-sw)*.64;sy=(im.naturalHeight-sh)*.5;}
     else{sh=im.naturalHeight/zoom;sw=sh*(w/h);sx=(im.naturalWidth-sw)*.72;sy=(im.naturalHeight-sh)*.46}
   }else{
     // Dedicated portrait framing: keep the actual product in the upper two-thirds.
     sw=im.naturalWidth*.57/zoom;sh=sw/(w/(h*.68));if(sh>im.naturalHeight){sh=im.naturalHeight;sw=sh*(w/(h*.68));}
     sx=Math.max(0,im.naturalWidth-sw)*(scene===3?.94:scene===2?.92:.93);sy=(im.naturalHeight-sh)*.43;
   }
   sx=clamp(sx+im.naturalWidth*(t1+pointerX*.003),0,im.naturalWidth-sw);sy=clamp(sy+im.naturalHeight*pointerY*.004,0,im.naturalHeight-sh);
   return {sx,sy,sw,sh,dy:mobile?0:0,dw:cw,dh:mobile?ch*.72:ch};
 }
 const ember=Array.from({length:68},(_,i)=>({x:((i*437.51)%100)/100,y:((i*197.7)%100)/100,r:.5+((i*71)%7)*.17,p:i*.79,s:.013+(i%8)*.002}));
 function drawImageScene(id,weight,t,p){
   const im=imgs[id];if(!im.complete||!im.naturalWidth||weight<.001)return;
   const f=frameRect(im,id,p,t);
   ctx.save();ctx.globalAlpha=weight;
   if(mobile){ctx.fillStyle=['#220300','#180100','#260300','#280503'][id];ctx.fillRect(0,0,cw,ch);}
   // Full photographic layer, framed with a slow camera push.
   const draw=(source,context=ctx)=>context.drawImage(source,f.sx,f.sy,f.sw,f.sh,0,f.dy,f.dw,f.dh);
   const heroLayers=id===0&&splash.naturalWidth&&jar.naturalWidth;
   const pourLayers=id===2&&bowl.naturalWidth;
   if(heroLayers){
     draw(splash);
     const cx=mobile?cw*.54:clamp((im.naturalWidth*.708-f.sx)/f.sw*cw,cw*.55,cw*.79);
     const cy=mobile?f.dh*.48:(im.naturalHeight*.49-f.sy)/f.sh*f.dh;
     const jarSize=mobile?Math.min(cw*1.13,f.dh*.87):Math.min(cw*.51,f.dh*.77);
     const shift=reduce?0:Math.sin(t*1.02)*.018*f.dh, mov=reduce?0:ease(p);
     ctx.save();ctx.translate(cx + (mobile?0:mov*cw*.075) + pointerX*cw*.009,cy+shift-mov*f.dh*.10);
     ctx.rotate(-.235+(reduce?0:Math.sin(t*.9)*.055+mov*.21));const jscale=(1+mov*.09);ctx.scale(jscale,jscale);
     ctx.drawImage(jar,-jarSize*.5,-jarSize*.5,jarSize,jarSize);ctx.restore();
   } else if(pourLayers){
     draw(bowl);
     const pour=ease((p+.04)/.53);
     if(pour>.005){lc.clearRect(0,0,cw,ch);lc.globalCompositeOperation='source-over';lc.globalAlpha=1;draw(im,lc);
       if(pour<.999){lc.globalCompositeOperation='destination-in';const yy=f.dh*(pour*1.22-.08);let grad=lc.createLinearGradient(0,Math.max(0,yy-f.dh*.16),0,Math.max(1,yy+f.dh*.06));grad.addColorStop(0,'#fff');grad.addColorStop(1,'#ffffff00');lc.fillStyle=grad;lc.fillRect(0,0,cw,ch);lc.globalCompositeOperation='source-over'}
       ctx.drawImage(layer,0,0);
     }
   }else draw(im);
   if(mobile){const g=ctx.createLinearGradient(0,ch*.52,0,ch*.78);g.addColorStop(0,'#22030000');g.addColorStop(1,['#220300','#180100','#260300','#280503'][id]);ctx.fillStyle=g;ctx.fillRect(0,ch*.52,cw,ch*.3);}
   // Moving, localised refraction of the flowing sauce; blend a real photographic
   // texture in narrow strips with a wave travelling down the stream.
   if(id===2&&!reduce&&p>.44){
     ctx.save();let left=mobile?cw*.35:cw*.65, right=mobile?cw*.86:cw*.94, yEnd=f.dh*.70;
     ctx.beginPath();ctx.rect(left,0,right-left,yEnd);ctx.clip();
     const strips=48;
     for(let j=0;j<strips;j++){let y=j*yEnd/strips, a=y/yEnd, off=(Math.sin(a*17-t*4.1)*3.5+Math.cos(a*6-t*2.6)*3)*(cw/1440)*Math.sin(a*Math.PI);let sy=f.sy+(y/f.dh)*f.sh;
       ctx.globalAlpha=weight*.38;ctx.drawImage(im,f.sx+left/cw*f.sw,sy,(right-left)/cw*f.sw,(yEnd/strips/f.dh)*f.sh,left+off,y,right-left+1,yEnd/strips+1);
     }ctx.restore();
   }
   // Fine ember/seed motion is drawn independently from the photographic scene.
   if(!reduce && id!==3){ctx.globalCompositeOperation='screen';for(const q of ember){const xx=((q.x+t*q.s+q.p)%1), yy=(q.y-t*q.s*.63+3)%1;const x=(mobile? .14+.82*xx:.38+.61*xx)*cw,y=yy*(mobile?ch*.68:ch);
       const rr=q.r*Math.min(cw,ch)/620;const glow=.16+.22*(.5+.5*Math.sin(q.p+t*.9));ctx.globalAlpha=weight*glow;ctx.fillStyle=q.r>1.1?'#ffa33f':'#f55a20';ctx.beginPath();ctx.ellipse(x,y,rr*1.4,rr,q.p+t*.18,0,Math.PI*2);ctx.fill();
     }ctx.globalCompositeOperation='source-over';}
   ctx.restore();
 }
 function render(t,p){
   if(!ctx)return;let i=Math.floor(p),j=Math.min(3,i+1), frac=p-i; active=Math.min(3,active);const a=ease((frac-(i===2?.55:.15))/(i===2?.4:.7));
   const screen=i===2&&frac<.76?2:Math.min(3,Math.round(p));activate(screen);document.querySelector('#bar').style.width=(25+75*p/3)+'%';
   ctx.fillStyle='#220300';ctx.fillRect(0,0,cw,ch);
   // Transition using a staggered soft dissolve and a fast camera move between
   // macro shots. Every rendered frame is driven by scroll progress.
   drawImageScene(i,1,t,frac);
   if(j!==i&&a>.002)drawImageScene(j,a,t,Math.max(0,p-j));
 }
 function raf(now){if(!capture)requestAnimationFrame(raf);let dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;pos=reduce?target:lerp(pos,target,1-Math.exp(-dt*7));if(journey.getBoundingClientRect().bottom>0||capture)render(time,pos);}
 function go(i){const offset=(journey.offsetHeight-stage.offsetHeight)*i/3;window.scrollTo({top:journey.offsetTop+offset,behavior:reduce?'instant':'smooth'})}
 steps.forEach(b=>b.addEventListener('click',()=>go(+b.dataset.go)));
 document.querySelector('a[href="#craft"]').addEventListener('click',e=>{e.preventDefault();go(1)});
 window.addEventListener('scroll',targetState,{passive:true});window.addEventListener('resize',()=>{size();targetState()});
 window.addEventListener('pointermove',e=>{pointerX=(e.clientX/w-.5)*2;pointerY=(e.clientY/h-.5)*2},{passive:true});
 const products=[{name:"Dragon's Breath",desc:'A bold chili sauce for flavour chasers. Bring the heat to your next meal.',word:'FIRE.'},{name:'Pahadi Chukh',desc:'Discover a traditional Himachali chili dip, a bold companion to your favourite dishes.',word:'CHUKH.'}];
 const packs=[...document.querySelectorAll('.pack')], selectors=[...document.querySelectorAll('[data-product]')], packStage=document.querySelector('#pack-stage');
 function select(i){collection.dataset.selected=i;selectors.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));packs.forEach((im,j)=>{im.classList.toggle('main',i===j);im.classList.toggle('side',i!==j);im.classList.toggle('left',i!==j&&j===0)});document.querySelector('#product-name').textContent=products[i].name;document.querySelector('#product-desc').textContent=products[i].desc;document.querySelector('#pack-word').textContent=products[i].word}
 selectors.forEach(b=>b.addEventListener('click',()=>select(+b.dataset.product)));
 packStage.addEventListener('pointermove',e=>{const r=packStage.getBoundingClientRect();packStage.style.setProperty('--turn',((e.clientX-r.left)/r.width-.5)*15+'deg')});
 packStage.addEventListener('pointerleave',()=>packStage.style.setProperty('--turn','0deg'));
 size();targetState();Promise.all(all.map(im=>im.decode().catch(()=>{}))).then(()=>{render(0,target);if(!capture)requestAnimationFrame(raf)});
 window.__CHILI={get phase(){return pos},setFrame(p,t){pos=p;target=p;render(t,p)},select,ready:Promise.all(all.map(im=>im.decode().catch(()=>{})))};
})();
