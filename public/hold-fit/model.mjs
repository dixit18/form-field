// Product facts from Casegoods' public product page and linked specification PDF.
// This is a geometric planning aid, not a manufacturing, stock or structural system.
export const PRODUCTS=[
 {id:'s',width:1174,label:'1174 mm',height:900,depth:384},
 {id:'m',width:1544,label:'1544 mm',height:900,depth:384},
 {id:'l',width:1914,label:'1914 mm',height:900,depth:384},
 {id:'xl',width:2294,label:'2284 / 2294 mm',height:900,depth:384,disputed:true}
];
export const PAGE='https://casegoods.in/collections/furniture/products/hold-shelf';
export const SPEC='https://casegoods.in/cdn/shop/files/221110_HoldShelf_SpecSheet.pdf?v=16568477020962311958';
export const DEFAULT={width:2600,height:2400,depth:1250,side:75,front:600,obstacle:false,zoneStart:2050,zoneWidth:400,align:'center',product:'m',purpose:'Living room',styled:true};
const bounds=(v,min,max,d)=>{let n=Number(v);return Number.isFinite(n)?Math.round(Math.max(min,Math.min(max,n))):d};
export function normalize(a={}){
 const width=bounds(a.width,800,6000,DEFAULT.width),zoneStart=bounds(a.zoneStart,0,width,DEFAULT.zoneStart);
 return {width,height:bounds(a.height,600,4000,DEFAULT.height),depth:bounds(a.depth,150,3000,DEFAULT.depth),side:bounds(a.side,0,300,DEFAULT.side),front:bounds(a.front,0,1200,DEFAULT.front),obstacle:a.obstacle===true,zoneStart,zoneWidth:bounds(a.zoneWidth,0,width-zoneStart,Math.min(DEFAULT.zoneWidth,width-zoneStart)),align:['left','center','right'].includes(a.align)?a.align:'center',product:PRODUCTS.some(p=>p.id===a.product)?a.product:DEFAULT.product,purpose:['Living room','Books & display','Retail / studio','Other'].includes(a.purpose)?a.purpose:DEFAULT.purpose,styled:a.styled!==false};
}
export function segments(a){
 const s=normalize(a),lo=s.side,hi=s.width-s.side;
 if(hi<=lo)return [];
 if(!s.obstacle||s.zoneWidth<=0)return [[lo,hi]];
 let z0=Math.max(lo,s.zoneStart),z1=Math.min(hi,s.zoneStart+s.zoneWidth);
 if(z1<=z0)return [[lo,hi]];
 return [[lo,z0],[z1,hi]].filter(([x,y])=>y>x);
}
export function evaluate(a,productId=a.product){
 const s=normalize(a),p=PRODUCTS.find(x=>x.id===productId)||PRODUCTS[1],spaces=segments(s);
 const ranked=spaces.filter(([x,y])=>y-x>=p.width).map(([x,y])=>{
   let left=s.align==='left'?x:s.align==='right'?y-p.width:Math.max(x,Math.min(y-p.width,(s.width-p.width)/2));
   return {left,space:y-x,start:x,end:y,score:s.align==='left'?left:s.align==='right'?-left:Math.abs(left+p.width/2-s.width/2)};
 }).sort((a,b)=>a.score-b.score||b.space-a.space);
 const region=ranked[0];const longest=spaces.reduce((best,[x,y])=>Math.max(best,y-x),0);
 const frontClear=s.depth-p.depth-20,overhead=s.height-p.height;
 const reasons=[];
 if(!region)reasons.push('No uninterrupted wall span is wide enough.');
 if(overhead<0)reasons.push('Usable wall height is below 900 mm.');
 if(frontClear<s.front)reasons.push('The requested front clearance is not available.');
 const geometricFit=reasons.length===0;
 const fallbackLeft=s.align==='left'?s.side:s.align==='right'?s.width-s.side-p.width:(s.width-p.width)/2;
 const left=region?region.left:fallbackLeft;
 const spare=region?region.space-p.width:longest-p.width;
 return {s,p,left,frontClear,overhead,spare,longest,geometricFit,needsVerification:!!p.disputed,region,reasons,status:!geometricFit?'Does not fit':p.disputed?'Confirm width':spare<75?'Tight fit':'Fits entered space'};
}
export function bestFit(a){for(const p of PRODUCTS.slice(0,-1).reverse())if(evaluate(a,p.id).geometricFit)return p.id;return null}
export function shareURL(a,base){const url=new URL(base);url.search='';url.hash='';const s=normalize(a);for(const k of Object.keys(DEFAULT))url.searchParams.set(k,typeof s[k]==='boolean'?(s[k]?'1':'0'):s[k]);return url.toString()}
export function fromURL(url){const q=new URL(url).searchParams,o={};for(const k of Object.keys(DEFAULT))if(q.has(k))o[k]=typeof DEFAULT[k]==='boolean'?q.get(k)==='1':q.get(k);return normalize({...DEFAULT,...o})}
export function brief(a,base){const r=evaluate(a),s=r.s,p=r.p;
 return ['HOLD SHELF — DESIGN ENQUIRY','Independent planning preview; please verify the actual configuration and quote.',
 'Use: '+s.purpose,'Clear wall: '+s.width+' W × '+s.height+' H mm','Available floor depth: '+s.depth+' mm','Side allowance: '+s.side+' mm each side; requested front clearance: '+s.front+' mm',
 'Reserved wall zone: '+(s.obstacle?s.zoneStart+'–'+(s.zoneStart+s.zoneWidth)+' mm from left':'None entered'),
 'Selected model: '+p.label+' × 900 H × 384 D mm (standard spec sheet)',
 ...(p.disputed?['Width discrepancy: product page 2284 mm; PDF 2294 mm. Preview uses 2294 mm. Please confirm.']:[]),
 'Placement: '+Math.round(r.left)+' mm from left; front clearance '+Math.round(r.frontClear)+' mm (includes a 20 mm planning gap behind shelf)',
 'Geometric check: '+r.status,...r.reasons, 'Please confirm feasibility, finish, anchoring, stock, freight, installation and a final price. This is not a confirmed quotation.',
 'Review this plan: '+shareURL(s,base),'Official product: '+PAGE,'Specification: '+SPEC].join('\n');
}
