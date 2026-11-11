/* 仅迁移原版公开内容与规则数据；执行逻辑重新实现。 */
window.PlannerCatalog = {
  "semesters": [
    {
      "key": "Y1F",
      "label": "大一上",
      "year": 1,
      "term": "F",
      "vacation": false,
      "months": "9 月-次年 1 月"
    },
    {
      "key": "Y1S",
      "label": "大一下",
      "year": 1,
      "term": "S",
      "vacation": false,
      "months": "2 月-7 月"
    },
    {
      "key": "Y1SU",
      "label": "大一暑假",
      "year": 1,
      "term": "SU",
      "vacation": true,
      "months": "7 月-8 月"
    },
    {
      "key": "Y2F",
      "label": "大二上",
      "year": 2,
      "term": "F",
      "vacation": false,
      "months": "9 月-次年 1 月"
    },
    {
      "key": "Y2S",
      "label": "大二下",
      "year": 2,
      "term": "S",
      "vacation": false,
      "months": "2 月-7 月"
    },
    {
      "key": "Y2SU",
      "label": "大二暑假",
      "year": 2,
      "term": "SU",
      "vacation": true,
      "months": "7 月-8 月"
    },
    {
      "key": "Y3F",
      "label": "大三上",
      "year": 3,
      "term": "F",
      "vacation": false,
      "months": "9 月-次年 1 月"
    },
    {
      "key": "Y3S",
      "label": "大三下",
      "year": 3,
      "term": "S",
      "vacation": false,
      "months": "2 月-7 月"
    },
    {
      "key": "Y3SU",
      "label": "大三暑假",
      "year": 3,
      "term": "SU",
      "vacation": true,
      "months": "7 月-8 月"
    },
    {
      "key": "Y4F",
      "label": "大四上",
      "year": 4,
      "term": "F",
      "vacation": false,
      "months": "9 月-次年 1 月"
    },
    {
      "key": "Y4S",
      "label": "大四下",
      "year": 4,
      "term": "S",
      "vacation": false,
      "months": "2 月-6 月"
    }
  ],
  "routes": [
    {
      "key": "baoyan",
      "label": "保研（推免）",
      "short": "保研",
      "hint": "主看专业排名与科研竞赛加分，时间节点：夏令营 5-7 月投递、7-8 月参营、9 月预推免与系统填报。"
    },
    {
      "key": "abroad",
      "label": "出国留学（硕 / 博申请）",
      "short": "留学",
      "hint": "主看 GPA、语言成绩（雅思/托福/GRE）、科研与推荐信；网申多在 12 月-次年 1 月截止。"
    },
    {
      "key": "kaoyan",
      "label": "考研（统考）",
      "short": "考研",
      "hint": "10 月网上报名、12 月下旬初试、次年 3-4 月复试；数学与专业课是分水岭。"
    },
    {
      "key": "job",
      "label": "就业 / 实习",
      "short": "就业",
      "hint": "日常实习铺路、大三下暑期实习（3-5 月投递）、大四上秋招（8-11 月）、大四下春招补录。"
    },
    {
      "key": "gongkao",
      "label": "考公 / 考编 / 选调",
      "short": "考公",
      "hint": "国考 10 月公告、11 月底笔试；省考与选调多在次年 1-4 月；面试在笔试后 1-2 个月。"
    },
    {
      "key": "dual",
      "label": "保研 + 留学（双线并行）",
      "short": "双线",
      "hint": "两者共享 GPA、科研、英语，高度兼容；冲突点在大三暑假（夏令营 vs 海外暑研）需要取舍。"
    }
  ],
  "majors": [
    "数学与应用数学",
    "信息与计算科学",
    "统计学",
    "应用统计学",
    "数据科学",
    "物理学",
    "应用物理学",
    "天文学",
    "化学",
    "应用化学",
    "化学生物学",
    "生物科学",
    "生物技术",
    "生物信息学",
    "生态学",
    "地理科学",
    "地理信息科学",
    "地质学",
    "大气科学",
    "海洋科学",
    "地球物理学",
    "心理学",
    "应用心理学",
    "计算机科学与技术",
    "软件工程",
    "人工智能",
    "数据科学与大数据技术",
    "网络空间安全",
    "信息安全",
    "物联网工程",
    "智能科学与技术",
    "电子信息工程",
    "通信工程",
    "电子科学与技术",
    "微电子科学与工程",
    "集成电路设计与集成系统",
    "光电信息科学与工程",
    "自动化",
    "机器人工程",
    "测控技术与仪器",
    "生物医学工程",
    "机械工程",
    "机械设计制造及其自动化",
    "车辆工程",
    "工业设计",
    "材料科学与工程",
    "高分子材料与工程",
    "新能源材料与器件",
    "能源与动力工程",
    "新能源科学与工程",
    "电气工程及其自动化",
    "土木工程",
    "建筑环境与能源应用工程",
    "给排水科学与工程",
    "建筑学",
    "城乡规划",
    "风景园林",
    "水利水电工程",
    "测绘工程",
    "环境工程",
    "环境科学",
    "化学工程与工艺",
    "制药工程",
    "生物工程",
    "食品科学与工程",
    "安全工程",
    "交通运输",
    "航空航天工程",
    "飞行器设计与工程",
    "船舶与海洋工程",
    "核工程与核技术",
    "农业工程",
    "遥感科学与技术",
    "经济学",
    "金融学",
    "金融工程",
    "国际经济与贸易",
    "财政学",
    "税收学",
    "会计学",
    "财务管理",
    "审计学",
    "工商管理",
    "市场营销",
    "人力资源管理",
    "物流管理",
    "电子商务",
    "信息管理与信息系统",
    "工程管理",
    "国际商务",
    "法学",
    "知识产权",
    "政治学与行政学",
    "国际政治",
    "社会学",
    "社会工作",
    "汉语言文学",
    "汉语国际教育",
    "英语",
    "日语",
    "德语",
    "法语",
    "俄语",
    "西班牙语",
    "翻译",
    "新闻学",
    "广播电视学",
    "广告学",
    "传播学",
    "历史学",
    "考古学",
    "哲学",
    "教育学",
    "学前教育",
    "小学教育",
    "体育教育",
    "图书情报与档案管理",
    "临床医学",
    "口腔医学",
    "麻醉学",
    "医学影像学",
    "预防医学",
    "中医学",
    "药学",
    "中药学",
    "护理学",
    "康复治疗学",
    "农学",
    "园艺",
    "植物保护",
    "动物科学",
    "动物医学",
    "林学",
    "水产养殖学",
    "食品质量与安全",
    "音乐学",
    "音乐表演",
    "舞蹈学",
    "表演",
    "戏剧影视文学",
    "广播电视编导",
    "播音与主持艺术",
    "动画",
    "美术学",
    "绘画",
    "视觉传达设计",
    "环境设计",
    "产品设计",
    "服装与服饰设计",
    "数字媒体艺术"
  ],
  "tiers": [
    "C9 / 顶尖 985",
    "985",
    "211 / 双一流",
    "普通一本",
    "二本",
    "专科 / 高职",
    "境外高校"
  ],
  "levels": [
    {
      "key": "low",
      "label": "基础薄弱 / 排名靠后",
      "hint": "专业课吃力、英语基础弱，排名在专业后半段"
    },
    {
      "key": "mid",
      "label": "中等 / 排名中游",
      "hint": "成绩不掉队但也不突出，排名大致在 20%-50%"
    },
    {
      "key": "high",
      "label": "优秀 / 专业前列",
      "hint": "成绩稳定在前 20%，有余力做科研竞赛"
    }
  ],
  "cet": [
    {
      "key": "none",
      "label": "还没考"
    },
    {
      "key": "fail",
      "label": "考了没过"
    },
    {
      "key": "lt500",
      "label": "已过（425-499）"
    },
    {
      "key": "gte500",
      "label": "已过（500+）"
    }
  ],
  "contests": [
    "数学建模",
    "蓝桥杯",
    "ACM/ICPC",
    "大学生创新创业",
    "Kaggle",
    "全国大学生数学竞赛",
    "计算机设计大赛",
    "挑战杯",
    "其他"
  ],
  "schedule": {
    "四六级": "四级建议大一上或大一下考掉，六级建议大二上或大二下过 500。",
    "保研材料": "简历/个人陈述/成绩单/排名证明/英语成绩，需在夏令营投递前（约 5 月）备齐。",
    "夏令营": "5-7 月投递、7-8 月参营；预推免 8-9 月；推免系统 9 月底填志愿。",
    "留学考试": "雅思/托福成绩有效期 2 年，大三上出分最合适；GRE 有效期 5 年，大二暑假考掉最划算。",
    "留学申请": "文书 9-10 月定稿，网申 11-12 月提交，多数项目 12 月-次年 1 月截止。",
    "考研": "大三下到暑假完成基础与强化轮，9 月启动政治，10-12 月真题模考，12 月下旬初试。",
    "就业": "大二暑假争取第一段实习，大三下 3-5 月投暑期实习，大四上 8-11 月秋招。",
    "考公": "大三下开始行测分模块突破，暑假限时套卷集训，大四上 10 月筛职位表、11 月底笔试。",
    "毕业": "毕业论文大四上开题、大四下中期与答辩；学分审核建议大四上完成。"
  },
  "resources": [
    {
      "id": "math-songhao-gaoshu",
      "name": "宋浩《高等数学》全程精讲",
      "path": [
        "数学",
        "高等数学"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=宋浩%20高等数学",
      "tags": [
        "数学",
        "高数",
        "保研",
        "考研",
        "基础",
        "大一",
        "绩点"
      ],
      "note": "零基础或上课听不懂时的第一顺位。每节 15-25 分钟，配他的板书笔记一起看；大一上跟课走，别攒到期末。"
    },
    {
      "id": "math-songhao-xiandai",
      "name": "宋浩《线性代数》全程精讲",
      "path": [
        "数学",
        "线性代数"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=宋浩%20线性代数",
      "tags": [
        "数学",
        "线代",
        "考研",
        "基础",
        "大一",
        "绩点"
      ],
      "note": "线代靠\"算\"不靠\"悟\"：看完一章立刻做课后题，把秩、特征值、二次型三块刷成肌肉记忆。"
    },
    {
      "id": "math-mit-1806",
      "name": "MIT 18.06 线性代数（Gilbert Strang）",
      "path": [
        "数学",
        "线性代数"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=MIT%2018.06%20线性代数",
      "tags": [
        "数学",
        "线代",
        "英文",
        "留学",
        "深造",
        "科研"
      ],
      "note": "想搞科研或出国的值得过一遍，顺便练英文听课。B 站有中英字幕搬运版。"
    },
    {
      "id": "math-3blue1brown",
      "name": "3Blue1Brown 线性代数的本质 / 微积分的本质",
      "path": [
        "数学",
        "线性代数"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=3Blue1Brown%20线性代数的本质",
      "tags": [
        "数学",
        "线代",
        "几何直观",
        "兴趣"
      ],
      "note": "用来建立几何直觉，不能替代刷题。看完一节再回头看课本定义，理解会突然通透。"
    },
    {
      "id": "math-songhao-gailv",
      "name": "宋浩《概率论与数理统计》全程精讲",
      "path": [
        "数学",
        "概率论与数理统计"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=宋浩%20概率论与数理统计",
      "tags": [
        "数学",
        "概率论",
        "考研",
        "基础",
        "大二",
        "绩点"
      ],
      "note": "大二上开课同步看。重点：分布函数、期望方差、大数定律、参数估计。"
    },
    {
      "id": "math-mcm-gailv",
      "name": "概率统计与建模应用（数模常用方法串讲）",
      "path": [
        "数学",
        "概率论与数理统计"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=数学建模%20常用算法%20概率统计",
      "tags": [
        "数学",
        "概率论",
        "数学建模",
        "竞赛"
      ],
      "note": "数学建模国赛/美赛最常用的就是评价类、预测类、优化类三类模型，先掌握这三类再扩展。"
    },
    {
      "id": "math-tangjiafeng-jichu",
      "name": "汤家凤 考研数学基础班（高数/线代/概率）",
      "path": [
        "数学",
        "考研数学"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=汤家凤%20考研数学%20基础班",
      "tags": [
        "数学",
        "考研",
        "基础",
        "大三"
      ],
      "note": "考研数学第一轮首选：讲得慢、抠定义，适合基础一般的同学。配套《1800 题》基础篇。"
    },
    {
      "id": "math-wuzhongxiang-qianghua",
      "name": "武忠祥 高数强化课",
      "path": [
        "数学",
        "考研数学"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=武忠祥%20高数强化",
      "tags": [
        "数学",
        "考研",
        "强化",
        "大三",
        "大四"
      ],
      "note": "第二轮强化用，重题型与方法论。配合《严选题》或《1000 题》强化篇。"
    },
    {
      "id": "math-yongle-video",
      "name": "李永乐 线代强化课",
      "path": [
        "数学",
        "考研数学"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=李永乐%20线性代数%20强化",
      "tags": [
        "数学",
        "考研",
        "线代",
        "强化",
        "大三"
      ],
      "note": "线代强化老牌口碑课，讲\"线代是一个整体\"的思路。"
    },
    {
      "id": "math-zhangyu-chongci",
      "name": "张宇 冲刺 / 真题课",
      "path": [
        "数学",
        "考研数学"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=张宇%20考研数学%20冲刺",
      "tags": [
        "数学",
        "考研",
        "冲刺",
        "大四"
      ],
      "note": "11-12 月配合真题卷使用：先模考再听讲解，别边听边做。"
    },
    {
      "id": "oj-kaoyan-math",
      "name": "考研数学历年真题（1987-今）+ 1000 题 / 1800 题",
      "path": [
        "数学",
        "考研数学"
      ],
      "plat": "题库",
      "type": "真题",
      "url": "https://search.bilibili.com/all?keyword=考研数学%20历年真题",
      "tags": [
        "数学",
        "考研",
        "真题",
        "刷题"
      ],
      "note": "近 15 年真题至少 2 遍：第一遍按章节、第二遍按套卷限时 3 小时。"
    },
    {
      "id": "en-senior-high-3500",
      "name": "高中 3500 词 / 四级词汇 速记",
      "path": [
        "英语",
        "词汇与语法"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=四级词汇%20速记%203500",
      "tags": [
        "英语",
        "词汇",
        "基础",
        "大一"
      ],
      "note": "基础薄弱的先用 2 周把高中 3500 词过一遍，再上四级词，否则听课全是生词。"
    },
    {
      "id": "en-liuxiaoyan-cet",
      "name": "刘晓艳 四六级 / 考研英语（语法长难句）",
      "path": [
        "英语",
        "词汇与语法"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=刘晓艳%20英语",
      "tags": [
        "英语",
        "四六级",
        "考研",
        "语法",
        "基础"
      ],
      "note": "语法和长难句讲得适合基础弱的同学；作文模板要自己改写，别直接背。"
    },
    {
      "id": "en-kaochong-cet4",
      "name": "考虫 / 新东方 四六级系统课",
      "path": [
        "英语",
        "四六级"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=四六级%20系统课",
      "tags": [
        "英语",
        "四六级",
        "保研",
        "就业"
      ],
      "note": "按\"听力-阅读-写作翻译\"三块拆开学。四级在大一上或下考掉，六级尽量大二上过。"
    },
    {
      "id": "oj-cet-past",
      "name": "四六级历年真题（近 10 套精做）",
      "path": [
        "英语",
        "四六级"
      ],
      "plat": "题库",
      "type": "真题",
      "url": "https://search.bilibili.com/all?keyword=四六级%20历年真题%20讲解",
      "tags": [
        "英语",
        "四六级",
        "真题",
        "刷题"
      ],
      "note": "精做 > 泛做：一套题拆成 3 天（听力/阅读/写作+复盘），错题要写出错因。"
    },
    {
      "id": "en-tangchi",
      "name": "唐迟 阅读的逻辑",
      "path": [
        "英语",
        "考研英语"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=唐迟%20阅读的逻辑",
      "tags": [
        "英语",
        "考研",
        "阅读"
      ],
      "note": "考研英语阅读的核心方法论：题干定位 + 选项比对。真题至少刷 3 遍。"
    },
    {
      "id": "oj-kaoyan-english",
      "name": "考研英语一/二 历年真题（2005-今）",
      "path": [
        "英语",
        "考研英语"
      ],
      "plat": "题库",
      "type": "真题",
      "url": "https://search.bilibili.com/all?keyword=考研英语%20历年真题",
      "tags": [
        "英语",
        "考研",
        "真题",
        "刷题"
      ],
      "note": "真题不要留到最后模考，要反复精读：每篇阅读做到\"无生词、无长难句\"。"
    },
    {
      "id": "en-ielts-simon",
      "name": "IELTS Simon / 雅思前考官写作口语",
      "path": [
        "英语",
        "雅思"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=IELTS%20Simon%20写作",
      "tags": [
        "英语",
        "雅思",
        "留学",
        "写作",
        "口语"
      ],
      "note": "写作 Task1/Task2 结构模板最实用；口语用当季题库（1/5/9 月换题）对着练。"
    },
    {
      "id": "en-kaomanfen-toefl",
      "name": "托福备考：考满分 / 无老师 体系课",
      "path": [
        "英语",
        "托福"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=托福%20备考%20系统课",
      "tags": [
        "英语",
        "托福",
        "留学",
        "美国"
      ],
      "note": "主申美国优先托福；先练听力（得听力者得托福），TPO 至少刷 30 套。"
    },
    {
      "id": "en-gre",
      "name": "GRE 备考：填空 / 阅读 / 数学 方法论",
      "path": [
        "英语",
        "GRE"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=GRE%20备考%20填空",
      "tags": [
        "英语",
        "GRE",
        "留学",
        "美国"
      ],
      "note": "申请美国理工科 PhD 基本必考。词汇量是门槛，3000 词背 5 遍以上再谈技巧。"
    },
    {
      "id": "en-zhihu-oral-shadowing",
      "name": "英语口语：影子跟读法（Shadowing）",
      "path": [
        "英语",
        "口语与面试"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=影子跟读%20英语口语%20训练",
      "tags": [
        "英语",
        "口语",
        "保研面试",
        "留学",
        "考研复试"
      ],
      "note": "保研面试英文自我介绍、留学面签、考研复试都要用。每天 10 分钟跟读，录下来对比。"
    },
    {
      "id": "cs-wangdao-ds",
      "name": "王道《数据结构》精讲",
      "path": [
        "计算机",
        "408 四门课",
        "数据结构"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=王道%20数据结构",
      "tags": [
        "计算机",
        "数据结构",
        "考研",
        "保研",
        "核心课",
        "绩点"
      ],
      "note": "配套王道单科书。每章课后选择题全做，算法题手写到纸上再敲代码。"
    },
    {
      "id": "cs-hnust-ds",
      "name": "青岛大学 王卓《数据结构与算法基础》",
      "path": [
        "计算机",
        "408 四门课",
        "数据结构"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=王卓%20数据结构",
      "tags": [
        "计算机",
        "数据结构",
        "基础"
      ],
      "note": "比王道更细、更适合零基础，课时长（约 100 讲），暑假刷完最划算。"
    },
    {
      "id": "cs-hitsz-os",
      "name": "哈工大 李治军《操作系统》",
      "path": [
        "计算机",
        "408 四门课",
        "操作系统"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=哈工大%20操作系统%20李治军",
      "tags": [
        "计算机",
        "操作系统",
        "核心课",
        "保研",
        "考研",
        "绩点"
      ],
      "note": "有配套 8 个实验（Linux 0.11），做过实验的人面试能讲出真东西。"
    },
    {
      "id": "cs-nju-pa",
      "name": "南京大学 PA《计算机系统基础》",
      "path": [
        "计算机",
        "408 四门课",
        "操作系统"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=南京大学%20计算机系统基础%20PA",
      "tags": [
        "计算机",
        "体系结构",
        "操作系统",
        "硬核",
        "保研",
        "深造"
      ],
      "note": "强度很大但性价比极高，做完 PA 对\"程序怎么跑起来\"的理解超过大部分人。"
    },
    {
      "id": "cs-hnust-net",
      "name": "湖科大教书匠《计算机网络》",
      "path": [
        "计算机",
        "408 四门课",
        "计算机网络"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=湖科大教书匠%20计算机网络",
      "tags": [
        "计算机",
        "计算机网络",
        "考研",
        "核心课",
        "绩点"
      ],
      "note": "计算机网络最受欢迎的国产课之一，讲得慢且清楚，适合第一轮。"
    },
    {
      "id": "cs-hit-net",
      "name": "哈工大 李全龙《计算机网络》",
      "path": [
        "计算机",
        "408 四门课",
        "计算机网络"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=哈工大%20计算机网络%20李全龙",
      "tags": [
        "计算机",
        "计算机网络",
        "核心课"
      ],
      "note": "更偏原理与体系，配合《自顶向下方法》教材看效果最好。"
    },
    {
      "id": "cs-wangdao-408",
      "name": "王道计算机考研 408 全套（数据结构/组成原理/操作系统/网络）",
      "path": [
        "计算机",
        "408 四门课",
        "综合"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=王道%20计算机%20408",
      "tags": [
        "计算机",
        "408",
        "考研",
        "保研",
        "核心课"
      ],
      "note": "408 保研机试/考研笔试通用。跨考生大二上就开始磨，第一轮只看数据结构+操作系统。"
    },
    {
      "id": "cs-408-map",
      "name": "计算机核心课地图（408 四门一体串讲）",
      "path": [
        "计算机",
        "408 四门课",
        "综合"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=408%20四门%20知识框架%20串讲",
      "tags": [
        "计算机",
        "408",
        "核心课",
        "面试",
        "保研"
      ],
      "note": "复习后期用它把四门课串成一张图：数据结构管数据怎么组织，OS 管资源怎么分配，网络管消息怎么传，组成原理管机器怎么执行。"
    },
    {
      "id": "oj-kaoyan-408",
      "name": "王道 408 单科书 + 历年真题（2009-今）",
      "path": [
        "计算机",
        "408 四门课",
        "综合"
      ],
      "plat": "题库",
      "type": "真题",
      "url": "https://search.bilibili.com/all?keyword=王道%20408%20真题",
      "tags": [
        "计算机",
        "408",
        "考研",
        "真题",
        "刷题"
      ],
      "note": "408 真题必须成套限时做，错题按知识点归类，不要只对答案。"
    },
    {
      "id": "cs-crash-c",
      "name": "C 语言入门：鹏哥 / 黑马程序员 C 语言",
      "path": [
        "计算机",
        "编程语言",
        "C 语言"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=C语言%20入门%20黑马",
      "tags": [
        "编程",
        "C语言",
        "基础",
        "大一",
        "计算机"
      ],
      "note": "大一上就啃完，指针和结构体必须自己敲一遍。这是后面所有专业课的地基。"
    },
    {
      "id": "cs-hou-java",
      "name": "黑马程序员 Java 全套（含 SSM / SpringBoot）",
      "path": [
        "计算机",
        "编程语言",
        "Java"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=黑马程序员%20Java",
      "tags": [
        "编程",
        "Java",
        "就业",
        "后端"
      ],
      "note": "就业路线后端方向主课。别只看不写：每看完一章就用它做个能跑的小项目。"
    },
    {
      "id": "cs-kuangshen-springboot",
      "name": "狂神说 Java / SpringBoot 实战",
      "path": [
        "计算机",
        "编程语言",
        "Java"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=狂神说%20SpringBoot",
      "tags": [
        "编程",
        "Java",
        "后端",
        "就业",
        "项目"
      ],
      "note": "用来快速搭出可演示的 Web 项目。简历上需要 1-2 个能讲清技术选型的项目。"
    },
    {
      "id": "cs-python-mosh",
      "name": "Python 入门：黑马程序员 / 莫烦 Python",
      "path": [
        "计算机",
        "编程语言",
        "Python"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=Python%20入门%20黑马程序员",
      "tags": [
        "编程",
        "Python",
        "基础",
        "数据",
        "AI",
        "科研"
      ],
      "note": "做科研、数据分析、AI 方向的通用工具。目标是能独立写完一个爬虫 + 分析脚本。"
    },
    {
      "id": "cs-cs50",
      "name": "哈佛 CS50 计算机科学导论",
      "path": [
        "计算机",
        "编程语言",
        "通识"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=CS50%20哈佛",
      "tags": [
        "计算机",
        "通识",
        "英文",
        "留学",
        "转码"
      ],
      "note": "非计算机专业但想转码或留学的同学，用它快速建立全貌，顺便练英文听力。"
    },
    {
      "id": "cs-dl-zhang",
      "name": "李沐《动手学深度学习》(d2l)",
      "path": [
        "计算机",
        "人工智能",
        "机器学习"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=李沐%20动手学深度学习",
      "tags": [
        "AI",
        "机器学习",
        "深度学习",
        "科研",
        "保研",
        "深造"
      ],
      "note": "AI 方向保研/科研入门标配。看视频 + 跑代码 + 做 Kaggle，别只看不跑。"
    },
    {
      "id": "cs-wu-enta",
      "name": "吴恩达 机器学习 / 深度学习专项",
      "path": [
        "计算机",
        "人工智能",
        "机器学习"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=吴恩达%20机器学习",
      "tags": [
        "AI",
        "机器学习",
        "深度学习",
        "科研",
        "留学"
      ],
      "note": "体系最完整、英文授课，写进文书或面试都能聊。配合 Coursera 作业更扎实。"
    },
    {
      "id": "res-paperswithcode",
      "name": "Papers with Code（论文 + 开源代码）",
      "path": [
        "计算机",
        "人工智能",
        "复现与竞赛"
      ],
      "plat": "工具",
      "type": "信息站",
      "url": "https://paperswithcode.com/",
      "tags": [
        "科研",
        "AI",
        "复现",
        "代码"
      ],
      "note": "想复现论文或找 baseline 必备。挑有官方代码的论文入门，复现成功率最高。"
    },
    {
      "id": "res-kaggle",
      "name": "Kaggle 数据科学竞赛",
      "path": [
        "计算机",
        "人工智能",
        "复现与竞赛"
      ],
      "plat": "工具",
      "type": "题集",
      "url": "https://www.kaggle.com/competitions",
      "tags": [
        "AI",
        "数据",
        "竞赛",
        "科研",
        "留学",
        "保研加分"
      ],
      "note": "没有科研经历时，一个 Kaggle 奖牌可以撑起简历里的\"项目经历\"。从 Playground 赛开始。"
    },
    {
      "id": "oj-leetcode",
      "name": "LeetCode 力扣（Hot 100 / 面试经典 150）",
      "path": [
        "计算机",
        "算法与刷题",
        "在线判题平台"
      ],
      "plat": "题库",
      "type": "题集",
      "url": "https://leetcode.cn/problemset/",
      "tags": [
        "算法",
        "刷题",
        "就业",
        "保研机试",
        "大厂"
      ],
      "note": "就业与保研机试主力。按标签刷：数组→链表→哈希→二叉树→DP，Hot100 至少过两遍。"
    },
    {
      "id": "oj-luogu",
      "name": "洛谷（题单 + 官方题解）",
      "path": [
        "计算机",
        "算法与刷题",
        "在线判题平台"
      ],
      "plat": "题库",
      "type": "题集",
      "url": "https://www.luogu.com.cn/problem/list",
      "tags": [
        "算法",
        "竞赛",
        "ACM",
        "蓝桥杯"
      ],
      "note": "竞赛入门首选。从「新手村」题单开始，按难度 普及- → 普及/提高- 递进。"
    },
    {
      "id": "oj-acwing",
      "name": "AcWing 算法基础课 + 蓝桥杯辅导课",
      "path": [
        "计算机",
        "算法与刷题",
        "课程"
      ],
      "plat": "题库",
      "type": "视频课",
      "url": "https://www.acwing.com/activity/",
      "tags": [
        "算法",
        "竞赛",
        "蓝桥杯",
        "ACM",
        "课"
      ],
      "note": "国内算法竞赛最系统的课程体系，配题单。蓝桥杯/ACM 集训队基本都刷这个。"
    },
    {
      "id": "cs-mit-6046",
      "name": "MIT 6.006 / 6.046 算法导论",
      "path": [
        "计算机",
        "算法与刷题",
        "课程"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=MIT%206.006%20算法",
      "tags": [
        "计算机",
        "算法",
        "英文",
        "保研",
        "深造"
      ],
      "note": "想冲顶级实验室或海外 PhD 的刷；普通保研用王道数据结构 + LeetCode 就够。"
    },
    {
      "id": "oj-codetop",
      "name": "CodeTop 企业题库（按公司 / 频率刷）",
      "path": [
        "计算机",
        "算法与刷题",
        "面试真题"
      ],
      "plat": "题库",
      "type": "题集",
      "url": "https://codetop.cc/home",
      "tags": [
        "算法",
        "刷题",
        "就业",
        "大厂",
        "面试"
      ],
      "note": "投递前两周用：按目标公司高频题定向补，性价比极高。"
    },
    {
      "id": "oj-nowcoder",
      "name": "牛客网：公司真题 + 笔试套卷 + 面经",
      "path": [
        "计算机",
        "算法与刷题",
        "面试真题"
      ],
      "plat": "题库",
      "type": "真题",
      "url": "https://www.nowcoder.com/exam/company",
      "tags": [
        "笔试",
        "面试",
        "就业",
        "大厂",
        "真题",
        "八股"
      ],
      "note": "大厂笔试/面试真题最全。秋招前把目标公司近 3 年套卷做完；面经要整理成自己的题库。"
    },
    {
      "id": "oj-nowcoder-summer",
      "name": "牛客网 保研夏令营 / 预推免 机试真题",
      "path": [
        "计算机",
        "算法与刷题",
        "面试真题"
      ],
      "plat": "题库",
      "type": "真题",
      "url": "https://www.nowcoder.com/exam/company",
      "tags": [
        "保研",
        "机试",
        "真题",
        "夏令营"
      ],
      "note": "5-7 月按目标院校搜对应真题。各校机试风格差别很大（ACM/IO/选择+编程），别盲目刷。"
    },
    {
      "id": "oj-patest",
      "name": "PAT 甲级 / 乙级（浙大）",
      "path": [
        "计算机",
        "算法与刷题",
        "面试真题"
      ],
      "plat": "题库",
      "type": "真题",
      "url": "https://pintia.cn/problem-sets",
      "tags": [
        "保研",
        "机试",
        "浙大",
        "真题"
      ],
      "note": "浙大系保研承认 PAT 成绩；也是很好的机试训练集。"
    },
    {
      "id": "res-mcm",
      "name": "全国大学生数学建模竞赛（国赛 9 月 / 美赛 2 月）",
      "path": [
        "竞赛",
        "数学建模"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://www.mcm.edu.cn/",
      "tags": [
        "竞赛",
        "数学建模",
        "保研加分"
      ],
      "note": "性价比最高的保研加分项之一：国赛 9 月、美赛 2 月。组队（建模+编程+写作）大二上就要定。"
    },
    {
      "id": "res-lanqiao",
      "name": "蓝桥杯全国软件大赛",
      "path": [
        "竞赛",
        "程序设计竞赛"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://dasai.lanqiao.cn/",
      "tags": [
        "竞赛",
        "蓝桥杯",
        "保研加分",
        "算法"
      ],
      "note": "省赛 4 月、国赛 6 月。比 ACM 容易出成绩，大二拿个省一/国奖对保研很实用。"
    },
    {
      "id": "res-icpc",
      "name": "ICPC / CCPC 赛事与训练",
      "path": [
        "竞赛",
        "程序设计竞赛"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://icpc.global/",
      "tags": [
        "竞赛",
        "ACM",
        "保研加分",
        "算法"
      ],
      "note": "含金量最高但投入极大。大二结束仍进不了校队主力，建议转投数学建模或大创。"
    },
    {
      "id": "res-dachuang",
      "name": "大学生创新创业训练计划（大创）",
      "path": [
        "竞赛",
        "创新创业"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://cxcy.upln.cn/",
      "tags": [
        "科研",
        "大创",
        "保研加分",
        "项目"
      ],
      "note": "大一末尾立项、大二做、大三结题，正好接上夏令营。找导师比找题目更重要。"
    },
    {
      "id": "res-scholar",
      "name": "Google Scholar（谷歌学术）",
      "path": [
        "科研",
        "文献检索"
      ],
      "plat": "工具",
      "type": "信息站",
      "url": "https://scholar.google.com/",
      "tags": [
        "科研",
        "文献",
        "保研",
        "留学"
      ],
      "note": "查文献、看引用数、追某个课题组的最新工作。用「被引用次数」判断论文分量。"
    },
    {
      "id": "res-arxiv",
      "name": "arXiv 预印本",
      "path": [
        "科研",
        "文献检索"
      ],
      "plat": "工具",
      "type": "信息站",
      "url": "https://arxiv.org/",
      "tags": [
        "科研",
        "文献",
        "AI",
        "留学"
      ],
      "note": "AI/物理/数学领域最新工作都在这。订每日 arXiv 邮件，坚持读 3 个月就有感觉。"
    },
    {
      "id": "res-connectedpapers",
      "name": "Connected Papers（文献关系图）",
      "path": [
        "科研",
        "文献检索"
      ],
      "plat": "工具",
      "type": "工具",
      "url": "https://www.connectedpapers.com/",
      "tags": [
        "科研",
        "文献",
        "工具"
      ],
      "note": "进新方向时用一张图看清脉络：哪篇是源头、哪篇是综述、哪些是近期热点。"
    },
    {
      "id": "res-zotero",
      "name": "Zotero（文献管理）",
      "path": [
        "科研",
        "工具与写作"
      ],
      "plat": "工具",
      "type": "工具",
      "url": "https://www.zotero.org/",
      "tags": [
        "科研",
        "文献",
        "工具",
        "留学"
      ],
      "note": "大二下就装上，配合浏览器插件一键抓取。写论文或文书时自动生成引用，省几十小时。"
    },
    {
      "id": "res-overleaf",
      "name": "Overleaf（在线 LaTeX 协作）",
      "path": [
        "科研",
        "工具与写作"
      ],
      "plat": "工具",
      "type": "工具",
      "url": "https://www.overleaf.com/",
      "tags": [
        "科研",
        "论文",
        "写作",
        "留学",
        "报告"
      ],
      "note": "写论文和课程报告用。套用期刊模板直接写，别用 Word 折磨自己。"
    },
    {
      "id": "info-tuimian-system",
      "name": "全国推免服务系统（研招网）",
      "path": [
        "升学",
        "保研",
        "官方系统"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://yz.chsi.com.cn/tm/",
      "tags": [
        "保研",
        "官方",
        "流程"
      ],
      "note": "9 月底填志愿的唯一官方入口。提前注册、核对学籍信息，别等到系统开放才想起来。"
    },
    {
      "id": "info-yanzhao",
      "name": "目标院校研究生院官网（历年夏令营 / 预推免通知）",
      "path": [
        "升学",
        "保研",
        "信息渠道"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://yz.chsi.com.cn/",
      "tags": [
        "保研",
        "夏令营",
        "信息",
        "关键"
      ],
      "note": "最重要且最容易被忽略：翻目标学院近 3 年的通知，看清\"入营门槛（GPA/排名/六级/科研）\"。"
    },
    {
      "id": "info-scut-grad",
      "name": "保研去向经验帖（知乎 / B 站 / 学长学姐）",
      "path": [
        "升学",
        "保研",
        "信息渠道"
      ],
      "plat": "社区",
      "type": "社区",
      "url": "https://www.zhihu.com/search?q=%E4%BF%9D%E7%A0%94%20%E7%BB%8F%E9%AA%8C%E5%B8%96",
      "tags": [
        "保研",
        "经验",
        "信息",
        "面试"
      ],
      "note": "直接私信直系学长学姐问\"我们学校这个排名大概能去哪\"，比任何攻略都准。"
    },
    {
      "id": "info-ielts-official",
      "name": "雅思官方（IELTS）报名与考位",
      "path": [
        "升学",
        "留学",
        "考试报名"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://ielts.neea.cn/",
      "tags": [
        "雅思",
        "留学",
        "考试",
        "报名"
      ],
      "note": "考位紧张，热门月份提前 2-3 个月报。成绩有效期 2 年，大三上考出来最合适。"
    },
    {
      "id": "info-toefl-official",
      "name": "托福官方（TOEFL）报名与考位",
      "path": [
        "升学",
        "留学",
        "考试报名"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://toefl.neea.cn/",
      "tags": [
        "托福",
        "留学",
        "考试",
        "报名"
      ],
      "note": "主申美国选托福。考前至少留出 3 个月准备期，别裸考浪费考位。"
    },
    {
      "id": "info-gre-official",
      "name": "GRE 官方（ETS）",
      "path": [
        "升学",
        "留学",
        "考试报名"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://www.ets.org/gre",
      "tags": [
        "GRE",
        "留学",
        "美国",
        "报名"
      ],
      "note": "理工科申 PhD 基本必考。成绩有效期 5 年，大二暑假考掉最划算。"
    },
    {
      "id": "res-1point3acres",
      "name": "一亩三分地（留学申请信息）",
      "path": [
        "升学",
        "留学",
        "选校与申请"
      ],
      "plat": "社区",
      "type": "社区",
      "url": "https://www.1point3acres.com/bbs/",
      "tags": [
        "留学",
        "申请",
        "信息",
        "文书",
        "选校"
      ],
      "note": "看往年录取汇报（GPA/语言/科研 → 录取结果），据此定位选校，比中介的表格真实。"
    },
    {
      "id": "res-csrankings",
      "name": "CS Rankings（计算机方向排名）",
      "path": [
        "升学",
        "留学",
        "选校与申请"
      ],
      "plat": "工具",
      "type": "信息站",
      "url": "https://csrankings.org/",
      "tags": [
        "留学",
        "选校",
        "科研",
        "计算机"
      ],
      "note": "按研究方向看学校实力，比综合排名更适合挑导师和实验室。"
    },
    {
      "id": "info-yz-chsi",
      "name": "中国研究生招生信息网（研招网）",
      "path": [
        "升学",
        "考研",
        "官方与信息"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "https://yz.chsi.com.cn/",
      "tags": [
        "考研",
        "保研",
        "官方",
        "信息"
      ],
      "note": "查招生简章、专业目录、报录比。10 月网上报名、12 月考试，时间点都在这里。"
    },
    {
      "id": "oj-kaoyan-politics",
      "name": "考研政治：肖秀荣 1000 题 / 肖四肖八 / 腿姐技巧班",
      "path": [
        "升学",
        "考研",
        "政治"
      ],
      "plat": "题库",
      "type": "题集",
      "url": "https://search.bilibili.com/all?keyword=考研政治%20肖秀荣%20腿姐",
      "tags": [
        "政治",
        "考研",
        "真题",
        "刷题"
      ],
      "note": "9 月启动足够。选择题靠 1000 题反复刷，大题背肖四，别太早开始。"
    },
    {
      "id": "job-bagu",
      "name": "JavaGuide / CS-Notes（面试八股体系）",
      "path": [
        "求职",
        "技术面试"
      ],
      "plat": "社区",
      "type": "资料",
      "url": "https://github.com/Snailclimb/JavaGuide",
      "tags": [
        "就业",
        "面试",
        "八股",
        "后端"
      ],
      "note": "八股不是背，是\"能讲出为什么\"。先做项目踩坑，再回头用八股把知识串起来。"
    },
    {
      "id": "job-project-ideas",
      "name": "项目实战：从 0 到 1 做一个完整项目（含部署）",
      "path": [
        "求职",
        "项目与简历"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=项目实战%20从零到一%20部署",
      "tags": [
        "就业",
        "项目",
        "简历",
        "保研"
      ],
      "note": "简历上\"项目\"的关键是：能讲清难点、取舍和你的贡献。部署上线 > 本地跑通。"
    },
    {
      "id": "job-shixiseng",
      "name": "实习僧 / BOSS 直聘 / 牛客内推（找实习）",
      "path": [
        "求职",
        "招聘渠道"
      ],
      "plat": "工具",
      "type": "信息站",
      "url": "https://www.shixiseng.com/",
      "tags": [
        "就业",
        "实习",
        "求职",
        "内推"
      ],
      "note": "日常实习是暑期实习的敲门砖。大二暑假尽量先有一段中小厂或实验室实习。"
    },
    {
      "id": "info-gwy",
      "name": "国家公务员局（国考公告与职位表）",
      "path": [
        "考公考编",
        "国考省考"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "http://www.scs.gov.cn/",
      "tags": [
        "考公",
        "官方",
        "信息",
        "职位表"
      ],
      "note": "10 月出公告与职位表，11 月底笔试。职位表要用 Excel 按专业/学历/基层经历筛。"
    },
    {
      "id": "info-xuandiao",
      "name": "各省选调生 / 省考公告汇总",
      "path": [
        "考公考编",
        "选调生"
      ],
      "plat": "官方",
      "type": "信息站",
      "url": "http://www.scs.gov.cn/",
      "tags": [
        "考公",
        "选调",
        "省考",
        "党员"
      ],
      "note": "选调生竞争小于国省考，且多要求党员或学生干部，而这两项只能提前两年铺。"
    },
    {
      "id": "info-fenbi",
      "name": "粉笔（行测题库 + 申论批改 + 网课）",
      "path": [
        "考公考编",
        "笔试与面试"
      ],
      "plat": "题库",
      "type": "题集",
      "url": "https://www.fenbi.com/",
      "tags": [
        "考公",
        "行测",
        "申论",
        "题库",
        "刷题"
      ],
      "note": "行测靠刷题量（5000 题起步）+ 错题本；申论每周至少手写 2 套并对照参考答案改。"
    },
    {
      "id": "info-banfutan",
      "name": "半月谈 / 学习强国（时政与申论素材）",
      "path": [
        "考公考编",
        "笔试与面试"
      ],
      "plat": "工具",
      "type": "信息站",
      "url": "http://www.banyuetan.org/",
      "tags": [
        "考公",
        "申论",
        "时政",
        "素材"
      ],
      "note": "每天 15 分钟积累规范表达和案例，申论大作文才有话说。"
    },
    {
      "id": "method-feynman",
      "name": "费曼学习法 / 主动回忆",
      "path": [
        "通用能力",
        "学习方法"
      ],
      "plat": "bilibili",
      "type": "视频课",
      "url": "https://search.bilibili.com/all?keyword=费曼学习法%20主动回忆",
      "tags": [
        "方法",
        "学习",
        "通用"
      ],
      "note": "每学完一章，合上书用自己的话讲一遍并录音。讲不出来的地方就是漏洞。"
    },
    {
      "id": "method-anki",
      "name": "Anki / 间隔重复（单词、知识点）",
      "path": [
        "通用能力",
        "学习方法"
      ],
      "plat": "工具",
      "type": "工具",
      "url": "https://apps.ankiweb.net/",
      "tags": [
        "方法",
        "记忆",
        "英语",
        "通用"
      ],
      "note": "适合单词、定义、公式。每天固定 20 分钟，胜过一次背 3 小时。"
    },
    {
      "id": "method-gpa-rule",
      "name": "绩点保卫战：选课与考核规则解读",
      "path": [
        "通用能力",
        "规则与规划"
      ],
      "plat": "官方",
      "type": "资料",
      "url": "https://search.bilibili.com/all?keyword=大学绩点%20选课%20攻略",
      "tags": [
        "方法",
        "绩点",
        "保研",
        "通用",
        "规则"
      ],
      "note": "先算清本校保研公式（加权均分？必修限选？竞赛加分细则？），再决定把时间投在哪里。"
    },
    {
      "id": "res-github",
      "name": "GitHub（学开源 + 攒提交记录）",
      "path": [
        "通用能力",
        "工具"
      ],
      "plat": "工具",
      "type": "社区",
      "url": "https://github.com/",
      "tags": [
        "编程",
        "项目",
        "就业",
        "科研",
        "留学"
      ],
      "note": "保研、留学、求职都会看你的 GitHub。把课程项目认真传上去，写好 README。"
    }
  ],
  "categories": [
    {
      "key": "math",
      "label": "数学"
    },
    {
      "key": "physics",
      "label": "物理"
    },
    {
      "key": "cs",
      "label": "程序设计 / 计算机"
    },
    {
      "key": "english",
      "label": "英语"
    },
    {
      "key": "major",
      "label": "专业核心课"
    },
    {
      "key": "major-elective",
      "label": "专业选修课"
    },
    {
      "key": "politics",
      "label": "思政"
    },
    {
      "key": "general",
      "label": "通识 / 人文"
    },
    {
      "key": "lab",
      "label": "实验 / 实践"
    },
    {
      "key": "pe",
      "label": "体育"
    },
    {
      "key": "kaoyan",
      "label": "考研科目"
    },
    {
      "key": "gongkao",
      "label": "考公科目"
    },
    {
      "key": "lang",
      "label": "语言考试（雅思/托福）"
    },
    {
      "key": "contest",
      "label": "竞赛 / 科研"
    },
    {
      "key": "other",
      "label": "其他"
    }
  ],
  "weights": {
    "baoyan": {
      "math": 0.9,
      "physics": 0.8,
      "cs": 0.85,
      "english": 0.9,
      "major": 1,
      "major-elective": 0.6,
      "politics": 0.3,
      "general": 0.3,
      "lab": 0.55,
      "pe": 0.25,
      "kaoyan": 0.1,
      "gongkao": 0.05,
      "lang": 0.2,
      "contest": 1,
      "other": 0.3
    },
    "abroad": {
      "math": 0.9,
      "physics": 0.8,
      "cs": 0.85,
      "english": 0.95,
      "major": 1,
      "major-elective": 0.65,
      "politics": 0.25,
      "general": 0.3,
      "lab": 0.55,
      "pe": 0.2,
      "kaoyan": 0.1,
      "gongkao": 0.05,
      "lang": 1,
      "contest": 0.9,
      "other": 0.3
    },
    "kaoyan": {
      "math": 1,
      "physics": 0.7,
      "cs": 0.8,
      "english": 1,
      "major": 0.85,
      "major-elective": 0.4,
      "politics": 0.85,
      "general": 0.1,
      "lab": 0.4,
      "pe": 0.15,
      "kaoyan": 1,
      "gongkao": 0.1,
      "lang": 0.3,
      "contest": 0.25,
      "other": 0.2
    },
    "job": {
      "math": 0.6,
      "physics": 0.5,
      "cs": 0.9,
      "english": 0.75,
      "major": 0.9,
      "major-elective": 0.55,
      "politics": 0.25,
      "general": 0.3,
      "lab": 0.6,
      "pe": 0.2,
      "kaoyan": 0.05,
      "gongkao": 0.2,
      "lang": 0.4,
      "contest": 0.7,
      "other": 0.35
    },
    "gongkao": {
      "math": 0.45,
      "physics": 0.45,
      "cs": 0.5,
      "english": 0.55,
      "major": 0.7,
      "major-elective": 0.4,
      "politics": 0.9,
      "general": 0.35,
      "lab": 0.35,
      "pe": 0.25,
      "kaoyan": 0.1,
      "gongkao": 1,
      "lang": 0.2,
      "contest": 0.3,
      "other": 0.3
    },
    "dual": {
      "math": 0.95,
      "physics": 0.8,
      "cs": 0.85,
      "english": 0.95,
      "major": 1,
      "major-elective": 0.6,
      "politics": 0.28,
      "general": 0.3,
      "lab": 0.55,
      "pe": 0.22,
      "kaoyan": 0.1,
      "gongkao": 0.05,
      "lang": 0.75,
      "contest": 0.95,
      "other": 0.3
    }
  },
  "termFactors": {
    "math": {
      "Y1F": 1,
      "Y1S": 1,
      "Y2F": 0.95,
      "Y2S": 0.9,
      "Y3F": 0.8,
      "Y3S": 0.7,
      "Y4F": 0.6,
      "Y4S": 0.5
    },
    "english": {
      "Y1F": 1,
      "Y1S": 1,
      "Y2F": 0.95,
      "Y2S": 0.9,
      "Y3F": 0.8,
      "Y3S": 0.7,
      "Y4F": 0.6,
      "Y4S": 0.5
    },
    "physics": {
      "Y1F": 0.95,
      "Y1S": 1,
      "Y2F": 0.95,
      "Y2S": 0.85,
      "Y3F": 0.7,
      "Y3S": 0.6,
      "Y4F": 0.5,
      "Y4S": 0.4
    },
    "cs": {
      "Y1F": 0.9,
      "Y1S": 0.95,
      "Y2F": 1,
      "Y2S": 1,
      "Y3F": 0.9,
      "Y3S": 0.8,
      "Y4F": 0.7,
      "Y4S": 0.6
    },
    "major": {
      "Y1F": 0.75,
      "Y1S": 0.85,
      "Y2F": 0.95,
      "Y2S": 1,
      "Y3F": 1,
      "Y3S": 1,
      "Y4F": 0.85,
      "Y4S": 0.7
    },
    "lab": {
      "Y2F": 0.8,
      "Y2S": 0.9,
      "Y3F": 1,
      "Y3S": 1,
      "Y4F": 0.9,
      "Y4S": 0.6
    }
  },
  "vacationFactors": {
    "math": 0.35,
    "physics": 0.3,
    "cs": 0.7,
    "english": 0.65,
    "major": 0.45,
    "major-elective": 0.3,
    "politics": 0.1,
    "general": 0.2,
    "lab": 0.85,
    "pe": 0.1,
    "kaoyan": 0.6,
    "gongkao": 0.4,
    "lang": 0.95,
    "contest": 1,
    "other": 0.3
  },
  "genericCourses": {
    "Y1F": [
      [
        "高等数学",
        "math",
        5
      ],
      [
        "大学英语（1）",
        "english",
        3
      ],
      [
        "程序设计基础",
        "cs",
        3
      ],
      [
        "思政（思想道德与法治）",
        "politics",
        3
      ],
      [
        "体育（1）",
        "pe",
        1
      ]
    ],
    "Y1S": [
      [
        "高等数学（下）",
        "math",
        5
      ],
      [
        "大学英语（2）",
        "english",
        3
      ],
      [
        "线性代数",
        "math",
        3
      ],
      [
        "大学物理（上）",
        "physics",
        4
      ],
      [
        "思政（近代史纲要）",
        "politics",
        3
      ]
    ],
    "Y2F": [
      [
        "概率论与数理统计",
        "math",
        3
      ],
      [
        "大学物理（下）",
        "physics",
        4
      ],
      [
        "数据结构",
        "cs",
        4
      ],
      [
        "专业核心课 A",
        "major",
        4
      ],
      [
        "思政（马原）",
        "politics",
        3
      ]
    ],
    "Y2S": [
      [
        "专业核心课 B",
        "major",
        4
      ],
      [
        "数字电路 / 模拟电路",
        "major",
        4
      ],
      [
        "算法设计与分析",
        "cs",
        3
      ],
      [
        "大学英语（3）",
        "english",
        2
      ],
      [
        "物理实验",
        "lab",
        2
      ]
    ],
    "Y3F": [
      [
        "专业核心课 C",
        "major",
        4
      ],
      [
        "专业核心课 D",
        "major",
        4
      ],
      [
        "专业选修课",
        "major-elective",
        3
      ],
      [
        "思政（毛概）",
        "politics",
        3
      ],
      [
        "专业实验 / 课程设计",
        "lab",
        3
      ]
    ],
    "Y3S": [
      [
        "专业核心课 E",
        "major",
        4
      ],
      [
        "专业选修课",
        "major-elective",
        3
      ],
      [
        "综合实践 / 课程设计",
        "lab",
        3
      ],
      [
        "英语（专业英语）",
        "english",
        2
      ]
    ],
    "Y4F": [
      [
        "毕业设计（开题）",
        "major",
        4
      ],
      [
        "专业选修课",
        "major-elective",
        3
      ],
      [
        "实习 / 实践",
        "lab",
        4
      ],
      [
        "就业 / 升学准备",
        "other",
        4
      ]
    ],
    "Y4S": [
      [
        "毕业设计（答辩）",
        "major",
        6
      ],
      [
        "毕业实习",
        "lab",
        4
      ],
      [
        "就业 / 升学准备",
        "other",
        4
      ]
    ]
  },
  "coursePresets": [
    {
      "pattern": "光电|电子科学|微电子|集成电路|电子信息|通信|自动化|测控|机器人",
      "bySem": {
        "Y1F": [
          [
            "高等数学 A（1）",
            "math",
            5
          ],
          [
            "大学英语（1）",
            "english",
            3
          ],
          [
            "C 语言程序设计",
            "cs",
            3
          ],
          [
            "思政（思想道德与法治）",
            "politics",
            3
          ],
          [
            "体育（1）",
            "pe",
            1
          ]
        ],
        "Y1S": [
          [
            "高等数学 A（2）",
            "math",
            5
          ],
          [
            "线性代数",
            "math",
            3
          ],
          [
            "大学物理 A（1）",
            "physics",
            4
          ],
          [
            "大学英语（2）",
            "english",
            3
          ],
          [
            "思政（近代史纲要）",
            "politics",
            3
          ]
        ],
        "Y2F": [
          [
            "大学物理 A（2）",
            "physics",
            4
          ],
          [
            "概率论与数理统计",
            "math",
            3
          ],
          [
            "电路分析",
            "major",
            4
          ],
          [
            "工程光学",
            "major",
            4
          ],
          [
            "思政（马原）",
            "politics",
            3
          ]
        ],
        "Y2S": [
          [
            "模拟电子技术",
            "major",
            4
          ],
          [
            "数字电子技术",
            "major",
            4
          ],
          [
            "信号与系统",
            "major",
            4
          ],
          [
            "物理实验（2）",
            "lab",
            2
          ],
          [
            "大学英语（3）",
            "english",
            2
          ]
        ],
        "Y3F": [
          [
            "应用光学",
            "major",
            4
          ],
          [
            "光电子技术",
            "major",
            4
          ],
          [
            "电磁场与电磁波",
            "major",
            3
          ],
          [
            "单片机 / 嵌入式",
            "cs",
            3
          ],
          [
            "思政（毛概）",
            "politics",
            3
          ]
        ],
        "Y3S": [
          [
            "光电检测技术",
            "major",
            4
          ],
          [
            "激光原理与技术",
            "major",
            3
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "专业综合实验",
            "lab",
            3
          ]
        ],
        "Y4F": [
          [
            "毕业设计（开题）",
            "major",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "生产实习",
            "lab",
            4
          ],
          [
            "升学 / 就业准备",
            "other",
            4
          ]
        ],
        "Y4S": [
          [
            "毕业设计（答辩）",
            "major",
            6
          ],
          [
            "毕业实习",
            "lab",
            4
          ],
          [
            "升学 / 就业准备",
            "other",
            4
          ]
        ]
      }
    },
    {
      "pattern": "计算机|软件|人工智能|数据科学|网络空间|信息安全|物联网|智能科学",
      "bySem": {
        "Y1F": [
          [
            "高等数学（1）",
            "math",
            5
          ],
          [
            "程序设计基础（C/C++）",
            "cs",
            4
          ],
          [
            "大学英语（1）",
            "english",
            3
          ],
          [
            "思政（思想道德与法治）",
            "politics",
            3
          ],
          [
            "体育（1）",
            "pe",
            1
          ]
        ],
        "Y1S": [
          [
            "高等数学（2）",
            "math",
            5
          ],
          [
            "线性代数",
            "math",
            3
          ],
          [
            "离散数学",
            "math",
            3
          ],
          [
            "面向对象程序设计",
            "cs",
            4
          ],
          [
            "大学英语（2）",
            "english",
            3
          ]
        ],
        "Y2F": [
          [
            "数据结构",
            "cs",
            4
          ],
          [
            "概率论与数理统计",
            "math",
            3
          ],
          [
            "计算机组成原理",
            "cs",
            4
          ],
          [
            "大学物理（上）",
            "physics",
            4
          ],
          [
            "思政（马原）",
            "politics",
            3
          ]
        ],
        "Y2S": [
          [
            "算法设计与分析",
            "cs",
            3
          ],
          [
            "操作系统",
            "cs",
            4
          ],
          [
            "数据库系统",
            "cs",
            4
          ],
          [
            "计算机网络",
            "cs",
            4
          ],
          [
            "大学英语（3）",
            "english",
            2
          ]
        ],
        "Y3F": [
          [
            "软件工程",
            "major",
            3
          ],
          [
            "编译原理",
            "cs",
            4
          ],
          [
            "机器学习",
            "major",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "思政（毛概）",
            "politics",
            3
          ]
        ],
        "Y3S": [
          [
            "深度学习 / 人工智能",
            "major",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "课程设计 / 项目实践",
            "lab",
            4
          ],
          [
            "专业英语",
            "english",
            2
          ]
        ],
        "Y4F": [
          [
            "毕业设计（开题）",
            "major",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "实习",
            "lab",
            4
          ],
          [
            "秋招 / 升学准备",
            "other",
            4
          ]
        ],
        "Y4S": [
          [
            "毕业设计（答辩）",
            "major",
            6
          ],
          [
            "毕业实习",
            "lab",
            4
          ],
          [
            "春招 / 升学准备",
            "other",
            4
          ]
        ]
      }
    },
    {
      "pattern": "数学|统计|数据",
      "bySem": {
        "Y1F": [
          [
            "数学分析（1）",
            "math",
            6
          ],
          [
            "高等代数（1）",
            "math",
            5
          ],
          [
            "大学英语（1）",
            "english",
            3
          ],
          [
            "思政（思想道德与法治）",
            "politics",
            3
          ],
          [
            "体育（1）",
            "pe",
            1
          ]
        ],
        "Y1S": [
          [
            "数学分析（2）",
            "math",
            6
          ],
          [
            "高等代数（2）",
            "math",
            5
          ],
          [
            "解析几何",
            "math",
            3
          ],
          [
            "大学英语（2）",
            "english",
            3
          ],
          [
            "思政（近代史纲要）",
            "politics",
            3
          ]
        ],
        "Y2F": [
          [
            "数学分析（3）",
            "math",
            6
          ],
          [
            "常微分方程",
            "math",
            3
          ],
          [
            "概率论",
            "math",
            4
          ],
          [
            "程序设计（Python）",
            "cs",
            3
          ],
          [
            "思政（马原）",
            "politics",
            3
          ]
        ],
        "Y2S": [
          [
            "数理统计",
            "math",
            4
          ],
          [
            "复变函数",
            "math",
            3
          ],
          [
            "抽象代数 / 近世代数",
            "math",
            4
          ],
          [
            "数值分析",
            "math",
            3
          ],
          [
            "大学物理（上）",
            "physics",
            3
          ]
        ],
        "Y3F": [
          [
            "实变函数",
            "math",
            5
          ],
          [
            "泛函分析",
            "math",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "思政（毛概）",
            "politics",
            3
          ]
        ],
        "Y3S": [
          [
            "微分几何 / 拓扑",
            "math",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "数学建模 / 实践",
            "lab",
            3
          ],
          [
            "专业英语",
            "english",
            2
          ]
        ],
        "Y4F": [
          [
            "毕业设计（开题）",
            "major",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "教育实习 / 实践",
            "lab",
            4
          ],
          [
            "升学 / 就业准备",
            "other",
            4
          ]
        ],
        "Y4S": [
          [
            "毕业设计（答辩）",
            "major",
            6
          ],
          [
            "毕业实习",
            "lab",
            4
          ],
          [
            "升学 / 就业准备",
            "other",
            4
          ]
        ]
      }
    },
    {
      "pattern": "临床|口腔|麻醉|影像|预防|中医|药学|护理|康复",
      "bySem": {
        "Y1F": [
          [
            "系统解剖学",
            "major",
            5
          ],
          [
            "医用高等数学",
            "math",
            4
          ],
          [
            "大学英语（1）",
            "english",
            3
          ],
          [
            "思政（思想道德与法治）",
            "politics",
            3
          ],
          [
            "体育（1）",
            "pe",
            1
          ]
        ],
        "Y1S": [
          [
            "组织学与胚胎学",
            "major",
            4
          ],
          [
            "生理学",
            "major",
            5
          ],
          [
            "医用化学",
            "major",
            3
          ],
          [
            "大学英语（2）",
            "english",
            3
          ],
          [
            "思政（近代史纲要）",
            "politics",
            3
          ]
        ],
        "Y2F": [
          [
            "生物化学",
            "major",
            5
          ],
          [
            "医学免疫学",
            "major",
            3
          ],
          [
            "医学微生物学",
            "major",
            3
          ],
          [
            "医学统计学",
            "math",
            3
          ],
          [
            "思政（马原）",
            "politics",
            3
          ]
        ],
        "Y2S": [
          [
            "病理学",
            "major",
            5
          ],
          [
            "药理学",
            "major",
            4
          ],
          [
            "病理生理学",
            "major",
            3
          ],
          [
            "机能实验学",
            "lab",
            3
          ],
          [
            "大学英语（3）",
            "english",
            2
          ]
        ],
        "Y3F": [
          [
            "诊断学",
            "major",
            5
          ],
          [
            "内科学",
            "major",
            5
          ],
          [
            "外科学",
            "major",
            5
          ],
          [
            "思政（毛概）",
            "politics",
            3
          ]
        ],
        "Y3S": [
          [
            "内科学（续）",
            "major",
            5
          ],
          [
            "儿科学",
            "major",
            3
          ],
          [
            "妇产科学",
            "major",
            3
          ],
          [
            "临床见习",
            "lab",
            5
          ]
        ],
        "Y4F": [
          [
            "临床实习（内科）",
            "lab",
            8
          ],
          [
            "临床实习（外科）",
            "lab",
            8
          ],
          [
            "升学 / 就业准备",
            "other",
            4
          ]
        ],
        "Y4S": [
          [
            "临床实习（续）",
            "lab",
            8
          ],
          [
            "毕业考试 / 论文",
            "major",
            5
          ]
        ]
      }
    },
    {
      "pattern": "经济|金融|会计|财务|审计|工商|市场营销|人力资源|物流|电子商务|国际贸易|财政|税收|商务",
      "bySem": {
        "Y1F": [
          [
            "高等数学（经管类）",
            "math",
            5
          ],
          [
            "微观经济学",
            "major",
            4
          ],
          [
            "大学英语（1）",
            "english",
            3
          ],
          [
            "思政（思想道德与法治）",
            "politics",
            3
          ],
          [
            "体育（1）",
            "pe",
            1
          ]
        ],
        "Y1S": [
          [
            "线性代数",
            "math",
            3
          ],
          [
            "宏观经济学",
            "major",
            4
          ],
          [
            "概率论与数理统计",
            "math",
            3
          ],
          [
            "会计学原理",
            "major",
            4
          ],
          [
            "大学英语（2）",
            "english",
            3
          ]
        ],
        "Y2F": [
          [
            "统计学",
            "math",
            3
          ],
          [
            "中级财务会计",
            "major",
            4
          ],
          [
            "管理学原理",
            "major",
            3
          ],
          [
            "货币金融学",
            "major",
            3
          ],
          [
            "思政（马原）",
            "politics",
            3
          ]
        ],
        "Y2S": [
          [
            "计量经济学",
            "major",
            4
          ],
          [
            "财务管理",
            "major",
            4
          ],
          [
            "市场营销",
            "major",
            3
          ],
          [
            "Python 数据分析",
            "cs",
            3
          ],
          [
            "大学英语（3）",
            "english",
            2
          ]
        ],
        "Y3F": [
          [
            "证券投资学",
            "major",
            3
          ],
          [
            "审计学",
            "major",
            3
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "思政（毛概）",
            "politics",
            3
          ]
        ],
        "Y3S": [
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "商业数据分析",
            "cs",
            3
          ],
          [
            "专业实习",
            "lab",
            4
          ],
          [
            "专业英语",
            "english",
            2
          ]
        ],
        "Y4F": [
          [
            "毕业论文（开题）",
            "major",
            4
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "毕业实习",
            "lab",
            5
          ],
          [
            "秋招 / 升学准备",
            "other",
            5
          ]
        ],
        "Y4S": [
          [
            "毕业论文（答辩）",
            "major",
            6
          ],
          [
            "毕业实习（续）",
            "lab",
            4
          ],
          [
            "春招 / 升学准备",
            "other",
            4
          ]
        ]
      }
    },
    {
      "pattern": "汉语言|汉语国际|新闻|广播电视|广告|传播|历史|考古|哲学|教育|外语|英语|日语|德语|法语|俄语|翻译",
      "bySem": {
        "Y1F": [
          [
            "现代汉语",
            "major",
            4
          ],
          [
            "中国古代文学",
            "major",
            4
          ],
          [
            "大学英语（1）",
            "english",
            3
          ],
          [
            "思政（思想道德与法治）",
            "politics",
            3
          ],
          [
            "体育（1）",
            "pe",
            1
          ]
        ],
        "Y1S": [
          [
            "中国现当代文学",
            "major",
            4
          ],
          [
            "古代汉语",
            "major",
            4
          ],
          [
            "文学概论",
            "major",
            3
          ],
          [
            "大学英语（2）",
            "english",
            3
          ],
          [
            "思政（近代史纲要）",
            "politics",
            3
          ]
        ],
        "Y2F": [
          [
            "外国文学",
            "major",
            3
          ],
          [
            "语言学概论",
            "major",
            3
          ],
          [
            "写作学",
            "major",
            3
          ],
          [
            "逻辑学",
            "general",
            2
          ],
          [
            "思政（马原）",
            "politics",
            3
          ]
        ],
        "Y2S": [
          [
            "中国文学批评史",
            "major",
            3
          ],
          [
            "美学原理",
            "major",
            3
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "大学英语（3）",
            "english",
            2
          ]
        ],
        "Y3F": [
          [
            "专业选修课",
            "major-elective",
            4
          ],
          [
            "文献学 / 研究方法",
            "major",
            3
          ],
          [
            "思政（毛概）",
            "politics",
            3
          ],
          [
            "学术写作",
            "english",
            2
          ]
        ],
        "Y3S": [
          [
            "专业选修课",
            "major-elective",
            4
          ],
          [
            "毕业论文选题与文献综述",
            "major",
            3
          ],
          [
            "教育实习 / 专业实践",
            "lab",
            4
          ]
        ],
        "Y4F": [
          [
            "毕业论文（开题）",
            "major",
            5
          ],
          [
            "专业选修课",
            "major-elective",
            3
          ],
          [
            "毕业实习",
            "lab",
            5
          ]
        ],
        "Y4S": [
          [
            "毕业论文（答辩）",
            "major",
            6
          ],
          [
            "毕业实习（续）",
            "lab",
            4
          ],
          [
            "升学 / 就业准备",
            "other",
            4
          ]
        ]
      }
    }
  ],
  "demo": {
    "profile": {
      "name": "示例同学",
      "schoolMode": "tier",
      "schoolTier": "211 / 双一流",
      "schoolName": "示例大学",
      "major": "软件工程",
      "grade": "Y2S",
      "level": "high",
      "routes": [
        "baoyan"
      ],
      "hours": 25,
      "gpa": "3.72 / 4.0",
      "rank": "前 8%",
      "cet4": "gte500",
      "cet6": "lt500",
      "lab": "yes",
      "contests": [
        "数学建模",
        "蓝桥杯"
      ],
      "note": "演示档案：对机器学习与数学建模感兴趣，希望兼顾专业成绩和项目实践。"
    },
    "plan": {
      "source": "ai",
      "generatedAt": "2026-10-18T00:00:00.000Z",
      "model": "deepseek-chat（示例数据，非真实调用）",
      "provider": "deepseek",
      "profile": {
        "name": "示例同学",
        "schoolMode": "tier",
        "schoolTier": "211 / 双一流",
        "schoolName": "示例大学",
        "major": "软件工程",
        "grade": "Y2S",
        "level": "high",
        "routes": [
          "baoyan"
        ],
        "hours": 25,
        "gpa": "3.72 / 4.0",
        "rank": "前 8%",
        "cet4": "gte500",
        "cet6": "lt500",
        "lab": "yes",
        "contests": [
          "数学建模",
          "蓝桥杯"
        ],
        "note": "演示档案：对机器学习与数学建模感兴趣，希望兼顾专业成绩和项目实践。"
      },
      "routesLabel": "保研（推免）",
      "levelLabel": "优秀 / 专业前列",
      "summary": "目标：保研（推免） ｜ 起点：大二下 ｜ 覆盖 11 个学习期 ｜ 每周可投入 25 小时",
      "warnings": [],
      "semesters": [
        {
          "key": "Y1F",
          "label": "大一上",
          "theme": "把绩点和英语的地基打牢",
          "isVacation": false,
          "months": "9 月-次年 1 月",
          "goals": [
            "高数、线代期末均达 85 分以上，为后续机器学习打底",
            "四级 500 分以上",
            "C 语言能独立写出 500 行以上的程序"
          ],
          "milestones": [
            "期末加权均分进入专业前 20%",
            "四级成绩单到手"
          ],
          "tasks": [
            {
              "id": "Y1F-0",
              "name": "高等数学系统跟学",
              "cat": "数学",
              "hours": 6,
              "why": "绩点是保研的第一道门槛，高数又是学分最重、最容易拉开差距的一门。",
              "resources": [
                "math-songhao-gaoshu",
                "math-yongle-video"
              ]
            },
            {
              "id": "Y1F-1",
              "name": "线性代数提前学",
              "cat": "数学",
              "hours": 3,
              "why": "线代是后面机器学习全部公式的语言，大一学扎实，大二能省下大量返工时间。",
              "resources": [
                "math-songhao-xiandai",
                "math-3blue1brown"
              ]
            },
            {
              "id": "Y1F-2",
              "name": "四级词汇与真题",
              "cat": "英语",
              "hours": 4,
              "why": "四级越早过高分越好，后面才有余量冲六级和科研。",
              "resources": [
                "en-liuxiaoyan-cet",
                "en-kaochong-cet4",
                "oj-cet-past"
              ]
            },
            {
              "id": "Y1F-3",
              "name": "C 语言与程序设计基础",
              "cat": "计算机",
              "hours": 5,
              "why": "C 是理解内存与指针的最短路径，也是后续数据结构课的基础。",
              "resources": [
                "cs-crash-c",
                "cs-hnust-ds"
              ]
            },
            {
              "id": "Y1F-4",
              "name": "大学学习方法调整",
              "cat": "通用能力",
              "hours": 2,
              "why": "大学靠自学，先把\"怎么学\"这件事本身学会。",
              "resources": [
                "method-feynman",
                "method-anki"
              ]
            }
          ],
          "risk": [
            "高数若期中掉队，务必在期末前补上，不要拖到大二",
            "别把时间全花在刷视频上，每章必须动手做题"
          ],
          "cut": "暂不担任社团主要负责人，只保留一个兴趣类社团。",
          "planned": 20,
          "droppedResources": []
        },
        {
          "key": "Y1S",
          "label": "大一下",
          "theme": "数据结构入门与编程手感",
          "isVacation": false,
          "months": "2 月-7 月",
          "goals": [
            "数据结构期末 90 分以上",
            "洛谷/LeetCode 累计独立完成 200 题",
            "六级过线"
          ],
          "milestones": [
            "能独立实现链表、栈、队列、二叉树、图的基本操作",
            "完成 200 道算法题并整理错题本"
          ],
          "tasks": [
            {
              "id": "Y1S-0",
              "name": "数据结构系统学习",
              "cat": "计算机",
              "hours": 7,
              "why": "这是计算机专业最核心的一门基础课，也是保研面试和考研 408 的必考内容。",
              "resources": [
                "cs-wangdao-ds",
                "cs-hnust-ds"
              ]
            },
            {
              "id": "Y1S-1",
              "name": "算法题从零起步",
              "cat": "计算机",
              "hours": 5,
              "why": "刷题不是为了刷数量，而是把课上的数据结构真正用起来。",
              "resources": [
                "oj-luogu",
                "oj-acwing"
              ]
            },
            {
              "id": "Y1S-2",
              "name": "六级词汇与听力",
              "cat": "英语",
              "hours": 4,
              "why": "六级是保研夏令营的常见门槛，越早过越主动。",
              "resources": [
                "en-tangchi",
                "en-zhihu-oral-shadowing"
              ]
            },
            {
              "id": "Y1S-3",
              "name": "概率论与数理统计",
              "cat": "数学",
              "hours": 4,
              "why": "机器学习的另一块数学基础，和线代同等重要。",
              "resources": [
                "math-songhao-gailv"
              ]
            },
            {
              "id": "Y1S-4",
              "name": "Python 快速上手",
              "cat": "计算机",
              "hours": 3,
              "why": "后续做数据处理和机器学习实验都要用它。",
              "resources": [
                "cs-python-mosh",
                "cs-cs50"
              ]
            }
          ],
          "risk": [
            "刷题容易出现\"看得懂、写不出\"，必须闭卷手写一遍",
            "六级若这次没过，大二上要立刻再考一次"
          ],
          "cut": "把算法竞赛训练压到最低，只保证课程与刷题，不追竞赛名次。",
          "planned": 23,
          "droppedResources": []
        },
        {
          "key": "Y1SU",
          "label": "大一暑假",
          "theme": "暑假：把机器学习的第一块砖砌上",
          "isVacation": true,
          "months": "7 月-8 月",
          "goals": [
            "学完机器学习基础课并完成 3 个课后项目",
            "完成一次完整的 Kaggle 入门赛提交",
            "开学前把大二上的专业课预习一遍"
          ],
          "milestones": [
            "Kaggle 有一个能写进简历的提交记录",
            "能独立完成数据清洗、特征处理、模型训练、评估的完整流程"
          ],
          "tasks": [
            {
              "id": "Y1SU-0",
              "name": "机器学习入门课",
              "cat": "人工智能",
              "hours": 8,
              "why": "本科课程往往不覆盖机器学习，这一块必须自己补，否则大三进实验室会很吃力。",
              "resources": [
                "cs-wu-enta",
                "cs-dl-zhang"
              ]
            },
            {
              "id": "Y1SU-1",
              "name": "动手做 Kaggle 入门赛",
              "cat": "人工智能",
              "hours": 6,
              "why": "只看课不动手等于没学，Kaggle 是最低成本的实战场地。",
              "resources": [
                "res-kaggle",
                "res-paperswithcode"
              ]
            },
            {
              "id": "Y1SU-2",
              "name": "数据科学工具链",
              "cat": "计算机",
              "hours": 4,
              "why": "pandas / numpy / matplotlib 是后续所有实验的日常工具。",
              "resources": [
                "cs-python-mosh"
              ]
            },
            {
              "id": "Y1SU-3",
              "name": "大二上专业课预习",
              "cat": "通用能力",
              "hours": 3,
              "why": "提前预习能让学期中腾出时间做科研，而不是被作业追着跑。",
              "resources": [
                "method-anki"
              ]
            }
          ],
          "risk": [
            "暑假最容易松散，建议固定每天上午的学习时段",
            "不要一上来就啃深度学习，先把经典机器学习吃透"
          ],
          "cut": "放弃纯旅游式长假安排，只留一周完全不学习。",
          "planned": 21,
          "droppedResources": []
        },
        {
          "key": "Y2F",
          "label": "大二上",
          "theme": "专业课拉分 + 科研起步",
          "isVacation": false,
          "months": "9 月-次年 1 月",
          "goals": [
            "计算机组成、操作系统期末均 88 分以上",
            "进入实验室参与一个真实课题",
            "美赛完成一次完整参赛"
          ],
          "milestones": [
            "在实验室完成一次完整的数据实验并留下代码",
            "美赛提交论文"
          ],
          "tasks": [
            {
              "id": "Y2F-0",
              "name": "计算机组成原理",
              "cat": "计算机",
              "hours": 6,
              "why": "408 四门之一，也是理解程序如何真正跑起来的关键。",
              "resources": [
                "cs-wangdao-408",
                "cs-408-map"
              ]
            },
            {
              "id": "Y2F-1",
              "name": "操作系统",
              "cat": "计算机",
              "hours": 6,
              "why": "同样是 408 核心课，且保研面试高频提问。",
              "resources": [
                "cs-hitsz-os",
                "cs-nju-pa"
              ]
            },
            {
              "id": "Y2F-2",
              "name": "进实验室做科研训练",
              "cat": "科研",
              "hours": 5,
              "why": "保研看的是\"有没有真的做过研究\"，而不是\"上过什么课\"。",
              "resources": [
                "res-scholar",
                "res-arxiv",
                "res-zotero"
              ]
            },
            {
              "id": "Y2F-3",
              "name": "数学建模美赛准备",
              "cat": "竞赛",
              "hours": 4,
              "why": "数模是性价比最高的团队竞赛，获奖可以直接进保研加分。",
              "resources": [
                "res-mcm",
                "math-mcm-gailv"
              ]
            },
            {
              "id": "Y2F-4",
              "name": "六级刷到 500+",
              "cat": "英语",
              "hours": 2,
              "why": "部分夏令营明确要求六级 500 分以上。",
              "resources": [
                "en-tangchi"
              ]
            }
          ],
          "risk": [
            "实验室和课程容易顾此失彼，务必先保住绩点",
            "美赛在寒假，注意和期末复习的时间冲突"
          ],
          "cut": "不再参加与专业无关的文体活动，社团只保留最低参与度。",
          "planned": 23,
          "droppedResources": []
        },
        {
          "key": "Y2S",
          "label": "大二下",
          "theme": "数学补强 + 竞赛出成果",
          "isVacation": false,
          "months": "2 月-7 月",
          "goals": [
            "概率论、线性代数达到能推导机器学习公式的程度",
            "数模国赛拿到省级以上奖项",
            "LeetCode 累计 400 题"
          ],
          "milestones": [
            "能独立推导线性回归与逻辑回归的完整过程",
            "数模获奖证书到手",
            "LeetCode 中等题能稳定通过"
          ],
          "tasks": [
            {
              "id": "Y2S-0",
              "name": "机器学习数学基础强化",
              "cat": "数学",
              "hours": 6,
              "why": "没有数学支撑的调包会在面试中一问就穿。",
              "resources": [
                "math-wuzhongxiang-qianghua",
                "math-3blue1brown"
              ]
            },
            {
              "id": "Y2S-1",
              "name": "数学建模国赛集训",
              "cat": "竞赛",
              "hours": 6,
              "why": "国赛奖项是保研加分里最硬的一项，且准备周期集中、性价比高。",
              "resources": [
                "res-mcm",
                "math-mcm-gailv"
              ]
            },
            {
              "id": "Y2S-2",
              "name": "算法题进阶训练",
              "cat": "计算机",
              "hours": 5,
              "why": "大三夏令营笔试与面试都考算法，现在开始积累最从容。",
              "resources": [
                "oj-leetcode",
                "oj-acwing"
              ]
            },
            {
              "id": "Y2S-3",
              "name": "计算机网络",
              "cat": "计算机",
              "hours": 5,
              "why": "408 最后一门核心课，尽早清掉。",
              "resources": [
                "cs-hnust-net",
                "cs-hit-net"
              ]
            },
            {
              "id": "Y2S-4",
              "name": "科研：读论文与复现",
              "cat": "科研",
              "hours": 3,
              "why": "从复现一篇经典论文开始，学会读论文的方法。",
              "resources": [
                "res-paperswithcode",
                "res-connectedpapers"
              ]
            }
          ],
          "risk": [
            "数模集训会挤占大量时间，需提前和课程作业错峰",
            "不要为了刷题数量牺牲理解深度"
          ],
          "cut": "放弃蓝桥杯等个人赛，集中资源打数模。",
          "planned": 25,
          "droppedResources": []
        },
        {
          "key": "Y2SU",
          "label": "大二暑假",
          "theme": "暑假：科研产出与深度学习",
          "isVacation": true,
          "months": "7 月-8 月",
          "goals": [
            "在实验室完成一个可展示的完整项目",
            "学完深度学习基础并复现一篇论文",
            "确定 5 所目标院校并整理其夏令营要求"
          ],
          "milestones": [
            "项目代码整理进 GitHub 并有清晰 README",
            "论文复现跑通并记录实验结论",
            "目标院校清单与门槛表格完成"
          ],
          "tasks": [
            {
              "id": "Y2SU-0",
              "name": "深度学习系统学习",
              "cat": "人工智能",
              "hours": 8,
              "why": "确定要做机器学习方向，这个暑假是补齐深度学习的最后窗口。",
              "resources": [
                "cs-dl-zhang",
                "cs-mit-6046"
              ]
            },
            {
              "id": "Y2SU-1",
              "name": "论文复现实验",
              "cat": "科研",
              "hours": 6,
              "why": "复现是证明\"能动手\"的最直接证据，也是面试的主要谈资。",
              "resources": [
                "res-paperswithcode",
                "res-kaggle"
              ]
            },
            {
              "id": "Y2SU-2",
              "name": "GitHub 项目整理",
              "cat": "求职",
              "hours": 4,
              "why": "简历上一个能点开看的项目，比十行描述都有用。",
              "resources": [
                "res-github",
                "job-project-ideas"
              ]
            },
            {
              "id": "Y2SU-3",
              "name": "目标院校调研",
              "cat": "升学",
              "hours": 4,
              "why": "保研是信息战，越早把门槛摸清，准备越有针对性。",
              "resources": [
                "info-yanzhao",
                "res-csrankings",
                "info-tuimian-system"
              ]
            }
          ],
          "risk": [
            "暑假容易同时开太多线，务必保证科研这条主线",
            "目标院校要分梯度，不要只盯顶尖"
          ],
          "cut": "不参加与方向无关的实习，把整块时间留给科研。",
          "planned": 22,
          "droppedResources": []
        },
        {
          "key": "Y3F",
          "label": "大三上",
          "theme": "守住绩点 + 科研冲刺 + 夏令营材料",
          "isVacation": false,
          "months": "9 月-次年 1 月",
          "goals": [
            "本学期绩点不掉出前 10%",
            "完成一篇论文初稿或完整技术报告",
            "夏令营所需材料全部准备就绪"
          ],
          "milestones": [
            "绩点排名稳定在安全区间",
            "有一份可提交的科研成果",
            "简历、个人陈述、推荐信初稿完成"
          ],
          "tasks": [
            {
              "id": "Y3F-0",
              "name": "专业课绩点保卫战",
              "cat": "通用能力",
              "hours": 6,
              "why": "大三成绩仍计入保研排名，一门课失手可能直接掉出资格线。",
              "resources": [
                "method-gpa-rule"
              ]
            },
            {
              "id": "Y3F-1",
              "name": "科研推进与论文撰写",
              "cat": "科研",
              "hours": 7,
              "why": "保研面试最看重的是\"你具体做了什么\"，需要一份能讲清楚的成果。",
              "resources": [
                "res-overleaf",
                "res-zotero",
                "res-arxiv"
              ]
            },
            {
              "id": "Y3F-2",
              "name": "夏令营材料准备",
              "cat": "升学",
              "hours": 5,
              "why": "材料是硬门槛，早准备才能在开放申请时第一时间投递。",
              "resources": [
                "info-tuimian-system",
                "info-yanzhao"
              ]
            },
            {
              "id": "Y3F-3",
              "name": "算法题保持手感",
              "cat": "计算机",
              "hours": 3,
              "why": "夏令营笔试随时可能考，不能断。",
              "resources": [
                "oj-leetcode",
                "oj-codetop"
              ]
            },
            {
              "id": "Y3F-4",
              "name": "英语口语与面试表达",
              "cat": "英语",
              "hours": 2,
              "why": "很多夏令营有英文面试环节，需要提前练。",
              "resources": [
                "en-zhihu-oral-shadowing"
              ]
            }
          ],
          "risk": [
            "材料准备和科研容易同时压到 12 月，务必提前启动",
            "不要因为忙就断掉刷题，手感恢复很慢"
          ],
          "cut": "停止一切新的竞赛报名，把所有课余时间给科研和材料。",
          "planned": 23,
          "droppedResources": []
        },
        {
          "key": "Y3S",
          "label": "大三下",
          "theme": "夏令营申请与笔试面试",
          "isVacation": false,
          "months": "2 月-7 月",
          "goals": [
            "完成 8-10 所院校的夏令营申请",
            "通过至少 3 个夏令营的笔试",
            "拿到至少 1 个优秀营员"
          ],
          "milestones": [
            "申请全部提交且无遗漏",
            "收到入营通知",
            "拿到优营资格"
          ],
          "tasks": [
            {
              "id": "Y3S-0",
              "name": "夏令营网申与材料投递",
              "cat": "升学",
              "hours": 6,
              "why": "这是一年里最关键的一段时间，错过窗口就只能走预推免。",
              "resources": [
                "info-tuimian-system",
                "oj-nowcoder-summer"
              ]
            },
            {
              "id": "Y3S-1",
              "name": "笔试刷题冲刺",
              "cat": "计算机",
              "hours": 6,
              "why": "夏令营笔试以算法与专业课为主，需要集中刷真题。",
              "resources": [
                "oj-nowcoder",
                "oj-codetop",
                "oj-patest"
              ]
            },
            {
              "id": "Y3S-2",
              "name": "面试模拟与项目讲述",
              "cat": "升学",
              "hours": 5,
              "why": "面试考的是能不能把自己的项目讲明白，必须反复练。",
              "resources": [
                "job-bagu",
                "oj-nowcoder"
              ]
            },
            {
              "id": "Y3S-3",
              "name": "绩点不低于前 10%",
              "cat": "通用能力",
              "hours": 4,
              "why": "最后一个计入排名的学期，不能松懈。",
              "resources": [
                "method-gpa-rule"
              ]
            },
            {
              "id": "Y3S-4",
              "name": "导师联系与信息收集",
              "cat": "科研",
              "hours": 3,
              "why": "提前联系导师能显著提高录取概率，但要注意分寸与礼貌。",
              "resources": [
                "res-scholar",
                "res-1point3acres"
              ]
            }
          ],
          "risk": [
            "各校时间可能撞车，需要提前排优先级",
            "面试被拒很正常，不要因一次失败影响后续状态"
          ],
          "cut": "暂停实验室新任务，只维持已有工作的收尾。",
          "planned": 24,
          "droppedResources": []
        },
        {
          "key": "Y3SU",
          "label": "大三暑假",
          "theme": "暑假：全力冲刺优营",
          "isVacation": true,
          "months": "7 月-8 月",
          "goals": [
            "参加 3-5 个夏令营并争取优营",
            "算法面试题达到稳定通过水平",
            "准备一个 15 分钟的项目讲解"
          ],
          "milestones": [
            "至少拿到 1 个优营",
            "能不看稿讲清自己的项目",
            "确定最终志愿顺序"
          ],
          "tasks": [
            {
              "id": "Y3SU-0",
              "name": "夏令营集中参营",
              "cat": "升学",
              "hours": 10,
              "why": "这是决定保研结果的暑假，一切安排都为它让路。",
              "resources": [
                "oj-nowcoder-summer",
                "info-tuimian-system"
              ]
            },
            {
              "id": "Y3SU-1",
              "name": "算法面试突击",
              "cat": "计算机",
              "hours": 6,
              "why": "机试往往是第一道筛子，直接决定能否进面试。",
              "resources": [
                "oj-codetop",
                "oj-leetcode"
              ]
            },
            {
              "id": "Y3SU-2",
              "name": "项目答辩演练",
              "cat": "升学",
              "hours": 4,
              "why": "把项目讲成故事：为什么做、怎么做的、结果如何、学到什么。",
              "resources": [
                "job-bagu"
              ]
            },
            {
              "id": "Y3SU-3",
              "name": "预推免与保底方案",
              "cat": "升学",
              "hours": 3,
              "why": "夏令营不理想还有预推免，要提前准备而不是临时慌乱。",
              "resources": [
                "info-yanzhao",
                "res-1point3acres"
              ]
            }
          ],
          "risk": [
            "连续参营非常消耗体力和心态，注意休息",
            "拿到优营后仍需确认是否需要在系统上填报"
          ],
          "cut": "这个暑假不做任何与保研无关的事。",
          "planned": 23,
          "droppedResources": []
        },
        {
          "key": "Y4F",
          "label": "大四上",
          "theme": "推免系统填报与收尾",
          "isVacation": false,
          "months": "9 月-次年 1 月",
          "goals": [
            "完成推免系统填报并被录取",
            "确认导师与研究方向",
            "完成毕业设计开题"
          ],
          "milestones": [
            "推免系统显示拟录取",
            "导师确认接收",
            "开题通过"
          ],
          "tasks": [
            {
              "id": "Y4F-0",
              "name": "推免系统填报",
              "cat": "升学",
              "hours": 5,
              "why": "这是整个保研流程的最后一关，时间窗口很短，必须盯紧。",
              "resources": [
                "info-tuimian-system",
                "info-yanzhao"
              ]
            },
            {
              "id": "Y4F-1",
              "name": "导师沟通与方向确认",
              "cat": "科研",
              "hours": 4,
              "why": "提前确定方向，大四就能直接进入研究状态。",
              "resources": [
                "res-scholar"
              ]
            },
            {
              "id": "Y4F-2",
              "name": "毕业设计开题",
              "cat": "科研",
              "hours": 5,
              "why": "尽量让毕设和研究生方向衔接，避免重复劳动。",
              "resources": [
                "res-overleaf",
                "res-zotero"
              ]
            },
            {
              "id": "Y4F-3",
              "name": "补强工程能力",
              "cat": "计算机",
              "hours": 4,
              "why": "研究生阶段要写大量代码，工程能力是硬通货。",
              "resources": [
                "cs-kuangshen-springboot",
                "res-github"
              ]
            }
          ],
          "risk": [
            "推免系统填报有严格时间限制，务必设提醒",
            "不要在录取后完全躺平，大四上的绩点仍可能影响毕业"
          ],
          "cut": "不再参加任何新的竞赛与实习。",
          "planned": 18,
          "droppedResources": []
        },
        {
          "key": "Y4S",
          "label": "大四下",
          "theme": "毕业与衔接研究生",
          "isVacation": false,
          "months": "2 月-6 月",
          "goals": [
            "顺利通过毕业答辩",
            "完成研究生方向的前置学习",
            "保持绩点不掉档"
          ],
          "milestones": [
            "毕业论文通过",
            "能独立读懂本方向 3 篇代表性论文"
          ],
          "tasks": [
            {
              "id": "Y4S-0",
              "name": "毕业论文与答辩",
              "cat": "科研",
              "hours": 8,
              "why": "毕设是本科阶段的最后一份成果，做扎实可以作为研究生的起点。",
              "resources": [
                "res-overleaf",
                "res-zotero"
              ]
            },
            {
              "id": "Y4S-1",
              "name": "研究生方向前置学习",
              "cat": "人工智能",
              "hours": 6,
              "why": "提前进入状态，研究生开学能省下 2-3 个月的适应期。",
              "resources": [
                "res-arxiv",
                "cs-dl-zhang"
              ]
            },
            {
              "id": "Y4S-2",
              "name": "代码与工具能力保持",
              "cat": "计算机",
              "hours": 3,
              "why": "持续写代码，别让手感退化。",
              "resources": [
                "res-github"
              ]
            },
            {
              "id": "Y4S-3",
              "name": "绩点收尾",
              "cat": "通用能力",
              "hours": 2,
              "why": "最后一学期，确保毕业资格没有任何风险。",
              "resources": []
            }
          ],
          "risk": [
            "毕设和研究生预习容易冲突，以毕设为先",
            "注意毕业学分与必修课是否修满"
          ],
          "cut": "不再接新的兼职与实习，专注毕业。",
          "planned": 19,
          "droppedResources": []
        }
      ],
      "failedCount": 0,
      "errors": []
    },
    "done": {
      "Y1F-0": true,
      "Y1F-2": true,
      "Y1F-4": true,
      "Y1S-1": true,
      "Y1S-2": true
    },
    "chat": [
      {
        "role": "user",
        "content": "我现在大二下，数学基础一般，还来得及做机器学习方向吗？"
      },
      {
        "role": "ai",
        "content": "来得及，但需要按顺序补，不能跳步。\n\n**你现在的缺口**\n- 线性代数与概率论的熟练度\n- 编程工具链（pandas / numpy）\n- 一次完整的建模或复现经历\n\n**建议的补法（按顺序）**\n1. 先把线代和概率论过一遍，重点在\"能推导\"而不是\"能背诵\"\n2. 用 2-3 周把 numpy / pandas 练熟，做出一个能跑通的小实验\n3. 找个入门赛或复现任务完整走一遍流程\n\n你档案里写了数模国赛省二，这说明你已经有过把数学用起来解决问题的经历，起步点其实比你自己以为的高。真正要补的是\"工程落地\"这一环。\n\n建议把这条放进大二下的任务里，每周固定 6 小时，不要等到暑假。"
      },
      {
        "role": "user",
        "content": "保研面试最容易被问什么？"
      },
      {
        "role": "ai",
        "content": "按被问到的频率排，大概是这几类：\n\n**1. 你做过什么（最高频）**\n面试官通常顺着简历问，会一路追到细节：为什么用这个方法、换一个行不行、数据量多大、失败过什么。**讲不清楚的项目等于没做。**\n\n**2. 专业课基础**\n操作系统、计算机网络、数据结构里最经典的那几个问题反复出现，比如进程与线程的区别、TCP 三次握手为什么不是两次。\n\n**3. 数学与算法**\n取决于你报的方向。做机器学习方向会问线代和概率，也会让你现场推一个简单模型。\n\n**4. 为什么选我们学校 / 这个方向**\n这题筛的是\"你是不是海投\"。\n\n按你现在的规划，大三上那份技术报告和大三下的项目答辩演练，就是为第 1 类问题准备的。建议从现在开始维护一个\"项目讲述稿\"，把每个项目的动机、方法、结果、反思写成一段话。"
      }
    ],
    "tab": "plan",
    "resPath": [],
    "resQuery": "",
    "resOpen": {},
    "openSems": {
      "Y2S": true,
      "Y2SU": true
    },
    "theme": null
  }
};
