# 生日盲盒网页（纯静态 · 零成本 · 手机优先）

5 道谜题 → 5 份奖励（照片 / 语音 / 夸夸卡 / 视频）→ 自动合成一页「专属生日页面」。
只用 4 个文件 + 一个 assets 文件夹，不需要后端、不需要账号、不联网上传任何东西。

---

## 0. 三分钟跑起来

```bash
cd birthday-blindbox
node tools/make-placeholders.mjs     # 生成占位照片和音频（可选，但建议先跑）
python -m http.server 8777           # 或 npx serve .
```

浏览器打开 `http://localhost:8777`，暗号是 `cake`。
直接双击 `index.html`（`file://`）也能玩，但**加密模式**和**纪念卡导出图片**在 `file://` 下会被浏览器限制，建议用上面的本地服务器方式。

---

## 1. 文件结构

```
birthday-blindbox/
├── index.html          页面骨架（一般不用改）
├── style.css           样式 + 颜色变量 + 打印样式（改配色看这里）
├── app.js              逻辑（一般不用改）
├── config.js           ★ 唯一需要改的文件：题目、答案、提示、素材路径、文案
├── secrets.js          可选，由 tools/encrypt.mjs 生成（内容加密版）
├── robots.txt          禁止搜索引擎收录
├── _headers            Cloudflare Pages 响应头（noindex 等）
├── vercel.json         Vercel 响应头（noindex 等）
├── assets/
│   ├── photos/         01.png · 02.png · 03.png（占位，替换成你的 jpg）
│   ├── audio/          01.wav · 02.wav（占位，替换成你的 mp3/m4a）
│   ├── video/          01.mp4（可选，需 H.264 + AAC）
│   └── cards/          可选：预生成的夸夸卡图片（默认用网页卡片，不需要图片）
└── tools/
    ├── make-placeholders.mjs   生成占位素材
    ├── encrypt.mjs             方案 B：把题目/文案加密成 secrets.js
    └── payload.example.json    加密用的输入格式示例
```

---

## 2. 素材命名与准备清单

| 类型 | 推荐路径 | 格式 | 建议参数 | 上限 |
|---|---|---|---|---|
| 照片 | `assets/photos/01.jpg` | JPG / WebP | 长边 1600px、质量 80、`sRGB` | 单张 ≤ 400KB |
| 语音 | `assets/audio/01.mp3` | **MP3（最稳）** / M4A(AAC) | mono、96–128kbps、44.1kHz | 单条 ≤ 2MB |
| 视频 | `assets/video/01.mp4` | MP4 **H.264 + AAC** | 720×1280、≤15 秒、3–5Mbps | ≤ 20MB |
| 背景音乐 | `assets/audio/bgm.mp3` | MP3 | mono/低码率，循环无爆音 | ≤ 3MB |

⚠️ 必须避开的格式：**WAV/FLAC**（体积大、微信里可能不放）、**OGG**（iOS Safari 不支持）、
**HEIC**（iPhone 拍的默认格式，Windows 网页放不出来，必须先转 JPG）、**WebM**（微信里常黑屏）。

压缩命令（有工具的话）：
```bash
# 图片：长边 1600 + 质量 80（ImageMagick）
magick input.HEIC -resize 1600x1600\> -quality 80 -colorspace sRGB assets/photos/01.jpg
# 在线替代：squoosh.app（本地处理，不上传，复制完就关页面）

# 语音：转 mp3 mono 128k（ffmpeg）
ffmpeg -i 录音.m4a -ac 1 -b:a 128k -ar 44100 assets/audio/01.mp3

# 视频：微信/ios 友好 preset
ffmpeg -i mov.mp4 -vf "scale=-2:1280" -c:v libx264 -preset slow -crf 24 \
       -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart \
       assets/video/01.mp4
```
没有命令行工具就用：照片 → 微信"发送原图"前的预览截图 or 系统"压缩图片"；语音 → 手机"语音备忘录"导出后用一个在线转换站（**注意**：涉及隐私素材时优先本地处理）。

整站体积建议 **≤ 25MB**（免费额度、微信加载速度都舒服）。

---

## 3. 改内容：config.js 里都改什么

