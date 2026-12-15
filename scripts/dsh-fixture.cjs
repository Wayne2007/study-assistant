'use strict';
// Optional Windows acceptance adapter. The caller supplies only the two
// synthetic learning-smoke fixtures via stdin. Never bundled with the app.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
module.exports=async prompt=>{
  if(process.platform!=='win32'||process.env.STUDY_TEST_DSH!=='1') throw Error('请在 Windows 上启用 DSH 验收。');
  const bin=path.join(process.env.LOCALAPPDATA,'Programs/DeepSeek Harness/resources/runtime/cli/bin/dsh.cmd');
  if(!fs.existsSync(bin)) throw Error('未找到 DeepSeek Harness 桌面端 CLI。');
  const cwd=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'study-summary-'));
  const patch=path.join(cwd,'account.yml');
  fs.writeFileSync(patch,JSON.stringify([{id:'agent-default-model',name:'@deepseek-ai/dsh-agent-default-model',
    config:{provider:'deepseek-account',model:'deepseek-flash',reasoningEffort:'high'}}]));
  try {
    return await new Promise((resolve,reject)=>{
      const proc=spawn(process.env.ComSpec,['/d','/s','/c','""'+bin+'" --profile headless --patch ./account.yml -"'],
        {cwd,windowsVerbatimArguments:true,windowsHide:true,stdio:['pipe','pipe','ignore']});
      const chunks=[];
      proc.stdout.on('data',chunk=>chunks.push(chunk));
      proc.on('error',reject);
      proc.on('close',code=>code?reject(Error('DSH 任务失败，退出码 '+code)):resolve(Buffer.concat(chunks).toString().trim()));
      proc.stdin.end('请作为总结子代理，直接依据下列测试资料返回简短总结，不使用工具，不访问文件，不联网。只给最终总结，限250字。\n'+prompt);
    });
  } finally {
    fs.unlinkSync(patch);
    if(!fs.readdirSync(cwd).length) fs.rmdirSync(cwd);
  }
};
