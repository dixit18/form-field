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
