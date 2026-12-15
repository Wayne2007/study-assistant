'use strict';
const fs = require('node:fs');
const { validateSettings } = require('./ai.cjs');
function createProfiles(file, safeStorage) {
  const load = () => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {});
  function read(secret = false) {
    const raw = load(),
      {
        baseUrl = '',
        model = '',
        vision = true,
        tokenNotifyStep = 50000,
        thinkingMode = 'economy',
        reasoningAdapter = 'auto',
        encryptedKey,
        profiles = [],
      } = raw;
    const out = {
      baseUrl,
      model,
      vision,
      tokenNotifyStep,
      thinkingMode,
      reasoningAdapter,
      hasKey: !!encryptedKey,
      profiles: profiles.map(({ baseUrl, model }) => ({ baseUrl, model })),
    };
    if (secret && encryptedKey)
      try {
        out.apiKey = safeStorage.decryptString(Buffer.from(encryptedKey, 'base64'));
      } catch {
        throw Error('无法解密原来的 AI 密钥，请重新填写。');
      }
    return out;
  }
  function commit(raw) {
    fs.writeFileSync(file + '.tmp', JSON.stringify(raw), 'utf8');
    fs.renameSync(file + '.tmp', file);
    return read();
  }
  function save(input) {
    const previous = load(),
      { apiKey, ...record } = validateSettings(input);
    const profiles = previous.profiles || [];
    if (previous.baseUrl && !profiles.length) {
      const { profiles: ignored, ...old } = previous;
      profiles.push(old);
    }
    const same = previous.baseUrl && new URL(record.baseUrl).origin === new URL(previous.baseUrl).origin;
    record.encryptedKey = same && !input.clearKey ? previous.encryptedKey || '' : '';
    if (apiKey && !input.clearKey) {
      if (!safeStorage.isEncryptionAvailable()) throw Error('系统加密不可用，密钥没有保存。');
      record.encryptedKey = safeStorage.encryptString(apiKey.trim()).toString('base64');
    }
    return commit({
      ...record,
      profiles: [record, ...profiles.filter((p) => p.baseUrl !== record.baseUrl || p.model !== record.model)],
    });
  }
  function select(index, remove = false) {
    const raw = load(),
      profiles = raw.profiles || [];
    if (!Number.isInteger(index) || !profiles[index]) throw Error('找不到模型配置。');
    const [chosen] = profiles.splice(index, 1);
    if (!remove) profiles.unshift(chosen);
    return commit({ ...profiles[0], profiles });
  }
  return { read, save, select };
}
module.exports = { createProfiles };
