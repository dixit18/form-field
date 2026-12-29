const assert=require('node:assert/strict'),fs=require('node:fs');
const module_=new WebAssembly.Module(fs.readFileSync(__dirname+'/assets/fizz.wasm'));
assert.deepEqual(WebAssembly.Module.imports(module_),[]);
const e=new WebAssembly.Instance(module_).exports;
e.__wasm_call_ctors();
const n=520,ptr=e.blood_alloc(n*16,16)>>>0;
assert.ok(ptr);
function frame(p,t,x=0,y=0,power=0,fill=.7){
 assert.equal(e.soda_particles(ptr,n*4,t,p,x,y,power,fill),n);
 const a=Array.from(new Float32Array(e.memory.buffer,ptr,n*4));
 for(let j=0;j<a.length;j++)assert.ok(Number.isFinite(a[j])&&(j%4!==3||a[j]>=0&&a[j]<.08));
 return a;
}
for(let p=0;p<=3;p+=.075)for(let t of [0,.1,1,10,120])frame(p,t);
assert.deepEqual(frame(1,1),frame(1,1));
assert.notDeepEqual(frame(1,1),frame(1,1,0,0,1));
assert.notDeepEqual(frame(2,1,0,0,0,.1),frame(2,1,0,0,0,.9));
e.blood_free(ptr,n*16);
console.log('PASS: zero imports, count, ranges, repeatability, pointer impulse, fill response, 205+ phase/time cases');
