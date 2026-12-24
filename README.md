# 范连璟的个人网站 · 一个人的内心房间

静态站点，大部分纯手写；本机实时后端有三处：环游（trip-agent · 8766 · 额度）、AI 乐曲生成器（ai-piano · 8781，站内 music/）、范连璟的声音（GPT-SoVITS · 9880，站内 voice.html）；统一网关/隧道说明见 _services/README.md。

- 入口：index.html（33 个顶层页面，含 travel/index.html 环游工作台、travel/demo.html 一句话体验、yiyu-garden/index.html 一隅花园；另有 28 个站内站点、2 座游戏馆 100 款、17 个试玩场实验、4 个实时现场页、36 本书的站内试读、20 条散作、声音/乐曲/换装三个模块）
- 十一个入口：我 / 履历 / 画册 / 拾趣 / 项目 / 创意 / 写作 / 故事 / 图寻 / 环游 / 联系（原「玩」改名环游）
- 外观：5 个色系 × 12 色 = 60 套颜色，10 种风格，右上角小太阳里换
- 照片：9804 张（640px 网页版）在 assets/photos-web/
- 画册：9804 张照片（三张一组，相册 / 照片墙 / 按颜色）+ 108 幅克利夫兰美术馆开放版权画作（三幅一组、每幅配小记）
- 项目：10 个主题仓库 / 57 个子项目（projects.html，同步自公开 project-gallery；仓库当前私有）；**57 个现在全部能当场体验**——40 个独立网页 / 游戏 / 回放 + 17 个试玩场动手实验，每张项目卡左下角都有站内入口，不用登录 GitHub
- 板块：拾趣 = 13 件能当场玩的小玩具（一隅花园从旧项目整站迁入；一盆花与幼稚园已从原「玩」并入；补上明信片、色彩考古入口）；项目 = 做出来的 57 个；创意 = 还没做的 14 个想法；写作 = 全部书（每个只归一个板块）
- 试玩层：lab.html（项目试玩场 17 个小实验）、more.html（散作 21 条，其中 13 条能打开）、arcade/index.html（迷你游戏博物馆 51 款 + 鲸鱼游戏集 49 款）、sites/（28 个原仓库静态站，含 8 个 meta-web-narratives、11 个 web-archives、2 个 story-games、无声星 / 沉钟镇 / 雾港 / 复兴城邦等）；每页带返回项目总表的胶囊
- 散作：陶艺工坊、环雀 R-1、歼星舰数字孪生、蜂窝计算器、乒乓球报告、五十星图、Travel 决策看板、发动机数字展厅、每日摄影策展样板展、野果志、实验室安全互动海报、11 款小游戏合集（more.html）；数据在 _tools/more-data.json，可 `node _tools/build-more.mjs` 重生
- 第二轮现场页（me/live/）：dream.html 梦境日记解析器（真输入→35 象征/12 情绪→续写/插画提示）；civilization.html 多智能体文明模拟器（真在浏览器跑，种子可复现，地图/曲线/事件流，非回放）；diary.html AutoDiary 现场（时间线/事实清单/三风格日记/存档）；pulse.html 中医电子把脉交互试验台（10 个真实场景 + 自定义滑杆→波形→八维/标签/趋势，含非医疗声明）
- 写作试读：writing.html 36 本（12 番茄 + 12 潘宫原作 + 12 续写）每本有「✦ 试读」按钮与纸页阅读层，每篇 3,500–3,950 个汉字；数据 writing-previews.js 494KB 懒加载；修了「镜淵書」旧链接 ID
- 声音：voice.html（范连璟的声音）：≤80 字、4 种语气（平静/轻松/低落/生气）、语速 0.9–1.1；GPT-SoVITS pan-e15 + pan_e8，现场合成 WAV 可播可下；3 段预生成样本；AI 合成声明。后端 _services/（9880 TTS / 8781 乐曲 / 8780 网关 / Tunnelmole），公网地址在 js/services.js，启动说明 _services/README.md
- 乐曲：music/index.html（在线版，4.5MB）：钢琴曲 / 电音 / 爵士 / 疗愈（瓦尔干口弦·蒙古呼麦·颂钵），实时后端 + 规则规划器（未配 LLM 也能生成）；API base 由 js/services.js → window.AI_PIANO_API_BASE 注入
- 换装：dressup/index.html（洛克王国 · 换装工作室）：8 类 + 套装共 2,374 件素材（WebP 13.4MB），衣橱搜索/缩略图/拖拽/缩放/旋转/图层/随机/背景/撤销/导出 2400×1800 PNG；原 Python Tkinter 项目的浏览器重写
- 织色底纹（Tessera 试水）：js/tessera-bg.js + css/tessera-bg.css 由 main.js 在 .backdrop 内动态挂载，默认 weave-soft；设置面板新增「织色底纹」开关（现 16 项）；颜色随当前色板实时重画；只作背景画上方的次级纹理，不占布局/不拦指针
- 本次按主人要求 **不公开 C919 相关内容**（散作页已撤下）；C919 / 12_4test 等 Abaqus 资料仍只留本地
- 审美准备：新装前端/艺术 skills：frontend-design, canvas-design, algorithmic-art, web-design-guidelines（+ 原 web-craft, web-visual-qa）；审美诊断与灵感在 docs/美学诊断与灵感-2026-12-24.md；第二轮报告 docs/第二轮升级-2026-12-24.md
- 故事：300 颗星的星图（抽一颗 = 流星在星海盘桓后落在某颗上）+ 300 个题目流动短行 + 并入本页的「一个人的索引」（54 词条 / 7 类）；图寻：528 道题 / 147 座城市
- 写作：12 本番茄小说（封面流转）、司徒平安原作 12 册（翻页）、续写 12 册（扇形牌堆）、5 项写作工程（书脊）
- 联系：首页 13 个挖空图标（微信 / Telegram / WhatsApp / X / Instagram / TikTok / 抖音 / 小红书 / B 站 / 微博 / GitHub / 邮箱 / 手机）
- 一隅花园：yiyu-garden/（原 l2uv9zyt.qwenwork.host 的电子养花手记整站迁入；11 花 × 10 盆、四园景、花册/经验等级、天气/水分/养分/光照/病虫害，localStorage 存档；独立暖色手账风，带返回拾趣胶囊）
- 环游：小组 Trip Agent 完整 UI（travel/index.html + demo.html）；访客额度由本机 8766 的 quota.py 强制：2 次/日（北京时间 12:00 刷新）、3 次/滚动 7 天、5 次/滚动 30 天；只计 AI 生成/修改，示例/地图/天气不扣；设备号 + HMAC(IP+UA) 双计数；全站熔断 120/350/800；超出 429。后端经 Tunnelmole 隧道，靠本机开机 + _trip-deploy/watchdog.ps1 守护（隧道换地址会自动提交更新 travel/config.js）
- 年表：按 Y 打开 2004 到现在的六段；首页有「在场证明」一行小字
- 开场：只在本次会话第一次进首页时播一次；index.html?intro=1 可重看
- 音乐：WebAudio 实时合成，10 首，无音频文件
- 隐藏页：room.html / letter.html / codex.html / train.html / capsule.html

1100px 照片母版只在本地 me/assets/photos/，不进仓库。