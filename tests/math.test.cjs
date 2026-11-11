const {test}=require('node:test');const assert=require('node:assert/strict');const {runChecks,validateChecks}=require('../src/core/math-check.cjs');
test('local math checks distinguish numerical results from exact symbolic calculations',async()=>{
  const r=await runChecks([{type:'limit',expression:'(exp(x)-1-x-x^2/2)/x^3',variable:'x',point:'0',expected:'1/6'},{type:'definite_integral',expression:'x^2',variable:'x',lower:'0',upper:'1',expected:'1/3'},{type:'derivative',expression:'x^3/3',variable:'x',expected:'x^2'},{type:'determinant',expression:'matrix([1,2],[3,4])',expected:'-2'}]);assert.deepEqual(r.checks.map(c=>c.status),['numeric','numeric','exact','exact']);
});
test('opposite one-sided limits cannot be mislabeled as an existing two-sided limit',async()=>{
  const r=await runChecks([{type:'limit',expression:'abs(x)/x',variable:'x',point:'0',expected:'0'},{type:'limit',expression:'abs(x)/x',variable:'x',point:'0',expected:'DNE'}]);assert.equal(r.checks[0].status,'conflict');assert.equal(r.checks[1].status,'exact');
});
test('matrix inverse and multiplication are independently calculated',async()=>{
  const r=await runChecks([{type:'inverse',expression:'matrix([1,2],[3,4])',expected:'matrix([-2,1],[3/2,-1/2])'},{type:'matrix_product',expression:'matrix([1,2],[3,4])',right:'matrix([1,0],[0,1])',expected:'matrix([1,2],[3,4])'}]);assert.deepEqual(r.checks.map(c=>c.status),['exact','exact']);
});
test('unsupported syntax and incorrect answers never get a verified badge',async()=>{
  const r=await runChecks([{type:'identity',expression:'process.exit()',expected:'0'},{type:'determinant',expression:'matrix([1,2],[3,4])',expected:'2'}]);assert.equal(r.checks[0].status,'unverified');assert.equal(r.checks[1].status,'conflict');assert.throws(()=>validateChecks([{type:'eval',expression:'x',expected:'0'}]),/不支持/);
});
test('tiny nonzero constants are never verified equal to zero through numeric underflow',async()=>{
  const r=await runChecks([{type:'identity',expression:'10^(-1000)',expected:'0'},{type:'identity',expression:'1/10000000000',expected:'0'}]);for(const c of r.checks)assert.ok(['unverified','conflict'].includes(c.status),JSON.stringify(c));
});
