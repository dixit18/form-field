(()=>{
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
for(const figure of document.querySelectorAll('figure')){
 const obj=figure.querySelector('.object')
 figure.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||reduce.matches||e.buttons)return
 let b=figure.getBoundingClientRect()
 obj.style.transform='perspective(850px) rotateY('+((e.clientX-b.left)/b.width-.5)*23+'deg) rotateX('+(0.5-(e.clientY-b.top)/b.height)*19+'deg)'
 })
 figure.addEventListener('pointerleave',()=>obj.style.transform='')
}
})()
