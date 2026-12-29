import assert from 'node:assert/strict';import {DEFAULT,normalize,evaluate,bestFit,shareURL,fromURL,segments,brief,PRODUCTS} from './model.mjs';
const cases=[];
assert.equal(evaluate(DEFAULT).status,'Fits entered space');
assert.equal(evaluate({...DEFAULT,width:1100}).geometricFit,false);
assert.equal(evaluate({...DEFAULT,height:820}).geometricFit,false);
assert.equal(evaluate({...DEFAULT,depth:804,front:600}).geometricFit,false);
assert.equal(evaluate({...DEFAULT,depth:1004,front:600}).geometricFit,true);
const tight={...DEFAULT,width:2050,obstacle:true,zoneStart:1670,zoneWidth:380,side:50,depth:1150,product:'l'};
assert.equal(evaluate(tight).geometricFit,false);assert.equal(bestFit(tight),'m');assert.deepEqual(segments(tight),[[50,1670]]);
assert.equal(evaluate({...DEFAULT,product:'xl'}).needsVerification,true);
assert.equal(evaluate({...DEFAULT,product:'xl'}).p.width,2294);
for(let width of [800,1250,1600,2050,2600,6000])for(let height of [600,900,2400])for(let depth of [150,800,1004,1800])for(let obstacle of [false,true])for(let align of ['left','center','right'])for(let p of PRODUCTS){
 const s=normalize({...DEFAULT,width,height,depth,obstacle,zoneStart:Math.round(width*.63),zoneWidth:Math.round(width*.2),align,product:p.id});const e=evaluate(s);
 if(e.geometricFit){assert.ok(e.region);assert.ok(e.left>=s.side);assert.ok(e.left+p.width<=s.width-s.side);assert.ok(e.frontClear>=s.front);assert.ok(e.overhead>=0);if(obstacle)assert.ok(e.left+p.width<=s.zoneStart||e.left>=s.zoneStart+s.zoneWidth)}
 assert.deepEqual(fromURL(shareURL(s,'https://example.com/tool/')),s);cases.push(e);
}
assert.match(brief({...DEFAULT,product:'xl'},'https://example.com/tool/'),/2284 mm; PDF 2294 mm/);
console.log('PASS',cases.length,'geometry and link round-trip cases');
