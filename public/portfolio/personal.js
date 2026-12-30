(()=>{
 const rows=[...document.querySelectorAll('.entry')]
 const models=[...document.querySelectorAll('.workmodel')]
 let current=0
 function select(i,expanded=true){
  current=i
  rows.forEach((row,j)=>{
   row.querySelector('button').setAttribute('aria-expanded',i===j&&expanded)
   row.querySelector('.story').hidden=i!==j||!expanded
   models[j].hidden=i!==j
  })
  document.dispatchEvent(new Event('workchange'))
 }
 rows.forEach((row,i)=>{
  const btn=row.querySelector('button')
  btn.onclick=()=>{
   select(i,btn.getAttribute('aria-expanded')!=='true')
   const after=btn.getBoundingClientRect().top
   if(after<85||row.getBoundingClientRect().bottom>innerHeight-12)window.scrollBy({top:after-100,behavior:'instant'})
   if(rows.some(r=>'#'+r.id===location.hash))history.replaceState(null,'','#work')
  }
 })
 function deepLink(){
  let i=rows.findIndex(r=>'#'+r.id===location.hash)
  if(i>=0){select(i);document.querySelector('#work').scrollIntoView({behavior:'instant'})}
  else if(location.hash==='#work'&&rows[current].querySelector('.story').hidden)select(current)
 }
 window.addEventListener('hashchange',deepLink)
 window.addEventListener('load',deepLink)
 deepLink()
})()
;(()=>{
 const link=document.getElementById('email'),status=document.getElementById('copied')
 let timer
 document.getElementById('copyEmail').onclick=async()=>{
  clearTimeout(timer)
  try{
   await navigator.clipboard.writeText(link.textContent)
   status.textContent='Email copied'
  }catch{
   const range=document.createRange(),selection=window.getSelection()
   range.selectNodeContents(link)
   selection.removeAllRanges()
   selection.addRange(range)
   status.textContent='Address selected. Use Copy to save it.'
  }
  timer=setTimeout(()=>status.textContent='',3000)
 }
})()
