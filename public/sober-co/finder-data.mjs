// Product claims are restricted to the official product pages. Recipes are original serving ideas.
const base='https://soberandco.in/products/';
export const products=[
  {id:'yuzu',index:0,name:'Yuzu Soda',taste:'floral',sugar:'low',color:'#e7ee72',url:base+'yuzu-soda',image:'yuzu',serveImage:'yuzu2',why:'Delicate floral citrus with a bright, refreshing finish.',caption:'A little more sunshine in your glass.',ice:{name:'Yuzu on ice',garnish:'a thin lemon slice',steps:['Fill a tall glass with ice.','Pour in chilled Yuzu Soda.','Finish with a thin lemon slice.']},mocktail:{name:'Yuzu mint spritz',steps:['Clap 5 mint leaves and add them to a glass.','Add ice and 10 ml fresh lime juice.','Top with chilled Yuzu Soda and stir gently.']}},
  {id:'grapefruit',index:1,name:'Grapefruit Soda',taste:'tart',sugar:'low',color:'#f6a69d',url:base+'grapefruit-soda',image:'grapefruit',serveImage:'grapefruit2',why:'A bold, tart grapefruit flavour with a crisp citrus finish.',caption:'Bright, bold and ready to share.',ice:{name:'Grapefruit on ice',steps:['Fill a rocks glass with ice.','Pour chilled Grapefruit Soda over the ice.','Finish with a fresh grapefruit wedge.']},mocktail:{name:'Grapefruit rosemary fizz',steps:['Add a small rosemary sprig to a glass of ice.','Squeeze in a little fresh grapefruit juice.','Top with Grapefruit Soda and stir gently.']}},
  {id:'ginger',index:2,name:'Ginger Ale',taste:'spicy',sugar:'zero',color:'#b9dc76',url:base+'zero-sugar-ginger-ale-natural-ginger-zero-calories',image:'ginger',serveImage:'group',why:'A crisp ginger kick with a refreshing hint of lime.',caption:'A little kick for your moment.',ice:{name:'Ginger & lime on ice',steps:['Fill a glass with plenty of ice.','Pour in chilled Ginger Ale.','Garnish with a thin lime wheel.']},mocktail:{name:'Ginger lime cooler',steps:['Squeeze half a lime into a glass.','Add ice and a few lightly crushed mint leaves.','Top with Ginger Ale and stir gently.']}},
  {id:'tonic',index:3,name:'Tonic Water',taste:'bitter',sugar:'zero',color:'#f6d35f',url:base+'zero-sugar-tonic-water-zero-calories-zero-guilt',image:'tonic',serveImage:'tonic',why:'A crisp, slightly bitter tonic with bright botanical character.',caption:'A classic, with your own twist.',ice:{name:'Tonic with lemon',steps:['Fill a highball glass with ice.','Pour chilled Tonic Water.','Finish with a twist of lemon peel.']},mocktail:{name:'Cucumber tonic cooler',steps:['Add three cucumber ribbons and a squeeze of lemon.','Fill the glass with ice.','Top with Tonic Water and garnish with mint.']}},
  {id:'soda',index:4,name:'Soda Water',taste:'clean',sugar:'zero',color:'#a9dcf5',url:base+'zero-sugar-soda-water-carbonated-water-nothing-else',image:'soda',serveImage:'soda',why:'Simple carbonated water that lets your garnish or other flavours shine.',caption:'Keep it beautifully simple.',ice:{name:'Soda, lemon & ice',steps:['Fill a glass with ice.','Pour chilled Soda Water.','Add a lemon wheel if you like.']},mocktail:{name:'Lime & mint soda',steps:['Muddle a few mint leaves with fresh lime juice.','Add ice to the glass.','Top with Soda Water and gently stir.']}}
];
export const moments={
 unwind:{label:'Me time',caption:'A quiet moment, made brighter.',order:['yuzu','soda','ginger','grapefruit','tonic'],reason:'For a relaxed pause, a crisp, easy serve fits.'},
 friends:{label:'Friends over',caption:'Good company deserves a good pour.',order:['grapefruit','ginger','yuzu','tonic','soda'],reason:'For sharing, an expressive flavour makes an easy conversation starter.'},
 dinner:{label:'With food',caption:'Make a good meal even better.',order:['ginger','tonic','soda','grapefruit','yuzu'],reason:'With food, a crisp finish makes a versatile pairing.'},
 mix:{label:'Mix it up',caption:'Your bar cart, your rules.',order:['tonic','soda','ginger','yuzu','grapefruit'],reason:'For a mocktail, a classic mixer gives you room to experiment.'}
};
export const tastes={surprise:'Surprise me',floral:'Floral citrus',tart:'Tart & juicy',spicy:'Ginger kick',bitter:'Crisp & bitter',clean:'Clean & simple'};
export const defaults={moment:'unwind',taste:'surprise',zero:false,serve:'ice'};
export function normalize(input={}){
 return {moment:Object.hasOwn(moments,input.moment)?input.moment:defaults.moment,taste:Object.hasOwn(tastes,input.taste)?input.taste:defaults.taste,zero:input.zero===true,serve:input.serve==='mocktail'?'mocktail':'ice'};
}
export function recommend(input){
 const state=normalize(input),m=moments[state.moment],eligible=products.filter(p=>!state.zero||p.sugar==='zero'),exact=eligible.find(p=>p.taste===state.taste);
 const preferred=state.zero&&state.taste==='floral'?'tonic':state.zero&&state.taste==='tart'?'soda':null;
 const product=exact||eligible.find(p=>p.id===preferred)||m.order.map(id=>eligible.find(p=>p.id===id)).find(Boolean);
 const matched=state.taste==='surprise'||!!exact;
 const reason=!matched?'Your preferred citrus soda is low sugar, not zero sugar. This is a zero-sugar alternative; add a citrus garnish if you like.':state.taste==='surprise'?m.reason:'Matched to your '+tastes[state.taste].toLowerCase()+' preference.';
 return {state,product,matched,reason,recipe:product[state.serve],moment:m};
}
