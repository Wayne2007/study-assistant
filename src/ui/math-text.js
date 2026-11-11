(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('katex'));
  else root.NotebookMath=factory(root.katex);
})(typeof globalThis==='object'?globalThis:this,function(katex){
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function inline(value){
    const source=String(value??''),pattern=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;
    let html='',cursor=0;
    for(const match of source.matchAll(pattern)){
      html+=escape(source.slice(cursor,match.index));
      try{html+='<span class="math-inline">'+katex.renderToString(match[1]||match[2]||match[3]||match[4],{displayMode:false,throwOnError:false,trust:false,strict:'ignore',maxExpand:500})+'</span>';}
      catch{html+=escape(match[0]);}
      cursor=match.index+match[0].length;
    }
    return html+escape(source.slice(cursor));
  }
  return {inline};
});
