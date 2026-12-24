素材目录（文件名区分大小写，config.js 里写什么就必须一模一样）

photos/  照片     推荐 01.jpg 02.jpg …   长边 1600px、质量 80、单张 ≤400KB
                 HEIC / RAW 必须先转成 JPG 或 WebP
audio/   语音     推荐 01.mp3 02.mp3 …   mono、128kbps、44.1kHz、单条 ≤2MB
                 ⚠️ 别用 OGG（iOS 不放）；WAV 太大
video/   视频     推荐 01.mp4            H.264 + AAC、720×1280、≤15 秒、+faststart
                 ⚠️ 别用 WebM（微信常黑屏）
cards/   可选     预生成的夸夸卡图片     默认不需要：夸夸卡是网页渲染的

当前目录里的 01.png / 02.png / 03.png / 01.wav / 02.wav 是
`node tools/make-placeholders.mjs` 生成的占位文件，替换掉即可。
整站建议 ≤25MB。
