import {PRODUCTS,DEFAULT,normalize,evaluate,bestFit,fromURL,shareURL,brief} from './model.mjs';
import {drawPlan} from './drawing.mjs';
import {createScene} from './scene.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];let state=fromURL(location.href),view='room',scene=null,toastTimer=0,raf=0;
const numberFields=['width','height','depth','zoneStart','zoneWidth'],ranges=['side','front'];
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
function update(patch={}){state=normalize({...state,...patch});sync();schedule()}
function sync(){
 for(let k of [...numberFields,...ranges])if(document.activeElement!==$('#'+k)||ranges.includes(k))$('#'+k).value=state[k];
 $('#zoneStart').max=state.width;$('#zoneWidth').max=state.width-state.zoneStart;$('#side-value').textContent=state.side+' mm';$('#front-value').textContent=state.front+' mm';$('#obstacle').checked=state.obstacle;$('#obstacle-fields').hidden=!state.obstacle;$('#purpose').value=state.purpose;$$('[data-align]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.align===state.align)));$('#styled').setAttribute('aria-pressed',String(state.styled));$('#styled').firstChild.nodeValue=state.styled?'Styled ':'Unstyled ';
 const r=evaluate(state);
 for(let p of PRODUCTS){const e=evaluate(state,p.id),b=$('[data-product="'+p.id+'"]');if(!b)continue;b.setAttribute('aria-pressed',String(p.id===state.product));const badge=b.querySelector('.option-status');badge.textContent=!e.geometricFit?'No fit':p.disputed?'Verify':e.spare<75?'Tight':'Fits';badge.className='option-status '+(!e.geometricFit?'bad':p.disputed?'verify':'')}
 const fit=$('#fit');fit.className='fit'+(!r.geometricFit?' bad':r.needsVerification?' verify':'');$('#fit-icon').textContent=!r.geometricFit?'!':r.needsVerification?'?':'✓';$('#fit-title').textContent=r.status;$('#spare').textContent=Math.round(r.spare)+' mm';$('#front-clear').textContent=Math.round(r.frontClear)+' mm';$('#left-offset').textContent=Math.round(r.left)+' mm';$('#scene-width').textContent=r.p.label;
 const msgs=[...r.reasons];if(r.needsVerification)msgs.push('The product page says 2284 mm; the PDF says 2294 mm. We use 2294 mm for planning.');$('#reasons').replaceChildren(...msgs.map(s=>{let el=document.createElement('li');el.textContent=s;return el}));
 $('#best').disabled=!bestFit(state);
}
function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const r=evaluate(state);if(scene&&view==='room')scene.build(r);else {drawPlan($('#plan'),r,view==='room'?'plan':view)}})}
function setView(v){view=v;$$('[data-view]').forEach(b=>{b.classList.toggle('is-active',b.dataset.view===v);b.setAttribute('aria-pressed',String(b.dataset.view===v))});const is3D=v==='room'&&scene;$('#room').hidden=v!=='room'||!scene;$('#plan').hidden=!!is3D;$('#view-note').innerHTML='<span class="view-dot"></span> '+(is3D?'Drag to orbit · scroll to zoom':v==='room'?'Measured plan · 3D unavailable':v==='plan'?'Top view · to scale':'Front view · to scale');$('.view-tools').hidden=!is3D;schedule()}
for(const p of PRODUCTS){let b=document.createElement('button');b.className='option';b.dataset.product=p.id;b.innerHTML='<div class="option-main"><span class="option-icon" aria-hidden="true"></span><div><strong>'+p.label+'</strong><small>'+ (p.disputed?'Width discrepancy':'Standard 900 H × 384 D')+'</small></div></div><span class="option-status"></span>';b.addEventListener('click',()=>update({product:p.id}));$('#options').append(b)}
for(let k of numberFields){let el=$('#'+k);el.addEventListener('input',()=>{let n=el.valueAsNumber;if(Number.isFinite(n)&&n>=+el.min&&n<=+el.max)update({[k]:n})});el.addEventListener('change',()=>{if(Number.isFinite(el.valueAsNumber))update({[k]:el.valueAsNumber});el.value=state[k]});el.addEventListener('blur',()=>el.value=state[k])}
for(let k of ranges)$('#'+k).addEventListener('input',e=>update({[k]:e.target.valueAsNumber}));
$('#obstacle').addEventListener('change',e=>update({obstacle:e.target.checked}));
$('#purpose').addEventListener('change',e=>update({purpose:e.target.value}));
$$('[data-align]').forEach(b=>b.addEventListener('click',()=>update({align:b.dataset.align})));
$$('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$('#styled').addEventListener('click',()=>update({styled:!state.styled}));
$('#best').addEventListener('click',()=>{const id=bestFit(state);if(id){update({product:id});toast('Largest verified-width geometric fit selected.')}});
$('#example').addEventListener('click',()=>{update({width:2050,height:2400,depth:1150,obstacle:true,zoneStart:1670,zoneWidth:380,side:50,front:600,product:'l'});toast('Example: access zone makes the large shelf too wide.')});
$('#reset').addEventListener('click',()=>{update(DEFAULT);scene?.reset();toast('Plan reset')});
$('#zoom-in').addEventListener('click',()=>scene?.zoomBy(1.15));$('#zoom-out').addEventListener('click',()=>scene?.zoomBy(.87));$('#camera-reset').addEventListener('click',()=>scene?.reset());
async function copy(str){try{await navigator.clipboard.writeText(str);return true}catch{const t=document.createElement('textarea');t.value=str;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}}
$('#share').addEventListener('click',async()=>{let url=shareURL(state,location.href);if(await copy(url))toast('Plan link copied—opens with these exact dimensions.');else {window.prompt('Copy this plan link',url)}});
function download(blob,name){let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$('#download-plan').addEventListener('click',()=>{let c=document.createElement('canvas');drawPlan(c,evaluate(state),view==='front'?'front':'plan',true);c.toBlob(b=>download(b,'hold-space-plan.png'));toast('Measured plan downloaded')});
const dialog=$('#brief-dialog');
$('#brief').addEventListener('click',()=>{const r=evaluate(state),text=brief(state,location.href);$('#brief-text').value=text;
 $('#brief-summary').replaceChildren(...[['Selected model',r.p.label],['Geometric check',r.status],['Front clearance',r.frontClear+' mm']].map(([k,v])=>{let d=document.createElement('div');let a=document.createElement('span'),b=document.createElement('strong');a.textContent=k;b.textContent=v;d.append(a,b);return d}));
 $('#email-brief').href='mailto:mail@casegoods.in?subject='+encodeURIComponent('Hold Shelf design enquiry — '+r.p.label)+'&body='+encodeURIComponent(text);dialog.showModal()});
$('#close-dialog').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
$('#copy-brief').addEventListener('click',async()=>{if(await copy($('#brief-text').value))toast('Design brief copied')});
$('#download-brief').addEventListener('click',()=>download(new Blob([$('#brief-text').value],{type:'text/plain;charset=utf-8'}),'hold-space-design-brief.txt'));
new ResizeObserver(()=>{if(view!=='room'||!scene)schedule()}).observe($('#stage'));
sync();setView('room');
createScene($('#room'),$('#stage')).then(x=>{scene=x;$('#loading').hidden=true;setView(view);window.__HOLD.ready=true}).catch(e=>{console.warn('3D fallback:',e.message);$('#loading').hidden=true;setView('plan');window.__HOLD.ready=true});
window.__HOLD={get state(){return {...state}},get result(){return evaluate(state)},get mode(){return view},get backend(){return scene?'WebGL2':'2D'},ready:false};
