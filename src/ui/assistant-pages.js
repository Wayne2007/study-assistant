'use strict';
window.assistantPages = function ({ data, field, btn, help, getTab, getQuery, getExtra }) {
  const E = escapeHtml,
    C = PlannerCore,
    D = C.D;
  function profileForm() {
    const p = data().planner.profile;
    return `<form id="planner-profile" class="assistant-card"><h2>个人档案</h2><div class="assistant-form">${field('称呼（可选）', 'name', p.name)}${field('专业', 'major', p.major)}<label class="assistant-field"><span>当前阶段</span><select name="grade">${D.semesters.map((s) => `<option value="${s.key}" ${p.grade === s.key ? 'selected' : ''}>${E(s.label)}</option>`).join('')}</select></label>${field('每周可投入时间（小时）', 'hours', p.hours, 'number')}${field('学校（可选）', 'schoolName', p.schoolName)}${field('GPA / 均分（可选）', 'gpa', p.gpa)}${field('排名（可选）', 'rank', p.rank)}<label class="assistant-field"><span>当前基础自评</span><select name="level">${D.levels.map((l) => `<option value="${l.key}" ${p.level === l.key ? 'selected' : ''}>${E(l.label)}</option>`).join('')}</select></label><fieldset class="assistant-field wide assistant-choice-field"><legend>想考虑的方向（可以留空）</legend><div class="assistant-checks assistant-route-options">${D.routes.map((r) => `<label class="assistant-choice"><input type="checkbox" name="route" value="${r.key}" ${p.routes.includes(r.key) ? 'checked' : ''}><span>${E(r.short || r.label)}</span></label>`).join('')}</div></fieldset><label class="assistant-field wide"><span>目标、疑惑与补充情况</span><textarea name="note">${E(p.note)}</textarea></label><div class="assistant-field wide"><span>本机文字资料（勾选后供规划参考）</span>${[...data().documents, ...p.attachments.filter((a) => !data().documents.some((d) => d.id === a.id))].map((d) => `<label class="assistant-choice"><input type="checkbox" name="document" value="${E(d.id)}" ${p.attachments.some((x) => x.id === d.id) ? 'checked' : ''}><span>${E(d.name)}</span></label>`).join('') || '<small>可先在笔记整理中导入学校或课程资料。旧规划备份中的附件可取消勾选。</small>'}</div></div><div class="actions"><button class="button primary" type="submit">保存档案</button>${btn('采用当前课程清单', 'planner-courses')}${btn('导入旧规划 JSON', 'planner-import')}${btn('导出规划备份', 'planner-export')}</div></form>`;
  }
  function plannerPage() {
    const p = data().planner,
      plan = p.plan;
    return (
      heading(
        'WHEN YOU NEED A DIRECTION',
        '规划顾问',
        '档案保存在本机，咨询或生成方案时才发送。'
      ) +
      `<div class="assistant-tabs">${[
        ['profile', '我的情况'],
        ['chat', '问问顾问'],
        ['plan', '阶段规划'],
        ['resources', '资源参考'],
      ]
        .map(([key, label]) =>
          btn(label, 'planner-tab', `data-tab="${key}" aria-pressed="${getTab() === key}"`)
        )
        .join('')}</div><section id="planner-pane" class="assistant-planner-pane">` +
      (getTab() === 'profile'
        ? profileForm()
        : getTab() === 'chat'
          ? `<div class="assistant-card"><div class="assistant-chat">${p.chat.map((m) => `<div class="assistant-message"><strong>${m.role === 'user' ? '你' : '规划顾问'}</strong>${rich(m.content)}</div>`).join('') || '<p class="assistant-muted">可以问选课、发展方向、竞赛或阶段目标。先保存档案，有助于顾问结合你的情况回答。</p>'}</div><label class="assistant-field"><span>你现在想理清什么？</span><textarea id="planner-question" maxlength="6000"></textarea></label><div class="actions">${btn('发送问题', 'planner-chat', '', true)}</div></div>`
          : getTab() === 'resources'
            ? `<div class="assistant-card"><label class="assistant-field"><span>查找内置资源</span><input id="resource-search" value="${E(getQuery())}" placeholder="课程、英语、科研…"></label>${D.resources
                .filter((r) => (r.name + ' ' + r.path.join(' ')).includes(getQuery()))
                .map(
                  (r) =>
                    `<div class="assistant-resource"><div>${E(r.name)}<small>${E(r.path.join(' / '))}</small></div>${btn('打开 ↗', 'open-resource', `data-id="${r.id}"`)}</div>`
                )
                .join('')}</div>`
            : `<div class="assistant-actions-line">${btn('按档案生成阶段建议', 'planner-generate', '', true)}${plan ? btn('导出备份', 'planner-export') : ''}<label class="assistant-field">输入单价（可选，元 / 百万 token）<input id="planner-rate" type="number" min="0" step="any" placeholder="填写后可估算输入费用"></label><span class="assistant-muted">生成前显示用量估算，保留旧方案。</span></div>${plan ? plan.semesters.map((t) => `<details class="assistant-details"><summary>${E(t.label)} · ${E(t.theme || '等待整理')}${t.failed ? '（生成失败，可重试）' : ''}</summary><div class="rich"><p>${t.goals.map(E).join('<br>')}</p><p>${t.milestones.map(E).join('<br>')}</p></div>${t.error || t.lastError ? `<p class="assistant-muted">${E(t.error || t.lastError)}</p>` : ''}${t.tasks.map((x) => `<div class="assistant-task"><label class="assistant-choice"><input type="checkbox" data-planner-done="${E(x.id)}" ${p.done[x.id] ? 'checked' : ''}><span>${E(x.name)}</span></label><p>${E(x.why)}</p>${(x.resources || []).map((id) => btn(E(C.resourceMap.get(id)?.name || id), 'open-resource', `data-id="${E(id)}"`)).join('')}</div>`).join('')}<p class="assistant-muted">${E(t.cut)}<br>${t.risk.map(E).join('<br>')}</p>${btn('重新生成本期', 'planner-retry', `data-stage="${t.key}"`)}</details>`).join('') : '<div class="assistant-empty">需要时再生成，也可以只使用顾问对话，不生成长期方案。</div>'}${p.history?.length ? `<details class="assistant-details"><summary>规划历史（${p.history.length}）</summary>${p.history.map((h, i) => (h.plan ? `<p class="assistant-muted">${E(h.at)} ${btn('恢复这份方案与勾选', 'planner-restore', `data-index="${i}"`)}</p>` : '')).join('')}</details>` : ''}`) +
      '</section>'
    );
  }
  function extensionPage() {
    const asr = getExtra().videoSettings?.asr || {};
    return (
      heading(
        'IN YOUR BROWSER',
        '浏览器扩展',
        'Chrome / Edge · B 站视频浮窗'
      ) +
      `<div class="assistant-layout"><section><div class="assistant-card"><h2>连接 Chrome / Edge</h2><div class="actions">${StudyDesk.button('check', '检测连接配置')}</div><p id="bridge-report" aria-live="polite">先保存回答与识别模型，再依次完成下面的步骤。</p><ol class="assistant-help-list"><li>点击下方“安装本机连接”，注册当前 Windows 用户的浏览器连接。</li><li>在浏览器扩展管理页开启开发者模式，加载已解压的扩展文件夹。</li><li>刷新 B 站视频页，点击工具栏的学习助手图标，主动开启当前标签页采集。</li><li>播放几秒后提问；关闭浮窗会停止采集。</li></ol><div class="actions">${btn('安装本机连接', 'bridge-install', '', true)}${btn('打开扩展文件夹', 'extension-open')}${btn('打开 B 站 ↗', 'open-bilibili')}</div><p class="assistant-muted">扩展标识</p><div class="assistant-code-row"><div class="assistant-code">${E(getExtra().extensionId || '')}</div>${btn('复制', 'copy-extension-id', 'data-tip="复制扩展标识，方便核对浏览器中的扩展。"')}</div>${getExtra().bridgeError ? `<p>${E(getExtra().bridgeError)}</p>` : ''}</div><div class="assistant-card"><h2>声音怎样使用</h2><p>启用后在内存保留最近约 24 秒声音和播放时间点，提问或总结时才发送声音给识别服务。</p><p>识别文字交给统一回答模型。只保存完成的问答与来源，原始声音和转写稿不会存进资料库。最近六次提问的片段转写临时保留在内存，关闭、换集或闲置约 20 分钟后清空。勾选结合课件时，仅发送当前课程匹配的原文片段。</p><p class="assistant-muted">换集、跳转和关闭会清理声音缓存，点击收藏才生成课程笔记。</p></div></section><section><form id="video-settings-form" class="assistant-card"><h2>视频答疑 ${help('先识别视频讲解，再由统一文字模型回答。下方只需配置语音识别服务。', '了解视频答疑')}</h2><div id="video-transcript-fields"><div class="assistant-mode-explanation"><strong>声音 → 识别文字 → 回答</strong><p>回答沿用“设置与备份”的统一模型，可使用普通文字模型。仅依据讲解文字，不读取板书或画面；公式识别不准时可在问题里补充。</p><span class="assistant-muted">当前回答模型：${E(state.settings.model || '尚未配置')}</span><div class="actions">${btn('设置回答模型', 'nav-settings')}</div></div><h3>语音识别服务（ASR）</h3><p class="assistant-muted">支持兼容转写接口的云服务或本机服务；填入实际可用的地址和模型。软件不会自动安装识别模型。</p><div class="assistant-form"><label class="assistant-field wide"><span>识别服务地址</span><input id="asr-base" value="${E(asr.baseUrl || '')}" placeholder="服务地址，支持本机 HTTP 或在线 HTTPS"></label><label class="assistant-field wide"><span>识别模型名称</span><input id="asr-model" value="${E(asr.model || '')}" placeholder="服务实际提供的语音识别模型"></label><label class="assistant-field wide"><span>识别语言</span><select id="asr-language"><option value="" ${!asr.language ? 'selected' : ''}>自动识别</option><option value="zh" ${asr.language === 'zh' ? 'selected' : ''}>中文</option><option value="en" ${asr.language === 'en' ? 'selected' : ''}>英语</option>${asr.language && !['zh', 'en'].includes(asr.language) ? `<option value="${E(asr.language)}" selected>${E(asr.language)}</option>` : ''}</select></label><label class="assistant-field wide"><span>识别服务 API Key ${asr.hasKey ? '（已加密保存）' : ''}</span><input id="asr-key" type="password" autocomplete="off" placeholder="留空保留原识别密钥；无鉴权本机服务可不填"></label><div class="assistant-field wide"><label class="assistant-choice"><input id="asr-clear-key" type="checkbox"><span>清除识别服务密钥</span></label></div></div><p class="assistant-muted">识别密钥独立保存，不会借用回答模型的密钥。更换服务来源后需重新填写；云识别和回答可能分别计费。</p></div><div class="actions"><button class="button primary" type="submit">保存视频配置</button></div></form></section></div>`
    );
  }
  return { plannerPage, extensionPage };
};
