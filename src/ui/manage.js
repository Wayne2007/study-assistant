(() => {
  const dialog=document.querySelector('#manage-dialog'),body=dialog.querySelector('.manage-body');
  let pending=null;
  const labels={course:'课程',document:'文字资料',note:'课程笔记',material:'课件',exercise:'题目',knowledge:'笔记',chapter:'章节',group:'分组'};
  const actions={
    'regenerate-material':{channel:'regenerate-material',kind:'material',label:'重新整理全部内容',description:'按已校对的内容范围重新调用 AI，更新题目与知识笔记。保留个人笔记、作答、追问、复习记录和修改前版本；已删除条目不自动恢复。AI 未返回的旧条目会保留。'},
    'regenerate-material-notes':{channel:'regenerate-material',kind:'material',label:'重新整理课件笔记',description:'仅重新调用 AI 整理知识笔记，保留旧版本和例题。'},
    'regenerate-exercise':{channel:'regenerate-exercise',kind:'exercise',label:'重新整理本题解答',description:'根据当前题干与来源重新调用 AI，使用当前思考策略。保留已校对题干、个人笔记、作答、复习及追问记录；旧解答可在校对编辑的修订历史恢复。'},
    'regenerate-knowledge':{channel:'regenerate-knowledge',kind:'knowledge',label:'重新整理这条笔记',description:'重新核对原课件，生成该知识点的公式、结论、必要条件和易错点；保留旧版本。'},
    'regenerate-chapter-notes':{channel:'regenerate-chapter-notes',kind:'chapter',label:'重新整理本章笔记',description:'逐条核对本章已有知识笔记的原课件，重新调用 AI 整理，保留旧版本及个人章节笔记。若只想补充尚未提取的知识点，请到课件资料整理。'}
  };
  const table={material:'materials',exercise:'exercises',knowledge:'knowledge',chapter:'chapters'};
  function open(title,html,operation){
    pending=operation;body.innerHTML=`<h2 id="manage-title">${escapeHtml(title)}</h2>${html}`;
    dialog.querySelector('[data-action="manage-apply"]').hidden=!operation;
    dialog.querySelector('[data-action="manage-cancel"]').textContent=operation?'取消':'关闭';
    if(!dialog.open)dialog.showModal();dialog.querySelector('[data-action="manage-cancel"]').focus();
  }
  function close(){dialog.close();pending=null;}
  function trash(){
    const entries=(state.library.trash||[]).slice().reverse();
    open('回收站',`<p class="muted">删除内容和关联学习记录保存在本机，可随时恢复。课件原文件保留，回收站不自动清空。</p><div class="trash-list">${entries.map(t=>`<article class="trash-item"><div><strong>${inlineMath(t.title)}</strong><p>${escapeHtml(labels[t.kind]||'内容')} · ${new Date(t.at).toLocaleString('zh-CN')} · ${t.counts.exercises} 题 / ${t.counts.knowledge} 条笔记</p></div><button class="button small" data-action="restore-trash" data-id="${t.id}" ${busyAttr()}>恢复</button></article>`).join('')||'<p>回收站为空。</p>'}</div>`,null);
  }
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-action]');if(!button||button.disabled)return;
    const action=button.dataset.action;
    if(!['delete-content','manage-apply','manage-cancel','open-trash','restore-trash',...Object.keys(actions)].includes(action))return;
    try{
      if(action==='manage-cancel'){close();return;}
      if(action==='open-trash'){trash();return;}
      if(state.busy)throw Error('请先等待当前任务完成，或取消后再操作。');
      if(action==='delete-content'){
        await window.flushPendingNotes();
        const p=await api['delete-preview'](button.dataset.kind,button.dataset.id);
        const counts=`${p.counts.materials} 份课件、${p.counts.chapters} 个章节、${p.counts.exercises} 道题、${p.counts.knowledge} 条笔记、${p.counts.similarGroups} 个相关分组、${p.counts.notes||0} 份课程笔记、${p.counts.documents||0} 份文字资料`;
        open(`删除${p.label}`,`<p class="manage-target">${inlineMath(p.title)}</p><p>将移入回收站：${counts}。关联的作答、笔记与复习记录一起保留，可从左下角“回收站”恢复。</p>${p.kind==='material'?'<p>你电脑中的原始课件不会删除。</p>':''}`,{kind:'delete',type:p.kind,id:p.id});
        dialog.querySelector('[data-action="manage-apply"]').textContent='移入回收站';return;
      }
      if(actions[action]){
        if(!ensureAI())return;
        const a=actions[action],item=state.library[table[a.kind]].find(x=>x.id===button.dataset.id);
        if(!item)throw Error('内容不存在。');
        if(['exercise','knowledge'].includes(a.kind)&&!item.materialId)throw Error('这条内容没有原课件来源，暂不能重新整理；可在校对中直接编辑。');
        open(a.label,`<p class="manage-target">${inlineMath(item.title||item.name)}</p><p>${a.description}</p><p class="manage-cost">会再次调用你配置的 AI 服务，可能产生费用；可随时取消。</p>`,{kind:'regenerate',...a,id:item.id,scope:action==='regenerate-material-notes'?'notes':'all'});
        dialog.querySelector('[data-action="manage-apply"]').textContent='开始重新整理';return;
      }
      if(action==='restore-trash'){
        await window.flushPendingNotes();
        const updated=await api['trash-restore'](button.dataset.id);state.library=updated;state.queueReport=null;render();trash();toast('已恢复内容和学习记录。');return;
      }
      if(action==='manage-apply'&&pending){
        const op=pending;button.disabled=true;
        try{
          await window.flushPendingNotes();
          if(op.kind==='delete'){
            const result=await api['delete-item'](op.type,op.id);state.library=result.library;state.queueReport=null;if(!course())state.course=state.library.courses[0].id;if(['course','note'].includes(op.type))window.Assistant?.resetNote();
            close();if(document.querySelector('#feature-dialog').open)document.querySelector('#feature-dialog').close();
            render();toast('已移入回收站，可从左下角恢复。');
          }else{
            close();if(document.querySelector('#feature-dialog').open)document.querySelector('#feature-dialog').close();
            await runTask(async()=>{
              const result=await api[op.channel](op.id,...(op.channel==='regenerate-material'?[op.scope]:[]));
              if(op.channel==='regenerate-exercise')state.library.exercises[state.library.exercises.findIndex(x=>x.id===op.id)]=result;
              else state.library=result.library||result;
              state.queueReport=null;toast('重新整理已完成，旧版本和学习记录已保留。');
            });
          }
        }finally{button.disabled=false;}
      }
    }catch(error){toast(error.message,true);}
  });
  dialog.addEventListener('close',()=>{pending=null;});
  if(state.library)render();
})();
