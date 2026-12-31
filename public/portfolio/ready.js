(()=>{
 const cover=document.querySelector('#cover')
 if(!cover)return
 const pre=cover.querySelector('pre'),logo=pre.textContent
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
 const wait=t=>new Promise(done=>setTimeout(done,t))
 const start=performance.now()
 let frame=0
 function draw(){
   const progress=Math.min(1,(performance.now()-start)/205)
   pre.textContent=logo.replace(/#/g,(_,i)=>i%26<progress*25?'#':'.:+*/'[Math.floor(Math.random()*5)])
   if(progress<1)frame=requestAnimationFrame(draw)
 }
 if(!reduce)draw()
 const images=[...(document.querySelector("#dust")?[Object.assign(new Image(),{src:"portrait.webp"})]:[]),...document.querySelectorAll('#sky img,#ring .art')]
 Promise.race([Promise.allSettled([wait(reduce?0:220),document.fonts.ready,...images.map(im=>im.decode())]),wait(1500)]).then(async()=>{
   clearTimeout(window.guard)
   cancelAnimationFrame(frame)
   if(!cover.isConnected)return
   pre.textContent=logo
   cover.querySelector('small').textContent='DIXIT PARMAR'
   if(!reduce&&cover.animate)await cover.firstElementChild.animate([{opacity:1},{opacity:1,offset:.4},{opacity:0,transform:'translateY(-10px)'}],{duration:100,fill:'forwards'}).finished.catch(()=>{})
   window.unveil()
 })
})()
