(function(root) {
  const legacy = { '简单': 2, '中等': 5, '偏难': 8 };
  function level(e) { return Number.isInteger(e.difficultyLevel) && e.difficultyLevel >= 1 && e.difficultyLevel <= 10 ? e.difficultyLevel : legacy[e.difficulty] || 5; }
  function normalize(e) {
    if(e.difficultyLevel != null && (!Number.isInteger(e.difficultyLevel) || e.difficultyLevel < 1 || e.difficultyLevel > 10)) throw Error('难度等级须为 1–10 的整数。');
    const estimated = e.difficultyLevel == null || e.difficultyEstimated === true;
    const value = level(e);
    return { difficultyLevel:value, difficultyEstimated:estimated, difficulty:value <= 3 ? '简单' : value <= 6 ? '中等' : '偏难' };
  }
  // Only promote standalone mathematical paragraphs. Mixed prose can carry necessary
  // conditions, so preserve it verbatim in the explanation instead of stripping it.
  function splitStep(content) {
    const math = [], explanation = [];
    const blocks = String(content || '').match(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|(?:(?!\$\$|\\\[)[\s\S])+/g) || [];
    for(const block of blocks) {
      if (/^(\$\$|\\\[)/.test(block)) { math.push(block); continue; }
      for(const line of block.split(/\n+/).filter(x=>x.trim())) {
        const rest = line.replace(/\$[^$\n]+\$|\\\([\s\S]*?\\\)/g, '').trim();
        if (/\$|\\\(/.test(line) && /^[∵∴⇒⇔→\s，。,:：;；.]*$/.test(rest)) math.push(line);
        else explanation.push(line);
      }
    }
    // Preserve interleaved conditions: an old mixed paragraph plus a display formula
    // must remain in original order, not be reinterpreted as unconditional derivation.
    if(math.length && explanation.length) return {math:'', explanation:String(content || ''), legacy:true};
    return {math:math.join('\n\n'), explanation:explanation.join('\n'), legacy:explanation.length>0};
  }
  // Change presentation only. Never infer logical symbols, remove prose, or
  // rewrite an existing display environment (including multiline matrices).
  function derivationContent(content) {
    return String(content || '').split(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g).map((block,i)=>{
      if(i%2) return block;
      return block.split('\n').map(line=>{
        const m=line.match(/^\s*([∵∴]?)\s*(?:\$([^$\n]+)\$|\\\(([^\n]+)\\\))\s*([，。;；,.]?)\s*$/);
        if(!m) return line;
        const symbol=m[1]==='∵'?'\\because\\quad ':m[1]==='∴'?'\\therefore\\quad ':'';
        return '$$'+symbol+(m[2]||m[3])+m[4]+'$$';
      }).join('\n');
    }).join('');
  }
  const api = {level, normalize, splitStep, derivationContent};
  if(typeof module === 'object' && module.exports) module.exports = api;
  else root.StudyFormat = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
