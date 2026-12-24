# 羲和级 · 数字孪生（Web）

一个不依赖构建步骤的 Three.js 单页应用：三维舰体、真实坐标星图、近似行星历表、任务时间线与 HUD。

## 启动

```powershell
cd 07_三维模型与交互展示\web
python -m http.server 8765
```

打开 `http://127.0.0.1:8765/index.html`。需要 WebGL2。

## 操作

- **拖拽**旋转，**滚轮**缩放，**右键拖拽**平移。
- 顶部标签：舰体剖视 / 任务星图 / 系统状态。
- 左侧：目的地、推进模式、节流、时间压缩、启动/暂停/重置/跳到抵达、视角、显示开关。
- 右侧：状态、遥测、进度条、选中分区说明、事件日志。
- 键盘：`Space` 启动/暂停，`R` 重置，`L` 切换标签。

## 数据与比例

- 恒星：`data/stars.json`，69 颗命名星/近邻星，ICRS/J2000 赤经赤纬，距离为光年近似值。
- 行星：`js/ephemeris.js`，JPL/Standish 近似开普勒根数。
- 舰体：`assets/models/xihe_ship.glb`，1 场景单位 = 1 m。
- 太阳系：1 AU = 30 场景单位；近邻星：1 ly = 45 场景单位；星图可切换真实/压缩。
- 任务模型：一维加速—巡航—减速近似，忽略引力与质量变化；参考聚变模式在 α Cen 任务中会明确提示"推进剂不足"。

## 文件

```
index.html            页面结构
css/style.css         深色仪表盘样式
js/main.js            Three.js 场景、交互、任务仿真
js/ephemeris.js       行星近似星历
data/stars.json       星表
data/ship_sections.json  分区标签
assets/models/xihe_ship.glb  舰体模型
vendor/               本地 Three.js 与 addons（离线可用）
capture_video.cjs     视频捕获脚本（Playwright）
```

## 已知限制

- 星表是手工整理的子集，不是完整巡天；恒星距离为近似值。
- 行星位置为近似根数，内行星角分量级；不要用于导航。
- 舰体是概念模型，不是工程图纸。
- 移动端布局做了基础适配，但最佳体验是 1280×720 以上横屏。
