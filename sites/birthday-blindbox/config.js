/* =============================================================================
 * 生日盲盒 · 唯一需要改的文件
 * 改完保存，浏览器刷新即可。所有文字、图片路径、答案都在这里。
 * 提示：字符串用英文双引号，行尾逗号不要漏，别删花括号。
 * ============================================================================= */
window.BB_CONFIG = {
  meta: {
    slug: "baobao-2026",          // 用于 localStorage 键名；改了等于换一个人
    version: 1,                   // 想强制清空所有人进度时，把它 +1
    title: "叮咚，你有一份生日盲盒",
    subtitle: "5 个小谜题 · 5 份小惊喜",
    from: "来自最熟悉你的人",       // 首页小字
    birthdayDate: "2026-12-24",   // 生日当天（用于倒计时，留空则不显示）
    locale: "zh-CN",
  },

  /* 口令门：只是挡住“随手乱点”的人，不等于加密。
     想要真加密，看下面 secret 那段 + tools/encrypt.mjs */
  gate: {
    enabled: true,
    passcode: "cake",             // 支持多个暗号，命中任意一个即可
    alternatives: ["奶油蛋糕", "cake2026"],
    label: "输入只有我们俩知道的暗号",
    hint: "提示：那年冬天我们吃的那个东西（英文也行）",
    failText: "不对哦，再想想～ 我们俩第一次一起过的那个味道",
  },

  /* 内容加密（P2，默认关闭）。开启后用 tools/encrypt.mjs 生成 secrets.js：
       node tools/encrypt.mjs payload.json "你的暗号"
     生成后把 puzzles / finale 从本文件里删掉（避免明文留在 config.js 里）。
     ⚠️ 需要 https 或 localhost / file:// 打开，crypto.subtle 才可用。需确认微信内核版本。*/
  secret: {
    enabled: false,
    file: "secrets.js",
  },

  features: {
    confetti: true,               // 彩带粒子（右上角可关闭）
    typewriter: true,             // 答对后文案逐字显示
    sound: true,                  // 轻音效（WebAudio 现场生成，不占素材）
    nightMode: "auto",            // auto | on | off
    reduceMotionRespect: true,    // 尊重系统“减弱动态效果”
    shareLockTip: true,           // 分享前提示“源码可见”这件事
  },

  copy: {
    homeIntro: "这是我攒了一年的小东西，藏在 5 个谜题后面。\n答错没关系的，我会给你提示；慢慢来，一次一个。",
    homeRules: "按顺序解锁 · 进度会自动存在这台手机上 · 可随时重来",
    correctText: "答对啦！",
    wrongText: "差一点点，再看一眼提示？",
    lockedToast: "先把前面的盲盒打开吧",
    finaleEntryText: "全部解锁完毕，最后一页是给你的。",
    footNote: "本页不收集任何信息，不联网上传，进度只存在你的手机里。",
  },

  /* ---------------------------------------------------------------------------
   * 5 个谜题（顺序解锁）
   * kind: photo 照片 | audio 语音 | card 夸夸卡 | video 视频
   * match: loose 宽松（含别名子串即算对） | exact 严格相等
   * answers: 别名越多越好，错别字、昵称、英文都写进来
   * ------------------------------------------------------------------------ */
  puzzles: [
    {
      id: "q1",
      label: "第 1 个盲盒",
      question: "我们第一次见面那天，我手里拿着什么？",
      answers: ["伞", "一把伞", "雨伞", "umbrella"],
      match: "loose",
      hints: ["那天下雨了", "黑色的，可以收起来的那种"],
      successText: "就是它。那天我其实在门口来回走了三圈才敢进去。",
      reward: {
        kind: "photo",
        src: "assets/photos/01.png",   // ← 换成你的照片，例如 assets/photos/01.jpg
        alt: "我们第一次见面那天",
        title: "那张照片",
        caption: "后来这张我设过 3 次手机壁纸。",
        date: "2024-09-14",
      },
    },
    {
      id: "q2",
      label: "第 2 个盲盒",
      question: "我最怕你说的哪三个字？（认真想）",
      answers: ["随便吧", "随便", "都行", "你定吧"],
      match: "loose",
      hints: ["点菜时出现的频率最高", "三个字，不是两个字"],
      successText: "对，每次听到这三个字我脑子就死机，比答辩还紧张。",
      reward: {
        kind: "audio",
        src: "assets/audio/01.wav",    // ← 换成你的语音，推荐 assets/audio/01.mp3（02.wav 也还在）
        title: "一段话，说给你听",
        caption: "录了 7 遍才留下这一遍。",
        date: "2026-12-18",
      },
    },
    {
      id: "q3",
      label: "第 3 个盲盒",
      question: "我偷偷给你取的外号，第一个字是什么？",
      answers: ["糯", "小糯", "糯米", "nuo"],
      match: "loose",
      hints: ["和一种点心有关", "你生气的时候最像它"],
      successText: "别嫌弃，它的意思是：软，但很有韧劲。",
      reward: {
        kind: "card",
        title: "夸夸卡 · 01",
        card: {
          tag: "夸夸卡 No.01",
          lines: [
            "你认真起来的样子，像把世界调成了静音。",
            "我很吃这一套。",
          ],
          stamp: "长期有效",
        },
        date: "2026-12-19",
      },
    },
    {
      id: "q4",
      label: "第 4 个盲盒",
      question: "去年生日，我们走到最后饿到不行，吃了什么？",
      answers: ["麻辣烫", "米线", "砂锅米线"],
      match: "loose",
      hints: ["街角那家，灯是暖黄色的", "汤最后我们都喝完了"],
      successText: "你说“明年还要来”，我记住了整整一年。",
      reward: {
        kind: "photo",
        src: "assets/photos/02.png",   // ← 换成你的照片，例如 assets/photos/02.jpg
        alt: "街角那家店门口",
        title: "证据在此",
        caption: "这张糊了，但你笑得清楚。",
        date: "2025-12-24",
      },
    },
    {
      id: "q5",
      label: "第 5 个盲盒 · 最后一只",
      question: "我这整年最想和你完成的一件小事是什么？",
      answers: ["看海", "去海边", "看一次海", "日出", "海边日出"],
      match: "loose",
      hints: ["带“海”字", "不用请假，一个周末就够"],
      successText: "今年的愿望就这一条，其余的都排它后面。",
      /* 默认给语音占位，保证第一次打开就能跑完整流程。
         想用视频就把下面整段换成注释里那份（视频需要 H.264 + AAC 的 mp4）：
      reward: {
        kind: "video",
        src: "assets/video/01.mp4",
        poster: "assets/photos/03.png",
        alt: "一段小视频",
        title: "一段 15 秒的小东西",
        caption: "剪辑技术有限，心意无限。",
        date: "2026-12-20",
      }, */
      reward: {
        kind: "audio",
        src: "assets/audio/02.wav",
        title: "最后一段话",
        caption: "听完这一条，就算你收下了。",
        date: "2026-12-20",
      },
    },
  ],

  /* 最终页 */
  finale: {
    title: "专属生日页面",
    subtitle: "五只盲盒都开完了，剩下的都在这里",
    blessing: [
      "生日快乐。",
      "我不太会说漂亮话，但我把所有漂亮的瞬间都存下来了，它们都有一个共同点：里面有你。",
      "新的一岁，希望你先照顾自己，再照顾别人；累了就停，我在。",
    ],
    sign: "—— 一直在你的人",
    timelineSort: "date",          // date | order | none
    showsPraiseWall: true,
    /* 5 张夸夸卡（预生成文案，不调用任何 API）。语气真诚不油腻，直接改这里。 */
    praises: [
      { tag: "夸夸卡 No.01", lines: ["你身上最贵的东西不是包，是你那股“我可以”的劲儿。", "每次我看你硬撑过去，都替自己脸红——你比我勇敢。"] },
      { tag: "夸夸卡 No.02", lines: ["你记性其实很好，只是把别人的事排在前面。", "今天我想把你排到第一行。"] },
      { tag: "夸夸卡 No.03", lines: ["你笑起来有个规律：先眯眼，再歪头，最后才出声。", "我研究过，挺准的。"] },
      { tag: "夸夸卡 No.04", lines: ["你做的决定不一定完美，但你总能把它变对。", "这是一种很稀有的能力，别低估自己。"] },
      { tag: "夸夸卡 No.05", lines: ["如果今年只能许一个愿望，我希望你睡得够、吃得香、少内耗。", "剩下的我来想办法。"] },
    ],
    /* 彩蛋：全部解锁后出现，点开才显示 */
    easterEgg: {
      enabled: true,
      hint: "页面右下角还藏了一颗小星星",
      title: "被你找到了",
      lines: ["这是第六个盲盒，不用答题。", "打开方式是：明年也一起过。"],
      image: "",                   // 可选：assets/photos/secret.jpg
    },
    /* 背景音乐（P2，默认关；必须用户点击才播） */
    bgm: { enabled: false, src: "assets/audio/bgm.mp3", loop: true },
    /* 纪念卡（canvas 现场绘制，不依赖任何外部库） */
    card: {
      title: "生日纪念卡",
      footer: "Made by hand · 只给你一个人",
      accent: "#ff8fab",
      width: 1080,
      height: 1440,
    },
  },
};
