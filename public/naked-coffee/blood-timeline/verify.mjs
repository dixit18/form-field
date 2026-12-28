import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const module = await WebAssembly.compile(await readFile(new URL('../timeline-v3.wasm', import.meta.url)));
assert.equal(WebAssembly.Module.imports(module).length, 0);
const { exports: x } = await WebAssembly.instantiate(module, {});
const bounds = [[.61,.82],[.83,1.07],[1.69,1.94],[1.95,2.13],[2.80,2.99],[3.00,3.19],[3.65,3.80],[3.81,4]];
const curve = (p,a,b) => { const v=Math.max(0,Math.min(1,(p-a)/(b-a))); return v*v*(3-2*v); };
for (let i=0;i<=40000;i++) {
  const p=i/10000;
  const expected=bounds.map(([a,b])=>curve(p,a,b));
  expected.push(curve(p,.22,.34)*(1-expected[0]),expected[1]*(1-expected[2]),expected[3]*(1-expected[4]),expected[5]*(1-expected[6]),1-curve(p,.10,.21));
  assert.equal(x.coffee_chapter(p),p<.22?0:p<.83?1:p<1.95?2:p<3?3:p<3.81?4:5);
  for(let j=0;j<expected.length;j++) assert.equal(x.coffee_channel(p,j),expected[j],`channel ${j} at ${p}`);
  assert.ok([8,9,10,11,7,12].filter(k=>x.coffee_channel(p,k)>.003).length<=1,`overlapping hero stages at ${p}`);
}
console.log('40,001 timeline positions: zero overlaps; exact JavaScript/WASM parity.');