```js
meta.title / meta.subtitle / meta.from   首页文案
meta.birthdayDate: "2026-12-24"          首页倒计时（留空则不显示）
gate.passcode / gate.alternatives        暗号（支持多个）
gate.hint                                暗号提示语
puzzles[i].question                      题目
puzzles[i].answers                       ★ 答案别名数组，越全越好（含错别字、英文、昵称）
puzzles[i].match                         "loose" 宽松（默认）| "exact" 严格
puzzles[i].hints                         提示，答错会自动递进放出一条
puzzles[i].successText                   答对后逐字显示的私房话
puzzles[i].reward                        kind: photo | audio | card | video，加 src / title / caption / date
finale.blessing                          最终页祝福（数组，一段一个元素）
finale.praises                           ★ 5 张夸夸卡文案
finale.easterEgg                         右下角星星彩蛋
finale.card                              纪念卡尺寸与配色
```

答案匹配规则（`app.js` 里的 `normalize`）：
`NFKC` 归一化 → 转小写 → 删掉所有空白 → 删掉常见中英文标点。
所以 `ＣＡＫＥ`、`cake `、`Cake!`、`ｃ ａ ｋ ｅ` 都算同一个答案。
`loose` 模式下还允许互相包含（"雨伞" 能命中 "我拿了一把雨伞"）。

---

## 4. 部署与分享

### 4.1 本地测试（发给朋友前先自己走一遍）
```bash
python -m http.server 8777          # 或 npx serve
```
电脑用 Chrome 开发者工具切到 iPhone 尺寸看一遍，再用真机测一遍。

### 4.2 局域网（同一 WiFi，零成本、最私密）
```bash
python -m http.server 8777 --bind 0.0.0.0
ipconfig                            # 找到本机 IPv4，例如 192.168.1.23
# 手机浏览器打开 http://192.168.1.23:8777
```
- 需要确认：Windows 防火墙首次会弹窗，勾选"专用网络允许"；公司/校园 WiFi 常开 AP 隔离，连不上就换手机热点。
- 缺点：必须同一网络，且微信里打开**不是**全部功能都正常（下面 4.5）。

### 4.3 Cloudflare Pages（推荐：免费、国内可达性相对好、支持 `_headers`）
1. 建一个**私有**仓库（GitHub/GitLab），把这 4 个文件 + assets 推上去。或者不建仓库，直接用仪表盘的上传功能。
2. Dashobard → Workers & Pages → Create → **Pages** → Connect to Git（或直接 Upload assets）。
3. Framework preset: `None`；Build command: 留空；Build output directory: `.`（或 `dist`，如果你自己拷了一份）。
4. 部署后拿到 `https://<项目名>.pages.dev`。想改域名：进入 Pages → Settings → Pages domains → 加一个**生僻子域名**，例如 `milk-tea-2026-1127.pages.dev`（越不像"生日"越不容易被猜）。
5. 校验隐私头：`curl -I https://xxx.pages.dev/`，看到 `x-robots-tag: noindex` 即生效。**若没生效请检查根目录 `_headers` 文件名**（Cloudflare Pages 的 `_headers` 为公开文档特性，个别新平台行为需确认）。

### 4.4 Vercel
```bash
npm i -g vercel
vercel        # 项目根目录执行；Framework Preset: Other；Output Directory: 留空
```
或导入 Git 仓库，Root Directory 选 `birthday-blindbox`。`vercel.json` 已写好 `noindex` 头。
访问 `https://xxx.vercel.app` —— **需确认**：vercel.app 域名在部分地区/部分运营商下打不开，务必先用自己的手机实测；不稳时改用 Cloudflare Pages 或绑自己的域名。

### 4.5 微信里打开（重点，坑都在这里）
- ✅ 建议：直接把**链接文字**发给对方，让她点开后用右上角「在浏览器打开」做主体验；微信内置浏览器能玩通完整流程，只是音频/下载的兼容更挑。
- ⚠️ 微信内置浏览器**不会**自动播放任何音频。我们的实现已经是"必须点播放键"，符合要求。
- ⚠️ 微信会缓存静态资源。改了素材后对方看到旧图，让她：链接右上角 → 刷新，或杀掉微信重进；实在不行发一个新链接（加 `?v=2`）。
- ⚠️ `http://192.168.x.x` 局域网地址在微信里通常能打开，但可能被提示"非 HTTPS 网页"。正式发送建议用 https 部署。
- ❌ 不要用 `file://` 路径发给别人，微信打不开本地文件。
- 生成纪念卡后：微信里点「下载」经常无效，所以页面把图直接显示在灯箱里并提示「长按图片保存」，这是刻意的兼容设计。

