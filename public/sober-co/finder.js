import {products,moments,tastes,defaults,normalize,recommend} from './finder-data.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],q=new URLSearchParams(location.search);
const fromLink=Object.fromEntries(q);let state=normalize({moment:fromLink.moment,taste:fromLink.taste,zero:fromLink.zero==='1',serve:fromLink.serve});
let result,displayed='',serveDisplayed='',shareTimer=0;
const photo=name=>'./assets/brand/'+name+'.webp';
function setImage(el,key,alt){
 const src=photo(key);if(el.dataset.key===key){el.alt=alt;return;}el.dataset.key=key;el.alt=alt;el.src=src;
}
function update(){
 result=recommend(state);const {product:p,reason,matched,recipe,moment}=result;
 $$('#moment-options button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.moment===state.moment)));
 $$('#taste-options button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.taste===state.taste)));
 $$('[data-serve]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.serve===state.serve)));
 $('#zero-only').checked=state.zero;$('#match').style.setProperty('--match',p.color);
 if(displayed!==p.id){setImage($('#match-image'),p.image,'Official Sober & Co '+p.name+' product imagery');displayed=p.id}
 $('#match-label').textContent=moment.caption;
 $('#match-status').textContent=matched?'Your pick':'A zero-sugar alternative';
 $('#match-sugar').textContent=p.sugar==='zero'?'Zero sugar':'Low sugar';
 $('#match-name').textContent=p.name;$('#mobile-match-name').textContent=p.name;$('#match-why').textContent=p.why;$('#match-buy').href=p.url;
 $('#match-reason').textContent=reason;
 if(serveDisplayed!==p.id){setImage($('#serve-image'),p.serveImage,'Sober & Co '+p.name+' lifestyle product imagery');serveDisplayed=p.id}
 $('#recipe-name').textContent=recipe.name;$('#recipe-time').textContent=(state.serve==='mocktail'?'3':'2')+' MIN · 1 GLASS';
 const list=$('#recipe-steps');list.replaceChildren(...recipe.steps.map(s=>{let li=document.createElement('li');li.textContent=s;return li}));
 $('#share-feedback').textContent='';
}
$$('[data-moment]').forEach(b=>b.addEventListener('click',()=>{state.moment=b.dataset.moment;if(state.moment==='mix')state.serve='mocktail';update()}));
$$('[data-taste]').forEach(b=>b.addEventListener('click',()=>{state.taste=b.dataset.taste;update()}));
$$('[data-serve]').forEach(b=>b.addEventListener('click',()=>{state.serve=b.dataset.serve;update()}));
$('#zero-only').addEventListener('change',e=>{state.zero=e.currentTarget.checked;update()});
$('#mobile-match').addEventListener('click',()=>$('#match').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'}));
$('#reset-finder').addEventListener('click',()=>{state={...defaults};update()});
$('#match-3d').addEventListener('click',()=>{let p=result.product;window.__SOBER?.choose(p.index);window.__SOBER?.scrollToPhase(2);});
$('#share-mix').addEventListener('click',async()=>{
 const {product,recipe}=result,u=new URL(location.href);u.search='';u.searchParams.set('moment',state.moment);u.searchParams.set('taste',state.taste);u.searchParams.set('zero',state.zero?'1':'0');u.searchParams.set('serve',state.serve);u.hash='finder';
 const message=recipe.name+' — '+recipe.steps.join(' ')+'\n'+u.href;
 try{if(navigator.share){await navigator.share({title:recipe.name,text:recipe.steps.join(' '),url:u.href});$('#share-feedback').textContent='Mix shared.';}
 else if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(message);$('#share-feedback').textContent='Recipe and link copied.';}
 else{const t=document.createElement('textarea');t.value=message;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error();$('#share-feedback').textContent='Recipe and link copied.';}}
 catch(e){if(e.name!=='AbortError'){$('#share-feedback').replaceChildren(document.createTextNode('Copy this link: '));let a=document.createElement('a');a.href=u.href;a.textContent='Your mix';$('#share-feedback').append(a)}}
});
$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{let filter=b.dataset.filter;$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$$('.product[data-sugar]').forEach(p=>p.hidden=filter!=='all'&&p.dataset.sugar!==filter)}));
function nav(){const bounds=$('.experience').getBoundingClientRect();$('.nav').classList.toggle('scrolled',bounds.bottom<innerHeight*.66)}
window.addEventListener('scroll',nav,{passive:true});window.addEventListener('resize',nav);nav();update();
