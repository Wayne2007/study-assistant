(() => {
  'use strict';
  const chunkSize = 4 * 1024 * 1024;
  const presentationLimit = 150 * 1024 * 1024;
  const documentLimit = 12 * 1024 * 1024;
  const limits = {
    '.ppt': presentationLimit,
    '.pptm': presentationLimit,
    '.pptx': presentationLimit,
    '.pdf': presentationLimit,
    '.txt': documentLimit,
    '.md': documentLimit,
    '.docx': documentLimit,
  };
  const formatHint = '仅支持 PPT、PPTX、PPTM、PDF 与 TXT、MD、DOCX 资料。';

  function readChunk(file, start, end) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : '');
      };
      reader.onerror = () => reject(reader.error || new Error('读取文件失败。'));
      reader.onabort = () => reject(new Error('读取文件已取消。'));
      reader.readAsDataURL(file.slice(start, end));
    });
  }

  window.createDropImporter = function createDropImporter(invoke) {
    if (typeof invoke !== 'function') throw new TypeError('上传通道无效。');
    return async function importDropped(courseId, fileList) {
      if (typeof courseId !== 'string' || !courseId) throw new Error('请先选择课程。');
      const files = Array.from(fileList || []);
      if (!files.length) throw new Error('没有可导入的文件。');
      if (typeof FileReader !== 'function') throw new Error('当前环境无法读取拖入的文件。');
      const failures = [];
      let imported = 0,
        library = null;
      for (const file of files) {
        const name = String(file?.name || '未命名文件');
        const match = /\.[^.]+$/.exec(name);
        const ext = match ? match[0].toLowerCase() : '';
        const limit = limits[ext];
        if (typeof file?.slice !== 'function') {
          failures.push(`${name}：无法读取此文件。`);
          continue;
        }
        if (!limit) {
          failures.push(`${name}：${formatHint}`);
          continue;
        }
        if (!Number.isSafeInteger(file.size) || file.size <= 0) {
          failures.push(`${name}：文件内容为空。`);
          continue;
        }
        if (file.size > limit) {
          failures.push(
            `${name}：${
              ext === '.txt' || ext === '.md' || ext === '.docx'
                ? '单份文字资料限 12 MB。'
                : '单份课件上限为 150 MB，请先拆分课件。'
            }`
          );
          continue;
        }
        let token = null;
        try {
          const begun = await invoke('drop-begin', [courseId, name, file.size]);
          token = begun?.token;
          if (typeof token !== 'string' || !token) throw new Error('上传会话无效。');
          for (let start = 0; start < file.size; start += chunkSize) {
            const base64 = await readChunk(file, start, Math.min(file.size, start + chunkSize));
            if (!base64) throw new Error('读取文件失败。');
            await invoke('drop-chunk', [token, base64]);
          }
          const result = await invoke('drop-finish', [token]);
          token = null;
          if (result?.library) library = result.library;
          imported += Number(result?.imported) || 0;
          if (Array.isArray(result?.failures)) failures.push(...result.failures);
        } catch (error) {
          if (token) {
            try {
              await invoke('drop-cancel', [token]);
            } catch {}
          }
          failures.push(`${name}：${error?.message || '导入失败。'}`);
        }
      }
      if (!library) {
        try {
          library = await invoke('library', []);
        } catch {}
      }
      return { library, imported, failures };
    };
  };
})();