### 4.6 关于"私密链接"的真相（请务必理解这段）
静态托管 = **任何拿到链接的人都能访问**。所以：
1. 链接别发朋友圈、别发到群里；一对一私发。
2. 用生僻域名，例如 `pages.dev` 子域加随机后缀。
3. 平台设置里确认：Cloudflare Pages 默认不公开列出项目、Vercel 私有仓库不会出现在你的公开主页；`robots.txt` + `X-Robots-Tag` 只是**礼貌请求**，搜索引擎是否真不收录**需确认**。
4. 我们的暗号门默认**只是防误点**，源码里答案还在（见下）。
5. 进度存在**她手机本地**（localStorage），换手机/清缓存就归零；这是纯静态的固有代价。

---

## 5. 三档方案怎么选

| 方案 | 谁适合 | 防剧透能力 | 成本 |
|---|---|---|---|
| **A 纯静态（默认）** | 素材不敏感、周末就能做完 | ★☆☆☆☆ 源码可见答案和路径 | ¥0 |
| **B 静态 + AES 加密内容** | 不想让她翻源码看到答案/文案 | ★★★★☆ 内容真加密；⚠️素材文件仍可被猜到 URL 就拿到 | ¥0 |
| **C 轻后端校验答案** | 要求答案绝不出现在前端 | ★★★★★ 素材可按 token 鉴权 | 免费额度内 ¥0 |

**A → B 升级（5 分钟）**：
```bash
cd birthday-blindbox
# 1) 把要加密的内容整理成 payload.json（格式见 tools/payload.example.json）
node tools/encrypt.mjs payload.json "只属于你们的暗号"
# 2) config.js 里设 secret.enabled = true
# 3) ★ 删掉 config.js 里的 puzzles 和 finale 两段（否则明文还在，等于白加密）
# 4) 素材文件名改成猜不出来的哈希名：assets/photos/7c3f9a.jpg
```
浏览器在**明文 http** 下会禁用 WebCrypto，所以 B 方案必须走 https（Pages/Vercel）或 `file://`；`file://` 下纪念卡导出会受限。需确认微信内核（iOS 上是系统 WebKit，Android 上是 XWeb）支持 `crypto.subtle`——现代版本支持，但**上线前请用真机测一次**。

**A → C 升级路径**（第一版不做）：Cloudflare Worker 或 Vercel 函数提供 `POST /check {puzzleId, answer}`，前端只拿到 `correct: true/false`；素材改成一次性签名 URL（Worker 校验后返回带 token 的地址，几秒过期）。这条路才是"防翻源码"的正解。

---

## 6. 已内置的调试开关

设置面板（底部 ⚙️）里：夜间模式 / 彩带动效 / 逐字显示 / 轻音效 / 背景音乐 / **调试模式** / **重置全部进度**。
调试模式开启后：答题页出现「调试：跳过本题」，底部 🎉 可直接看最终页。发人之前记得关掉。

---

## 7. 验收清单（逐条勾）

**内容**
- [ ] 5 道题的 `answers` 各写了 ≥3 个别名（含错别字、英文、口语版）
- [ ] 每题 ≥1 条提示，答错两次会自动给出第一条
- [ ] 5 个素材路径都能真实加载（文件名大小写完全一致）
- [ ] `finale.praises` 有 5 条文案，语气读一遍不油腻
- [ ] `meta.birthdayDate` 填了，首页显示"距离生日还有 N 天"
- [ ] `gate.passcode` 改成了只有你们俩懂的暗号，`gate.hint` 写了提示

