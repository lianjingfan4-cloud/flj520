# 范连璟的个人网站 · 一个人的内心房间

静态站点，大部分纯手写；本机实时后端有三处：环游（trip-agent · 8766 · 额度）、AI 乐曲生成器（ai-piano · 8781，站内 music/）、范连璟的声音（GPT-SoVITS · 9880，站内 voice.html）；统一网关/隧道说明见 _services/README.md。

- 入口：index.html（**34 个顶层页面**，含 travel/index.html 环游工作台、travel/demo.html 一句话体验、yiyu-garden/index.html 一隅花园、visits.html 私人访册；另有 28 个站内站点、2 座游戏馆 100 款、17 个试玩场实验、4 个实时现场页、36 本书的站内试读、20 条散作、声音/乐曲/换装三个模块）
- 十二个入口：我 / 履历 / 画册 / 拾趣 / 项目 / 创意 / 写作 / 故事 / 图寻 / 环游 / 联系 / 访册（私人；原「玩」改名环游；联系后新增两字模块「访册」）
- 外观：5 个色系 × 12 色 = 60 套颜色，10 种风格，右上角小太阳里换
- 照片：9804 张（640px 网页版）在 assets/photos-web/
- 画册：9804 张照片（三张一组，相册 / 照片墙 / 按颜色）+ 108 幅克利夫兰美术馆开放版权画作（三幅一组、每幅配小记）
- 项目：10 个主题仓库 / 57 个子项目（projects.html，**树状分支**：根 → 10 枝 → 57 叶，点击左树只看这一枝；每个项目卡只保留一个站内入口，不用登录 GitHub；源码仓库当前私有，页面明写「源码私有」，不再挂 404 的 GitHub 链接）；**57 个全部能当场体验**（40 个独立页/游戏/回放 + 17 个试玩场实验）
- 板块：拾趣 = **19 张同款大卡片**——新六件排最前（游戏厅 → 散作 → 试玩场 → 声音 → 乐曲 → 换装），旧 13 件顺延 NO.07–19；每张卡右半有隐约灰度小客人（公版经典动画、开源吉祥物、OpenMoji、换装间小洛克混编；`assets/cutouts/work-01..19.webp` + `assets/guests/`）；散作 20 / 试玩场 17 / 项目 57 / 创意 14 的**每一张卡**也有（`js/card-guests.js` + `css/card-guests.css`），无底部 band、无跨模块分支条。项目 = 57 个（树）；创意 = 14 个念头（`details` 原地展开，两枝）；写作 = 全部书
- 试玩层：lab.html（项目试玩场 17 个小实验）、more.html（散作 20 条：16 条能打开 + 4 条留存说明）、arcade/index.html（迷你游戏博物馆 51 款 + 鲸鱼游戏集 49 款）、sites/（28 个原仓库静态站）；每页带返回项目总表的胶囊
- 散作：陶艺工坊、环雀 R-1、歼星舰数字孪生、蜂窝计算器、乒乓球报告、五十星图、Travel 决策看板、发动机数字展厅、每日摄影策展样板展、野果志、实验室安全互动海报、11 款小游戏合集（more.html）；数据在 _tools/more-data.json，可 `node _tools/build-more.mjs` 重生
- 第二轮现场页（me/live/）：dream.html 梦境日记解析器（真输入→35 象征/12 情绪→续写/插画提示）；civilization.html 多智能体文明模拟器（真在浏览器跑，种子可复现，地图/曲线/事件流，非回放）；diary.html AutoDiary 现场（时间线/事实清单/三风格日记/存档）；pulse.html 中医电子把脉交互试验台（10 个真实场景 + 自定义滑杆→波形→八维/标签/趋势，含非医疗声明）
- 写作试读：writing.html 36 本（12 番茄 + 12 潘宫原作 + 12 续写）每本有「✦ 试读」按钮与纸页阅读层，每篇 3,500–3,950 个汉字；数据 writing-previews.js 494KB 懒加载；修了「镜淵書」旧链接 ID
- 声音：voice.html（范连璟的声音）：≤80 字、4 种语气（平静/轻松/低落/生气）、语速 0.9–1.1；GPT-SoVITS pan-e15 + pan_e8，现场合成 WAV 可播可下；3 段预生成样本；AI 合成声明。后端 _services/（9880 TTS / 8781 乐曲 / 8780 网关 / Tunnelmole），公网地址在 js/services.js，启动说明 _services/README.md
- 乐曲：music/index.html（在线版，4.5MB）：钢琴曲 / 电音 / 爵士 / 疗愈（瓦尔干口弦·蒙古呼麦·颂钵），实时后端 + 规则规划器（未配 LLM 也能生成）；API base 由 js/services.js → window.AI_PIANO_API_BASE 注入
- 换装：dressup/index.html（洛克王国 · 换装工作室）：8 类 + 套装共 2,374 件素材（WebP 13.4MB），衣橱搜索/缩略图/拖拽/缩放/旋转/图层/随机/背景/撤销/导出 2400×1800 PNG；原 Python Tkinter 项目的浏览器重写
- 织色底纹（Tessera 试水）：js/tessera-bg.js + css/tessera-bg.css 由 main.js 在 .backdrop 内动态挂载，默认 weave-soft；设置面板新增「织色底纹」开关（现 16 项）；颜色随当前色板实时重画；只作背景画上方的次级纹理，不占布局/不拦指针
- 本次按主人要求 **不公开 C919 相关内容**（散作页已撤下）；C919 / 12_4test 等 Abaqus 资料仍只留本地
- 审美准备：新装前端/艺术 skills：frontend-design, canvas-design, algorithmic-art, web-design-guidelines（+ 原 web-craft, web-visual-qa）；审美诊断与灵感在 docs/美学诊断与灵感-2026-12-24.md；第二轮报告 docs/第二轮升级-2026-12-24.md
- **第三轮/第四轮（2026-12-25）多声部文案**：12 种新文风 + 原稿，右上角太阳旁的「文」按钮切换：文艺 / 散文 / 硬汉 / 鲁迅 / 老舍 / 诗意古风 / 商周上古 / 先秦屈原 / 洛克精灵 / 赛博机器 / 深夜电台 / 极简留白。覆盖 27 页 **347 个文案块**（242 core + 105 extra）；**12 声部全部 347/347 全量**（第四轮补齐 105 extra）。**性能改造**：`copy-deck.js` 从 717KB 拆成 **基础 deck（159KB，默认文艺内嵌）+ 11 个按声部懒加载分片 `js/copy-voices/*.js`（各约 50–60KB）**；两个 copy 脚本改为 `async`（不挡 DOMContentLoaded；engine 等 `copy-deck-ready` 事件）；`_copy/inventory.json`、`_copy/styles/*.json`、`js/copy-engine.js`、`css/copy.css`；默认「文艺」；每种文风连字体一起换；「原稿」一键还原；英文模式自动还原原文。`_tools/copy-inventory|build-copy-deck|check-copy|install-copy-scripts|copy-qa.mjs` 可维护
- **第三轮 · 斜体裁切修复**：渐变斜体字拆字后被 `background-clip:text` 的 inline-block 盒切掉右缘（尤其句号）。`css/fx.css` 给渐变 `em .fx-ch` 加横向 padding + 等量负 margin，并给未拆分的 `em` 补尾距；`.section-title`/`.atlas-hero h1`/`.ab-body h2`/`.contact-title` 生效
- **第三轮 · 学积分撤下**：首页统计第一格换成「9804 张自己拍的照片」；`content.js`/`eras.js`/`resume.html`/`index.html`/`i18n.js` 里 3/25、学积分、绩点排名全部删除；全站 grep 0 命中
- **第三轮 · 访问权限 + 访册**：画册照片每天 5 组、故事每天 5 篇；放大看照片默认锁，需钥匙；页面有「借一把钥匙」→ 借钥帖（名字/联系方式可不填；想借什么；无限制访问要写理由）。访客匿名编号、页面/动作/时间/可选名字、UA、哈希 IP、时间线入 `_services/data/access.sqlite3`；主人用 `visits.html`（访册）输入 `_services/admin.key` 登录，逐封批准/婉拒、写回信、设权限；含今日简报、来客搜索与详情时间线、导出 JSON。接口 `/access/status|use|request`、`/trace/*`、`/admin/*`；软门槛（静态素材仍公开，清 localStorage 可换新访客号）；不记密码/输入内容；每日简报在访册，可选 ntfy 推送（`_services/notify.json`；只发数量+链接）
- **第三轮 · 协调美学细化层**：`css/atelier-r3.css`（23.9KB）+ `js/atelier-r3.js`（3.4KB）作为最后一层 CSS 接入主页面：60 色对比度实测 `--fg-faint` 最低 2.36→4.89、`--fg-dim` 4.40→6.10；标题三色渐变收成单强调色；微字与正文阅读尺寸抬升；`[data-reveal]` 入场从 26px+blur 改为 10px 无 blur，CSS 560ms 截止线 + JS 1.4s 兜底保证不空白；22:00 后自动冷石墨改暖「铜」；减少动效下全可见。进修笔记 `docs/进修笔记-协调的网页之美-2026-12-25.md`（10 课 + 25 链接），报告 `_audit/aesthetic-r3/report.md`
- **第三轮/第五轮 · GitHub 容量**：dist 约 648 MB（GitHub 记约 640 MB）；账号 16 仓库合计约 842 MB（10 个私有源码仓库 + 6 个公开）；Pages 已发布站点上限 1 GB、仓库建议 <1 GB；详见 `docs/GitHub容量与仓库清单-2026-12-25.md`；`trip-agent` fork 15.4 MB
- **第四轮（2026-12-25 晚）· 修卡顿与写作黑屏**：根因是旧 `copy-deck.js`（717KB）压在所有页面底部、挡住 DOMContentLoaded，深色配色下写作页标题/封面迟迟不醒 → 看着整页黑。已拆包 + async + Google Fonts 全站改非阻塞（33 页）+ 写作页在 copy-deck 被拖 7 秒的模拟下 3.2 秒已可读可滚动。另修：`autoPalette()` 实际存在并每分钟换色（开关有效、`?palette=` 不换）；reduced-motion 下切语言 `main.js` TDZ；音乐大页面合上=停声留后台（不重载、不丢已生成的曲子/输入）；`_headers` 给未来 Cloudflare Pages 用；`install-*.mjs` 改用**第一个** `</head>`，不再把标签插进 `puzzle.html` 的弹窗字符串
- **第四轮 · 每张卡的小客人**：19 位小客人不再全是小洛克——换成了 **公版经典动画 + 开源吉祥物 + OpenMoji + 换装间小洛克** 的大 pool；拾趣 19、散作 20、试玩场 17、项目 57、创意 14 的每张卡右半都有隐约灰度抠图（`assets/guests/`，`js/card-guests.js` + `css/card-guests.css`，`_audit/guest-cast/` 有来源/许可/映射）。19 位不再是唯一；写作封面与游戏厅卡本身已有整幅美术，未加
- **第五轮（2026-12-26）· 寸长片善**：写作页最后新增 **05 — 寸长片善 · A CABINET OF PAPERS**：一只 880px 宽的中世纪木书柜，六格 × 十本 = **60 本小书**——「AI 丰裕时代」五十篇 + 2 篇学位论文（MAI、上海交大）+ 8 篇课程/研究论文；每本对应一篇论文，书脊竖题。悬停出「书签」简读；点开抽成羊皮纸借阅卡（全题 / 作者 / 摘要 / 关键词 / 页数 / 日期）；**「把这本书带回家」= 下载 PDF**（多数还有 Word 版；两篇只 DOCX 的用 Word）；检索框 + 14 项架别筛选（全部 / 学位论文 / 课程论文 / 五十篇 / 模块一…十）+「随便取一本」+「继续上次那本」+ 点关键词找书 + 点模块筛选 + 空状态。文件 `assets/papers/`（112 个：58 PDF + 54 DOCX，33.5 MB）；数据 `js/merit-papers-data.js`（60 篇，抽象来自原文；两篇无摘要的用「内容提要」并标注）；`css/merit-shelf.css` + `js/merit-shelf.js`；独立古风题跋（`data-copy-skip`，不随 12 声部改）；写作页补了 favicon。**MAI 论文按带题名页副本标为「莫斯科航空学院 · 学士学位论文（MAI）」**（不是硕士；如实际应为硕士改一处标签即可）。参考论文、模板、表格与《final paper》提纲未入柜；来源/许可/QA 在 `_audit/merit/`
- **第六轮（2026-12-26 上午）· 开场归来 / 胶片电台 / 权限门停用**：① **「我」回开场**：导航「我」指向 `index.html?intro=1#about`；已在首页再点「我」也强制重进（同址 reload）；粒子聚成名字再散成鸟的开场每次放；「履历 / 联系」仍直达不重播。② **胶片电台**：右上角小喇叭 + 首页「璟」圆盘打开同一只面板——**旧曲 10 首全部回来**（卡农 / 山谷 / 夜曲 / 极光 / 雨 / 白桦 / 星轨 / 归途 / 冻土 / 莫斯科）+「进琴房生成一首」；**旧曲 / AI 点播放后成为背景音乐，合上琴房或面板继续放，直到回来按「停」**；AI 开口自动接替旧曲（旧曲仍可随时点回）；「璟」圆盘加胶片齿孔 + 随真实频谱起伏的一圈音浪 + ON AIR；AI 页面加同源音频探针。③ **权限门停用**：`_services/access.enabled = 0`（或 `ACCESS_ENABLED=0`；默认 false）——照片 / 故事 / 放大不限次，额度条、借钥匙按钮、访册足迹记录先收起；借钥帖、额度、访册、`/access/*` 模块全部保留，访册右上角可一键启用/停用；主人 key 始终无限；网关不可达时前端也按停用放行。④ 音乐/语音网关隧道换新址（`services.js`、`access.js`、`visits*.js`、travel 同步）。`_audit/r6/` 有 29 项 UI QA、截图；`regress.mjs` 93 项
- 故事：300 颗星的星图（抽一颗 = 流星在星海盘桓后落在某颗上）+ 300 个题目流动短行 + 并入本页的「一个人的索引」（54 词条 / 7 类）；图寻：528 道题 / 147 座城市
- 写作：12 本番茄小说（封面流转）、司徒平安原作 12 册（翻页）、续写 12 册（扇形牌堆）、5 项写作工程（书脊）
- 联系：首页 13 个挖空图标（微信 / Telegram / WhatsApp / X / Instagram / TikTok / 抖音 / 小红书 / B 站 / 微博 / GitHub / 邮箱 / 手机）
- 一隅花园：yiyu-garden/（原 l2uv9zyt.qwenwork.host 的电子养花手记整站迁入；11 花 × 10 盆、四园景、花册/经验等级、天气/水分/养分/光照/病虫害，localStorage 存档；独立暖色手账风，带返回拾趣胶囊）
- 环游：**我们自己的 fork `lianjingfan4-cloud/trip-agent`** 上的 round-3 UI 重做（commit bbd8e71；没有碰三人协作的作业库）。旅行手账风：暖纸/墨/铜、Noto Serif SC + Instrument Serif、图册式路线板、纸页卡片；支持跟随站内 `nova-palette` / `nova-style`（60 色）与 纸 / 夜 / 雾 三档；`travel/index.html` 与 `travel/demo.html` 功能保留（额度、规划、修改、路线图、事实、记忆、导出）。访客额度仍由本机 8766 的 quota.py 强制：2 次/日（北京时间 12:00 刷新）、3 次/滚动 7 天、5 次/滚动 30 天；只计 AI 生成/修改；全站熔断 120/350/800；超出 429。本轮新开 Tunnelmole 隧道 → 8766（`_trip-deploy/api-base.txt` 已更新，travel/config.js 已重建）
- 年表：按 Y 打开 2004 到现在的六段；首页有「在场证明」一行小字
- 开场：只在本次会话第一次进首页时播一次；index.html?intro=1 可重看
- 音乐：右上角小喇叭现在打开 **「AI 乐曲 · 现场」整屏大页面**（`css/music-stage.css` + music.js；iframe 指向实时部署的 `music/index.html?embed=1`，可整页打开；**合上 = 点 app 的停止、iframe 留后台暂停，不重载、不丢已生成的曲子/输入**，再开秒回）；旧的环境声引擎仍保留在 `MusicKit` 里（start/stop/setTrack），不再占导航入口
- 隐藏页：room.html / letter.html / codex.html / train.html / capsule.html

1100px 照片母版只在本地 me/assets/photos/，不进仓库。