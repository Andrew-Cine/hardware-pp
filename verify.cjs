// Run with Node.js. Test the actual model embedded in the offline demo.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(__dirname + '/HWForge.html', 'utf8');
const scripts = Array.from(html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g), m => new vm.Script(m[1]));
assert.equal(scripts.length, 2);
const context = vm.createContext({});
scripts[0].runInContext(context);
const {compile,example,bom,validate} = context;
const d = example();
const check = () => Array.from(compile(d), m => m.errors.length);
assert.deepEqual(check(), [0,0,0]);
assert.deepEqual(Array.from(compile(d), m => m.total.toFixed(2)), ['11.06','22.13','44.26']);
d.ohms = 330;
assert.deepEqual(check(), [0,0,1]);
assert.equal(compile(d)[2].total.toFixed(2),'63.03');
assert.throws(() => bom(compile(d)[2]), /预检未通过/);
d.variants[2].override = 470;
assert.deepEqual(check(), [0,0,0]);
assert.deepEqual(Array.from(compile(d), m => m.r), [330,330,470]);
assert.equal(bom(compile(d)[2]).split('\r\n').length,33);
const backup = JSON.stringify(d);
assert.equal(JSON.stringify(compile(JSON.parse(backup))),JSON.stringify(compile(d)));
assert.equal(JSON.stringify(d),backup);
for(const link of d.links){
 const test = JSON.parse(backup);test.links = [link];
 assert(compile(test).every(m=>m.errors.length===1));
}
assert.throws(()=>validate({...d,links:[d.links[0],d.links[0]]}));
assert.throws(()=>validate({...d,links:['supply.out>led.in']}));
assert.throws(()=>validate({...d,budgetMA:-1}));
assert.throws(()=>validate({...d,ohms:0}));
d.variants[2].channels=17;
assert.throws(()=>compile(d));
console.log('PASS: script syntax, family expansion, budget, override, BOM guard, round-trip, ports, invalid inputs');
