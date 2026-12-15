# 学习助手 v0.4.0

学习助手用一本书代表一门课程。把课件和笔记拖入书架，就能在本机整理资料、生成思维导图，并把导图放到书的封底。按 Ctrl + K 可以跨课程搜索。使用 AI 总结、资料问答等功能时，浏览器会在你授权后直连所配置的模型服务。

![课程书架，选中人工智能课程](docs/screenshots/web-shelf-0.4.0.jpg)

## 快速开始

推荐使用 Node.js 24。在仓库根目录运行以下命令启动静态网页版。

```sh
npm ci --ignore-scripts
npm run build:site
npm run serve:site
```

打开 [本地网页](http://localhost:8080/)，选择课程后进入学习中心。默认服务监听所有网络接口，仅供本机使用时请将环境变量 `HOST` 设为 `127.0.0.1`。如需 Electron 桌面版，请先运行 `npm ci` 安装完整依赖。

- 在「资料库 → 导入资料」选择课件、文档或视频转写。桌面浏览器也支持同时拖入多份课件和文档。
- 单击文件名查看内容，点「智能整理」带入该文件。多选资料后，可以离线生成导图，或按需调用 AI。
- 资料保存在当前浏览器中。更换浏览器、域名或端口前，请先从「设置与备份」导出资料库。

## 课程封面与封底

静态网站和体验版有 30 个科目名称预设。进入课程后单击书面翻转，拖动旋转，双击复位。键盘聚焦书本时可按 Enter 或空格翻面，Home 复位，M 查看完整导图。手机上点按书面即可翻转。

本机生成的最新导图会替换这门课的封底目录，预览最多展示 5 个分支。点“查看全图”可下载 SVG 或恢复目录。封底快照随课程备份，原资料变动后可重新生成。

## 资料总结、思维导图与视频转写

在“资料库 → 智能整理”选择 PPTX、PPTM、带文本的 PDF、TXT、Markdown、DOCX 或已有笔记。AI 总结会分批读取可用正文及幻灯片备注，标明跳过的空白页，确认后直连配置的服务。旧版 PPT 请先转换为 PPTX 或 PDF。导图在本机按来源、标题、页码和时间点抽取要点，长文会抽样。可下载独立 SVG 或将带引用的提纲存为笔记。

通过“资料库 → 导入资料 → 视频转写”导入可公开播放且有权处理的链接。支持 BV、av、分 P 和可展开的 b23.tv 短链。不会读取账号 Cookie。单次最长 90 分钟，在线音轨上限 96 MB，本机文件上限 300 MB。若遇跨域、平台拒绝或格式不支持，可导入本机 WAV、MP3 或在支持的桌面浏览器中共享视频标签页声音。保存文字后可继续总结或绘制导图。

- Windows 体验版可使用本机 SenseVoice。默认查找用户目录下的 `.dsh/speech-to-text/sensevoice/models/sensevoice-onnx`。也可设置环境变量 `STUDY_SENSEVOICE_DIR` 指向匹配的 `model.int8.onnx` 和 `tokens.txt` 所在目录。安装包不含模型权重和账号信息。
- 静态站点使用兼容 OpenAI 的 `/audio/transcriptions` 接口，支持允许跨域的本机服务。语音密钥只在当前弹窗生效。每次需明确同意才能发出音频。原桌面端和本机 HTML 服务复用“视频答疑”里的识别设置。
- 运行 `npm run test:learning` 测试资料导入、导图、下载和总结保存。默认使用模拟回复。装有 DeepSeek Harness 的 Windows 开发机可在 PowerShell 临时设置 `$env:STUDY_TEST_DSH="1"`，验收时仅将合成课件与测试文本交给桌面账号的 Flash 模型，可能消耗额度。DSH 不随静态站点发布。
- 执行 `npm run package:preview` 后可用 `node scripts/lecture-smoke.cjs 音频路径 期望词语` 验收本机语音识别、存入资料及导图。该测试模拟 B 站网络响应。

## 比赛用静态网站

从源码运行 `npm ci`、`npm run build:site`、`npm run serve:site`，访问 http://localhost:8080/ 。云平台只发布 `dist/` 的内容，或上传 `release/学习助手-静态站点-0.4.0.zip`。详见[比赛部署与验收](docs/比赛部署.md)。

无需登录。每位评委的资料和模型配置保存在自己浏览器中。离线功能无需密钥，AI 必须经本次任务授权才从浏览器直连配置的模型。静态版和桌面资料库通过 .studyzip 迁移。

## 本机 HTML 网页版

运行 `npm ci` 后执行 `npm start`，学习助手会在默认浏览器打开。Windows 免安装版用 `npm run package:web` 构建，完成后在 `release/学习助手-Web-0.4.0-win-x64` 内运行 `学习助手-0.4.0.exe`。原桌面端入口为 `npm run desktop`。

网页版使用 HTML、CSS、JavaScript 和 Canvas。随包的 Electron 在后台提供本机服务，复用原有的课件解析、系统加密、模型调用、浏览器扩展及备份。两种入口使用同一份 Windows 用户资料，首次试用前建议先导出完整备份。

详见[网页版使用和验证说明](docs/网页版.md)。

## 原桌面版使用

完整解压 `release/学习助手-0.4.0-win-x64.zip`，运行目录内的 `学习助手-0.4.0.exe`，保留全部文件。需要 Windows 10 / 11 x64；本机连接组件使用 .NET Framework 4.8。

首次在“设置与备份”配置自己的模型。已有内容可在本机离线阅读；AI 请求需要相应服务，可能收费。

- 使用方法：`docs/使用说明.md`
- 扩展安装：`docs/浏览器扩展安装.md`
- 验证边界：`docs/比赛部署.md`
- 技术约定：`docs/技术设计.md`

## 功能与稳定决定

- 以下为本机版功能，Windows 支持课件转换和扩展桥接。
- 按需使用规划、笔记和例题工具，学习节奏由用户自己掌握，不安排每日配额或催学提醒。
- 允许任意学科。高数、线代保留已有数学深度整理；其他课程先使用通用 AI 整理。
- 保留拾题的 PPT / PPTX / PPTM / PDF、原页、跨页校对、推导、追问、修订、回收站及导出能力。
- 新增 TXT、Markdown、DOCX 资料，简明/详细笔记、个人笔记、LaTeX 预览、旧版本恢复和 Markdown 导出。
- 规划档案、顾问对话、阶段生成/单期重试、77 条资源、旧规划 JSON 导入；保留旧方案和进度快照。
- 视频在外部浏览器播放，软件不内置播放器。扩展提供可移动、可收起的浮窗，通过 Native Messaging 和命名管道连接软件。
- 视频答疑统一为“语音转文字 → 普通文字模型”：主动启用后仅在内存缓冲最近约24秒声音，提问时交给 ASR 识别，再由现有统一文字模型回答。不采集画面；原始声音与转写稿不写入资料库。
- 支持云端或本机兼容转写接口，识别密钥单独加密保存；需要自己提供可用服务，软件不自动安装本地识别模型。旧配置也只走转写流程，旧音视频服务凭据不会被沿用到识别服务；未配置 ASR 时请先填写。
- 视频问答按视频/分集保留，主动收藏才存入课程笔记，保留来源时间点；视频与课件交叉分析暂不提供。
- 本机保存与完整备份，不做云同步。密钥由当前 Windows 账户加密，完整备份不含密钥和连接令牌。
- 两个原项目未修改，没有自动读取或导入原资料、密钥。旧资料使用复制或 JSON 导入。
- 历史设计样稿 v0.1、v0.2 保留供回看，正式源码与成品独立于样稿。

## 开发与检查

Node.js 22+，依赖由 package-lock.json 锁定。仅查看和运行成品不需要 Node.js。

从仓库获取源码后，在项目根目录运行 `npm ci` 安装依赖，然后运行 `npm start`。执行 `npm run package` 可在 `release/` 生成带版本号的 Windows 成品和浏览器扩展 ZIP。

```powershell
npm ci
npm start
npm run test:site
npm run test:web
npm run desktop
npm test
npm run test:assistant-ui
npm run test:interaction
npm run test:navigation
npm run test:extension
npm run test:speech
npm run package
node scripts/verify-release.cjs 学习助手-0.4.0-win-x64
```

原桌面版导航按侧栏上下顺序纵向切换，规划与例题标签按左右位置横向切换；保存和搜索不触发整页位移。

交互采用随包的 GSAP 3.15.0，无 CDN；系统开启“减少动态效果”后保留颜色、焦点和提示，停用位移与扩散。

UI 检查使用隔离隐藏 Electron、无界面 Edge、合成资料与本机模拟服务，不需要真实 API Key，不产生 AI 服务费用，不安装扩展或改写日常浏览器。

需要将测试临时目录放在项目内时，先创建 `.test-artifacts/tmp`，再设置 `$env:TEMP=(Resolve-Path .test-artifacts/tmp).Path` 和 `$env:TMP=$env:TEMP`。

打包用 Windows 自带 Framework64 C# 编译器构建本机组件，无需 .NET SDK。逐文件核对源码与 ASAR，并检查外置组件，输出带版本号的目录、ZIP、扩展 ZIP 和 SHA256 记录。

## 数据与回退

正式资料位于 `%APPDATA%/StudyAssistant`，可从设置打开。更新程序目录不会清空资料。完整备份可能包含私人材料，不能当普通分享包。

调用模型时，所需课程资料或用户主动采集的片段会发送至所配置的服务商。扩展不持有模型密钥，原始媒体不写入正式题库。

更新前导出完整备份。退出后可运行保留的旧成品；恢复旧备份前再备份当前资料。原来的两个项目可独立继续运行，原数据保持原位。

## 当前限制

协议、界面与本机连接用模拟服务验证；真实 B 站采集、浏览器账号兼容、收费模型质量和延迟尚需手动实测。支持手机浏览器，暂不提供原生手机应用、云同步和整集自动抓取；软件未签名。

源码与文档使用 UTF-8。个人数据、密钥、临时测试配置和私人备份不进入发布目录。

## 许可证

项目原创代码按 [MIT 许可证](LICENSE) 发布。随仓库提供的第三方组件不由项目的 MIT 许可证重新授权，适用各自原有的许可证和版权声明：

- GSAP：见 [桌面端声明](src/ui/vendor/NOTICE.md)和[扩展声明](extension/vendor/GSAP-NOTICE.md)。
- KaTeX（含字体）：见 [KaTeX 许可证](extension/vendor/KATEX-LICENSE.txt)。
- Rhine Music Database 资料库布局与运动算法的网页移植，见[来源记录](src/ui/vendor/NOTICE.md)和 [MIT 许可](src/ui/vendor/Rhine-Music-Database-LICENSE.txt)。
- RhineLabUI 开场动画与书阵过渡的网页适配，见[来源记录](src/ui/vendor/NOTICE.md)和 [MIT 许可](src/ui/vendor/RhineLabUI-LICENSE.txt)。
