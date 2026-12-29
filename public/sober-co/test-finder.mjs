import assert from 'node:assert/strict';
import {products,moments,tastes,defaults,recommend,normalize} from './finder-data.mjs';
let tested=0;
for(const moment of Object.keys(moments))
 for(const taste of Object.keys(tastes))
  for(const zero of [true,false])
   for(const serve of ['ice','mocktail']){
    const r=recommend({moment,taste,zero,serve});
    assert.ok(products.includes(r.product));
    if(zero) assert.equal(r.product.sugar,'zero');
    const eligible=products.filter(p=>!zero||p.sugar==='zero');
    const exact=eligible.find(p=>p.taste===taste);
    if(exact) assert.equal(r.product,exact);
    assert.equal(r.matched,taste==='surprise'||!!exact);
    assert.equal(r.recipe,r.product[serve]);
    assert.equal(r.recipe.steps.length,3);
    assert.ok(r.product.url.startsWith('https://soberandco.in/products/'));
    tested++;
   }
assert.deepEqual(normalize({moment:'invalid',taste:'__proto__',zero:'true',serve:'invalid'}),defaults);
console.log('PASS',tested,'recommendation combinations');