**功能（真机测）**
- [ ] 关页面再打开，进度还在（iOS Safari / 微信各测一次）
- [ ] 答错不扣分，只出现提示与重试
- [ ] 每条语音点一下就能响，播完按钮回到 ▶
- [ ] 照片点开能全屏看，长按能保存
- [ ] 全部答对后自动进最终页；照片墙、5 张夸夸卡、语音区都齐
- [ ] 「生成纪念卡」出图；「存成 PDF」打印预览排版干净
- [ ] 设置里关掉彩带后确实不再撒；开夜间模式文字对比度够
- [ ] 调试模式关闭、跳过按钮不见了
- [ ] 横屏也不糊（至少不挡按钮）

**隐私**
- [ ] 链接只用一对一私发，没发群/朋友圈
- [ ] `curl -I 链接` 看到 `x-robots-tag: noindex`
- [ ] 页面里没出现真实姓名、身份证号、住址等（截图会传出去）
- [ ] 素材没有极度私密内容（否则走 B 或 C 方案）

---

## 8. 常见故障排查

| 现象 | 原因 | 处理 |
|---|---|---|
| **语音点了没声音** | ①微信/iOS 必须由用户手势触发；②格式不支持；③路径 404 | 看播放键下方红字提示：`浏览器拦住了播放` → 再点一次；`这个格式浏览器放不了` → 转 mp3；`音频没找到` → 核对文件名大小写 |
| 语音在 iPhone 上第一次要等很久 | 未预加载 + 文件大 | 压到 128kbps mono，或用 `mp3`；`+faststart` 转视频同理 |
| **照片不显示 / 显示"照片没加载出来"** | 文件名大小写不一致、HEIC 格式、路径写错 | 网页区分 `01.JPG` 与 `01.jpg`；HEIC 先转 JPG；用 `http://localhost:8777/assets/photos/01.jpg` 直接访问验证 |
| 图片一片白（不报错也不显示） | `loading="lazy"` 在个别内核里不触发 | 已加 `reviveImgs` 兜底（2.6 秒强制显示）；若仍出现，把 `index.html` 里 `loading="lazy"` 删掉 |
| **刷新后进度丢了** | 无痕模式、微信"清理缓存"、iPhone「阻止跨站跟踪」、localStorage 配额满 | 换 Safari/Chrome 正常模式；页面顶部会弹提示"当前环境禁止本地存储"；想真正服务端存进度只能上 C 方案 |
| 改了文件但页面还是旧的 | 微信/CDN 缓存 | 部署端：等 1–2 分钟或重新部署；微信：右上角刷新、杀进程重进；终极招：链接后加 `?v=2` 或改 `meta.version` |
| **答案明明对了却判错** | 别名没覆盖；或用了 `match:"exact"` | 把她的真实说法加进 `answers`（空格标点都会被忽略，不用写"带空格的版本"）；默认 `loose` 就够用 |
| 暗号正确却进不去（B 方案） | 明文 http 禁用 WebCrypto；或 Node 端与前端 normalize 不一致 | 用 https 或 `file://` 打开；重新用 `encrypt.mjs` 生成 secrets.js |
| 纪念卡导出提示"浏览器不允许" | `file://` 下 canvas 被判定污染 | 按提示改用「打印 → 另存为 PDF」；或用 http/https 部署后再点 |
| Cloudflare/Vercel 部署后 404 | 输出目录指错了（指到 `birthday-blindbox` 外层） | Pages/Vercel 的 Output Directory 必须是**含 index.html 的那一层** |
| 微信里链接变纯色卡片 | 未做 share SDK 且微信不让自定义 | 属正常现象，不依赖卡片样式；正文写清"点右上角 → 浏览器打开" |
| 打开很慢 | 素材太大 | 按第 2 节压到 400KB/张、20MB 视频以内 |

---

## 9. 已知限制（诚实清单）

1. **默认方案 A 不防剧透**：查看源码 / 直接访问 `assets/` 能看到题目、答案、素材 URL。第一版接受这个代价。
2. 进度只存本机，换设备不迁移；清缓存即归零。
3. `localStorage` 在微信部分场景（无痕、清理缓存）会丢。
4. 纪念卡是 canvas 现场绘制的简化版，不做排版级还原；追求精美就直接「打印 → 存 PDF」或截图。
5. 不做任何数据上报，所以也**看不到**她有没有玩过、玩到第几题——想要"已读"提示必须上 C 方案。
6. `robots.txt` / `noindex` 是尽力而为，链接泄露就是公开可读。
