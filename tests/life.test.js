'use strict';
const assert = require('node:assert/strict');
const preview = require('../js/life');
const good='upi://pay?pa=demo%40bank&pn=Test+Shop&cu=INR&am=29.50';
const demo=preview(good);
assert.equal(demo.pa,'demo@bank');
assert.equal(demo.pn,'Test Shop');
assert.equal(demo.am,'29.50');
assert.deepEqual(demo.warnings,[]);
for (const raw of ['https://example.com','upi://mandate?pa=demo@bank','upi://pay?pn=unknown',good+'#x',good+'&PA=other@bank',good+'&%70a=other@bank',good+'&AM=5',good+'&tn=%E2%80%AEtext',good+'&tn=hi%00',good+'&tn=hi%QQ',good.replace('INR','USD'),good.replace('INR',''),good.replace('demo%40bank','broken'),good+'x'.repeat(4100)]) assert.throws(()=>preview(raw),raw.slice(0,80));
for (const amount of ['-5','0','0.00','0.009','Infinity','1e3','1,000','1000000000000','']) assert.throws(()=>preview(good.replace('29.50',amount)));
assert.equal(preview('upi://pay?pa=demo@bank').warnings.length,2);
assert.match(preview(good+'&tn=Urgent+refund').warnings.join(' '),/misleading/);
assert.match(preview(good+'&url=https%3A%2F%2Fexample.com').warnings.join(' '),/extra/);
console.log('Sentri UPI: valid, malformed, ambiguous, missing and deceptive requests passed.');

const vm=require('node:vm');
const source=require('node:fs').readFileSync(require.resolve('../js/life'),'utf8');
for(const cap of [{Plugins:{SentriLife:{}}},{registerPlugin:id=>({id})}]){
  const window={TGNative:{available:true},Capacitor:cap};
  vm.runInNewContext(source,{window});
  assert.equal(typeof window.SentriLife.init,'function');
}

assert.throws(()=>preview(good+'&tn='+'a'.repeat(4096)+'&am=1'),/exceeds/);
