'use strict';
const HOST = 'cn.studyassistant.bridge';
let port,
  captureTabId,
  chain = Promise.resolve();
const pending = new Map();
function connect() {
  if (port) return port;
  port = chrome.runtime.connectNative(HOST);
  port.onMessage.addListener((message) => {
    const p = pending.get(message.id);
    if (!p) return;
    pending.delete(message.id);
    clearTimeout(p.timer);
    message.ok ? p.resolve(message.result) : p.reject(Error(message.error || '桌面连接失败。'));
  });
  port.onDisconnect.addListener(() => {
    const reason = chrome.runtime.lastError?.message || '桌面连接已断开';
    port = null;
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(Error('请先启动桌面软件并安装本机连接。' + reason));
    }
    pending.clear();
  });
  return port;
}
function native(op, payload = {}) {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID(),
      timer = setTimeout(() => {
        pending.delete(id);
        if (op === 'ask-video') native('cancel-video', { id: payload.requestId }).catch(() => {});
        reject(Error('等待桌面回复超时，已请求停止。'));
      }, 180000);
    pending.set(id, { resolve, reject, timer });
    try {
      connect().postMessage({ id, op, payload });
    } catch (e) {
      pending.delete(id);
      clearTimeout(timer);
      reject(e);
    }
  });
}
async function offscreen() {
  if (!(await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length)
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['USER_MEDIA'],
      justification: '按用户主动启用，临时缓存当前视频声音，提问时发送到其配置的语音识别服务。',
    });
}
async function messageOffscreen(type, payload = {}) {
  if (type === 'stop') native('clear-clips').catch(() => {});
  const result = await chrome.runtime.sendMessage({ target: 'offscreen', type, payload });
  if (!result?.ok) throw Error(result?.error || '声音采集尚未准备好。');
  return result.result;
}
chrome.action.onClicked.addListener((tab) => {
  chain = chain
    .catch(() => {})
    .then(async () => {
      if (!tab.id || !/^https:\/\/www\.bilibili\.com\/video\/BV/.test(tab.url || '')) return;
      try {
        await offscreen();
        if (captureTabId !== undefined) await messageOffscreen('stop');
        const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
        const meta = await chrome.tabs.sendMessage(tab.id, { type: 'get-context' });
        if (!meta?.videoKey) throw Error(meta?.error || '尚未找到播放器。');
        await messageOffscreen('start', { streamId, meta });
        captureTabId = tab.id;
        await chrome.tabs.sendMessage(tab.id, { type: 'open-assistant', recording: true });
        chrome.action.setBadgeText({ tabId: tab.id, text: 'ON' });
        chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#6150ad' });
      } catch (e) {
        captureTabId = undefined;
        await messageOffscreen('stop').catch(() => {});
        await chrome.tabs.sendMessage(tab.id, { type: 'open-assistant', error: e.message }).catch(() => {});
        chrome.action.setBadgeText({ tabId: tab.id, text: '!' }).catch(() => {});
      }
    });
});
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === captureTabId) {
    captureTabId = undefined;
    messageOffscreen('stop').catch(() => {});
  }
});
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (tabId !== captureTabId) return;
  if (info.status === 'loading' || (info.url && !/^https:\/\/www\.bilibili\.com\/video\/BV/.test(info.url))) {
    captureTabId = undefined;
    messageOffscreen('stop').catch(() => {});
    chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {});
    chrome.tabs
      .sendMessage(tabId, {
        type: 'capture-stopped',
        reason: '页面已导航，采集已停止。需要时重新点击工具栏图标。',
      })
      .catch(() => {});
  }
});
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target === 'offscreen') return false;
  const task = async () => {
    if (!sender.tab || !/^https:\/\/www\.bilibili\.com\/video\/BV/.test(sender.url || ''))
      throw Error('页面来源不支持。');
    const tabId = sender.tab.id;
    if (msg.type === 'context') {
      if (tabId === captureTabId) await messageOffscreen('context', msg.meta);
      return true;
    }
    if (msg.type === 'status') {
      const status = await native('status');
      return { ...status, recording: tabId === captureTabId };
    }
    if (msg.type === 'stop') {
      if (tabId === captureTabId) {
        await messageOffscreen('stop');
        captureTabId = undefined;
        await chrome.action.setBadgeText({ tabId, text: '' });
      }
      return true;
    }
    if (msg.type === 'forget' && tabId === captureTabId) return native('clear-clips');
    if (msg.type === 'history') return native('video-history', { meta: msg.meta });
    if (msg.type === 'courses') return native('courses');
    if (msg.type === 'request-status') return native('video-request-status', { id: msg.requestId });
    if (msg.type === 'cancel') return native('cancel-video', { id: msg.requestId });
    if (msg.type === 'save') return native('save-video', { id: msg.id, courseId: msg.courseId });
    if (msg.type === 'ask') {
      if (tabId !== captureTabId) throw Error('请先点击浏览器工具栏的学习助手，启用当前标签页采集。');
      if (typeof msg.question !== 'string' || !msg.question.trim() || msg.question.length > 6000)
        throw Error('请输入1–6000字的问题。');
      const clip = await messageOffscreen('snapshot', { meta: msg.meta });
      return native('ask-video', {
        requestId: msg.requestId,
        meta: msg.meta,
        question: msg.question,
        courseId: msg.courseId,
        ...clip,
      });
    }
    throw Error('不支持的操作。');
  };
  task()
    .then((result) => sendResponse({ ok: true, result }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
