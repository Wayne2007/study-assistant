const { id } = require('../../src/core/store.cjs');
function addDemo(store) {
  if (store.data.exercises.some(e => e.demo)) return;
  const examples = [
    { courseId: 'calculus', chapter: '第一章 · 极限与连续', title: '抵消之后，极限由谁决定？', difficulty: '中等', tags: ['泰勒展开', '高阶无穷小'],
      problem: '求极限：\n$$\\lim_{x\\to0}\\frac{e^x-1-x-\\frac{x^2}{2}}{x^3}.$$',
      hint: '分子已经减去了指数函数的低阶项。先判断第一项没有被抵消的项是几阶。',
      approach: '分母是三阶无穷小，分子的零阶、一阶和二阶项都被抵消，因此需要展开到三阶，并保留余项。这样比连续使用三次洛必达法则更直观。',
      steps: [{ title: '按分母阶数选择展开精度', content: '$$e^x=1+x+\\frac{x^2}{2}+\\frac{x^3}{6}+o(x^3),\\quad x\\to0.$$', reason: '指数函数在 0 附近光滑，三阶泰勒展开适用。余项必须是 $o(x^3)$，只写到二阶无法确定本题极限。' },
        { title: '减去相同项，暴露首个有效项', content: '$$e^x-1-x-\\frac{x^2}{2}=\\frac{x^3}{6}+o(x^3).$$', reason: '先做整体相减，再判断分子阶数；不能分别对参与相减的表达式随意作等价替换。' },
        { title: '约去三阶因子', content: '$$\\frac{e^x-1-x-x^2/2}{x^3}=\\frac16+\\frac{o(x^3)}{x^3}\\longrightarrow\\frac16.$$', reason: '由小 o 的定义，$o(x^3)/x^3\\to0$。极限在去心邻域讨论，$x\\ne0$，可以约去 $x^3$。' }],
      answer: '$$\\boxed{\\frac16}$$', pitfalls: ['只使用 $e^x-1\\sim x$ 会丢失抵消后的高阶信息。', '展开精度应覆盖第一项未抵消的项。'], method: '遇到“函数减去若干低阶项”，先检查抵消阶数，再展开到足以与分母比较的阶数。适合在展开点附近具有相应阶导数的函数。' },
    { courseId: 'calculus', chapter: '第五章 · 定积分', title: '带参数积分：从导数反求原函数', difficulty: '偏难', tags: ['含参积分', '积分号下求导'],
      problem: '对实数 $a>0$，计算\n$$I(a)=\\int_0^1\\frac{x^a-1}{\\ln x}\\,dx.$$\n端点按相应极限理解。',
      hint: '把 $a$ 当成变量，对 $I(a)$ 求导。$x^a$ 对参数的导数会带出什么因子？',
      approach: '直接对 $x$ 求原函数很困难，但对参数 $a$ 求导会产生 $\\ln x$，恰好与分母消去。求得 $I\'(a)$ 后再对 $a$ 积分，用 $I(0)=0$ 确定常数。',
      steps: [{ title: '检查端点和求导条件', content: '当 $x\\to1$ 时，$\\frac{x^a-1}{\\ln x}\\to a$；当 $x\\to0^+$ 时该比值趋于 0。对固定 $a>0$，可在参数的一个紧邻域内用可积函数控制导数。', reason: '含参积分不能无条件交换求导与积分。本题导数为 $x^a$，在正参数的局部邻域内被 1 控制。' },
        { title: '对参数求导，化为幂函数积分', content: '$$I\'(a)=\\int_0^1\\frac{x^a\\ln x}{\\ln x}\\,dx=\\int_0^1x^a\\,dx=\\frac1{a+1}.$$', reason: '在 $0<x<1$ 上 $\\ln x\\ne0$；$a>0$ 保证幂函数积分收敛。' },
        { title: '对参数积分并确定常数', content: '$$I(a)=\\ln(a+1)+C.$$\n当 $a\\to0^+$ 时，利用 $x^a-1=\\int_0^a x^t\\ln x\\,dt$ 可得被积函数为 $\\int_0^a x^t dt$，介于 0 与 $a$，故 $I(a)\\to0$。于是 $C=0$。', reason: '这也严格解释了边界初值，不是直接把参数代入未确认连续性的积分。' }],
      answer: '$$\\boxed{I(a)=\\ln(a+1)},\\quad a>0.$$', pitfalls: ['把对参数求导误写成对积分变量求导。', '遗漏求导与积分交换的条件，或求出导数后忘记初值。'], method: '参数出现在指数里且分母出现对数时，尝试对参数求导消去对数；必须检查局部控制条件，并找一个容易计算的参数值恢复常数。' },
    { courseId: 'linear', chapter: '第三章 · 线性方程组', title: '参数改变时，方程组何时失去唯一解？', difficulty: '偏难', tags: ['参数讨论', '秩', '特征值'],
      problem: '讨论实参数 $a$ 下方程组的解：\n$$\\begin{cases}ax+y+z=1,\\\\x+ay+z=1,\\\\x+y+az=1.\\end{cases}$$',
      hint: '系数矩阵每行的和相同。也可以先将方程两两相减，看看什么时候能推出 $x=y=z$。',
      approach: '相减可得到 $(a-1)(x-y)=0$ 和 $(a-1)(y-z)=0$。所以先单独讨论 $a=1$；其他情形令 $x=y=z$，再注意 $a+2$ 能否作分母。这样自然出现两个特殊参数。',
      steps: [{ title: '用方程相减识别特殊值', content: '$$(a-1)(x-y)=0,\\qquad(a-1)(y-z)=0.$$', reason: '这是等价的方程组消元操作。此时不能直接除以 $a-1$，因为可能遗漏 $a=1$ 的情况。' },
        { title: '讨论 $a\\ne1$ 的情况', content: '此时 $x=y=z=t$，代入任意原方程得 $(a+2)t=1$。若 $a\\ne-2$，唯一解为 $x=y=z=1/(a+2)$；若 $a=-2$，得到 $0=1$，无解。', reason: '相减方程联合一个原方程与原组等价。$a=-2$ 时矛盾说明系数矩阵与增广矩阵秩不同。' },
        { title: '回到 $a=1$ 的原方程', content: '三个方程均成为 $x+y+z=1$。取 $y=s,z=t$，则\n$$ (x,y,z)=(1-s-t,s,t),\\quad s,t\\in\\mathbb R.$$', reason: '只有一个独立约束，系数矩阵和增广矩阵的秩均为 1，自由变量有两个。' }],
      answer: '$a\\notin\\{1,-2\\}$：唯一解 $x=y=z=1/(a+2)$。\n\n$a=1$：无穷多解 $(1-s-t,s,t)$。\n\n$a=-2$：无解。',
      pitfalls: ['除以带参数的式子前未讨论其为零的情况。', '把“行列式为零”直接等同于“无穷多解”；也可能无解。'], method: '参数方程组先定位可能改变秩的参数，再回原方程判断相容性。具有对称结构时，可用相减、行和或特征方向简化讨论。' },
    { courseId: 'linear', chapter: '第四章 · 特征值与对角化', title: '不展开连乘，求矩阵的 n 次幂', difficulty: '中等', tags: ['对角化', '特征向量', '矩阵幂'],
      problem: '设 $A=\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$，求 $A^n$，其中 $n$ 为非负整数。',
      hint: '试试将向量 $(1,1)^T$ 和 $(1,-1)^T$ 分别左乘 $A$。',
      approach: '直接连乘难以处理任意 $n$。本题是实对称矩阵，可以寻找正交特征向量，用正交对角化把矩阵幂化为特征值的幂。',
      steps: [{ title: '求两个特征方向', content: '$$A\\binom11=3\\binom11,\\qquad A\\binom1{-1}=\\binom1{-1}.$$', reason: '两个线性无关特征向量对应特征值 3 和 1，它们的内积为 0。' },
        { title: '将特征向量单位化', content: '$$Q=\\frac1{\\sqrt2}\\begin{pmatrix}1&1\\\\1&-1\\end{pmatrix},\\quad Q^TQ=I,\\quad A=Q\\begin{pmatrix}3&0\\\\0&1\\end{pmatrix}Q^T.$$', reason: '正交矩阵满足 $Q^{-1}=Q^T$。按同一列顺序排列特征值和特征向量。' },
        { title: '对角矩阵取幂后乘回', content: '$$A^n=Q\\begin{pmatrix}3^n&0\\\\0&1\\end{pmatrix}Q^T=\\frac12\\begin{pmatrix}3^n+1&3^n-1\\\\3^n-1&3^n+1\\end{pmatrix}.$$', reason: '相邻乘积中的 $Q^TQ$ 约为单位矩阵。$n=0$ 时公式给出 $I$，也包含在结果中。' }],
      answer: '$$\\boxed{A^n=\\frac12\\begin{pmatrix}3^n+1&3^n-1\\\\3^n-1&3^n+1\\end{pmatrix}},\\quad n\\ge0.$$', pitfalls: ['只求特征值而没有检查能否找到足够多线性无关特征向量。', '调换特征向量列序却没有同步调换对角线元素。'], method: '矩阵幂优先考虑对角化。实对称矩阵可以正交对角化；一般矩阵要先确认存在足够多线性无关特征向量。' },
    { courseId: 'calculus', chapter: '第一章 · 极限与连续', title: '基础练习：直接代入求极限', difficulty: '简单', tags: ['连续性'], problem: '求 $\\lim_{x\\to1}(x^2+1)$。', hint: '多项式在实数域连续。', approach: '在连续点直接代入。', steps: [{ title: '利用连续性', content: '$$\\lim_{x\\to1}(x^2+1)=1^2+1=2.$$', reason: '多项式函数处处连续。' }], answer: '$2$', pitfalls: ['不需要对连续多项式使用洛必达法则。'], method: '先判断能否直接代入，再考虑其他方法。' }
  ];
  for (const item of examples) {
    let chapter = store.data.chapters.find(c => c.demo && c.courseId === item.courseId && c.name === item.chapter);
    if (!chapter) { chapter = { id: id(), name: item.chapter, courseId: item.courseId, demo: true, methods: '', summaryBasis: [] }; store.data.chapters.push(chapter); }
    store.data.exercises.push({ ...item, id: id(), chapterId: chapter.id, materialId: null, sourcePages: [], included: item.difficulty !== '简单', selectionReason: item.difficulty === '简单' ? '仅需直接代入，不纳入精选例题。' : '需要判断方法并解释关键依据，适合作为代表题。', notes: '', mastery: 'new', chats: [], uncertainty: '', demo: true, verification: '内置演示讲解，非课件识别结果' });
  }
  for (const chapter of store.data.chapters.filter(c => c.demo)) {
    const ex = store.data.exercises.filter(e => e.chapterId === chapter.id && e.included);
    chapter.methods = ex.map(e => `### ${e.tags[0]}\n${e.method}\n\n对应例题：${e.title}`).join('\n\n');
    chapter.summaryBasis = ex.map(e => e.id);
  }
  store.save();
}
module.exports = { addDemo };
