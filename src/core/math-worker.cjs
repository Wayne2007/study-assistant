const { parentPort, workerData } = require('node:worker_threads');
const n = require('nerdamer');
const functions=new Set(['sin','cos','tan','asin','acos','atan','sinh','cosh','tanh','exp','log','sqrt','abs','matrix','transpose','invert','determinant']);
function safeExpression(value) {
  if(!/^[\w\s+\-*/^().,\[\]]+$/.test(value)||/\d{101,}|__|\b(?:constructor|prototype|process|global|require)\b/.test(value))throw Error('表达式含不支持的语法。');
  for(const match of value.matchAll(/([a-zA-Z_]\w*)\s*\(/g))if(!functions.has(match[1]))throw Error(`不支持函数 ${match[1]}。`);
  if([...value.matchAll(/\^\s*\(?(-?\d+)/g)].some(m=>Math.abs(Number(m[1]))>1000)||value.length>10000)throw Error('表达式过于复杂，未执行。');
  return value;
}
function numeric(value) {try{const decimal=n(value).evaluate().toDecimal().toString(),v=Number(decimal);if(v===0&&/[1-9]/.test(decimal.split(/e/i)[0]))return null;return Number.isFinite(v)?v:null;}catch{return null;}}
function equal(a,b) {
  const difference=n(`(${a})-(${b})`).simplify().expand().toString();
  if(difference==='0'||/^matrix\((?:\[0(?:,\s*0)*\](?:,\s*)?)+\)$/.test(difference))return {status:'exact',difference};
  const x=numeric(a),y=numeric(b);
  if(x!==null&&y!==null)return {status:((x===0)!==(y===0))?'conflict':Math.abs(x-y)<=1e-10*Math.max(Number.MIN_VALUE,Math.abs(x),Math.abs(y))?'numeric':'conflict',difference};
  if(/^matrix\(/.test(difference)&&!/[a-zA-Z]/.test(difference.replace(/matrix/g,'')))return {status:'conflict',difference};
  return {status:'unverified',difference};
}
function check(c) {
  try {
    const expression=safeExpression(c.expression),expected=c.expected==='DNE'?'DNE':safeExpression(c.expected);
    let actual,detail='';
    if(c.type==='limit') {
      const point=safeExpression(c.point);
      const left=n.limit(expression,c.variable,point,'left').toString(),right=n.limit(expression,c.variable,point,'right').toString();
      if(/limit\(/.test(left+right))return {...c,status:'unverified',actual:`左：${left}；右：${right}`,detail:'工具未能求出两个单侧极限。'};
      const sides=equal(left,right);
      if(sides.status==='conflict')return {...c,status:expected==='DNE'?'exact':'conflict',actual:'DNE',detail:`左极限 ${left}，右极限 ${right}，两侧不一致。`};
      if(sides.status==='unverified')return {...c,status:'unverified',actual:`左：${left}；右：${right}`,detail:'无法确认左右极限是否相等。'};
      actual=left;detail='分别计算左、右极限后比较；仍需核对题目转写与条件。';
    } else if(c.type==='definite_integral') {
      safeExpression(c.lower);safeExpression(c.upper);
      // Nerdamer 2.x defint uses (integrand, variable, lower, upper), and returns a numerical quadrature.
      actual=n.defint(expression,c.variable,c.lower,c.upper).toString();detail='使用本地数值积分，数值一致不等于严格证明或收敛性证明。';
    } else if(c.type==='derivative')actual=n.diff(expression,c.variable).toString();
    else if(c.type==='identity')actual=n(expression).simplify().toString();
    else if(c.type==='determinant')actual=n(`determinant(${expression})`).toString();
    else if(c.type==='inverse')actual=n(`invert(${expression})`).toString();
    else actual=n(`(${expression})*(${safeExpression(c.right)})`).toString();
    if(/(?:integrate|defint|limit|NaN|undefined)\(/.test(actual))return {...c,status:'unverified',actual,detail:'计算工具保留了未求解表达式。'};
    let compared=expected==='DNE'?{status:'conflict'}:equal(actual,expected);
    if(c.type==='definite_integral'&&compared.status==='exact')compared.status='numeric';
    return {...c,...compared,actual,detail};
  } catch(error) {return {...c,status:'unverified',actual:'',detail:`计算未完成：${error.message}`};}
}
const results=workerData.map(check);
const status=results.some(r=>r.status==='conflict')?'conflict':results.every(r=>r.status==='exact')?'exact':results.every(r=>['exact','numeric'].includes(r.status))?'numeric':'unverified';
parentPort.postMessage({status,checks:results,engine:'Nerdamer 2.0.0',at:new Date().toISOString(),message:'只复核列出的计算式与预期结果，不证明题干转写、定义域或全部推导正确。'});
