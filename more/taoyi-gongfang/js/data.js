/* 陶艺工坊 · 数据层
   泥料、釉料、窑炉、缺陷、知识档案。
   数值为教学模拟用的近似参考值，不用于真实生产配方。 */
window.TY = window.TY || {};

TY.DB = {
  /* ============ 一、泥料产地 ============ */
  clays: [
    {
      id: 'gaoling', name: '高岭土', place: '景德镇 · 高岭村', province: '江西',
      coord: '浮梁县高岭山，海拔约 600 m',
      tag: '瓷之骨',
      plasticity: 34, whiteness: 88, iron: 0.28, shrinkage: 4.5, refractory: 1710,
      comp: { SiO2: 46.5, Al2O3: 38.6, Fe2O3: 0.28, K2O: 1.4, Na2O: 0.15, LOI: 12.6 },
      layers: [
        { id: 'l1', name: '表土 · 腐殖层', depth: '0–1.2 m', yield: 0.15, imp: 0.92, note: '草根、腐殖质多，只能弃掉。' },
        { id: 'l2', name: '风化高岭', depth: '1.2–4 m', yield: 0.55, imp: 0.36, note: '风化较透，手捏有滑感，铁略高。' },
        { id: 'l3', name: '明砂高岭 · 主矿层', depth: '4–9 m', yield: 0.96, imp: 0.10, note: '块状白土，断面有砂粒闪光，耐火度约 1710℃。' },
        { id: 'l4', name: '底岩 · 未风化', depth: '9 m 以下', yield: 0.48, imp: 0.32, note: '硬度大，难舂碎，混入会使胎体发灰。' }
      ],
      use: '与瓷石按 3:7～5:5 配成二元配方，薄胎、影青、青花都用它做骨架。',
      note: '高岭土单独可塑性差，像"没有筋骨的肉"，必须靠瓷石里的绢云母把它黏起来。'
    },
    {
      id: 'cishi', name: '瓷石', place: '景德镇 · 三宝蓬', province: '江西',
      coord: '三宝蓬、南港一带，露头即可采',
      tag: '瓷之筋',
      plasticity: 62, whiteness: 62, iron: 0.55, shrinkage: 7.2, refractory: 1350,
      comp: { SiO2: 73.2, Al2O3: 17.8, Fe2O3: 0.52, K2O: 3.6, Na2O: 1.4, LOI: 3.1 },
      layers: [
        { id: 'l1', name: '地表碎石', depth: '0–0.8 m', yield: 0.3, imp: 0.7, note: '风化碎屑，含石英粗砂。' },
        { id: 'l2', name: '风化瓷石', depth: '0.8–3 m', yield: 0.72, imp: 0.25, note: '松软可舂，绢云母含量足。' },
        { id: 'l3', name: '硬质瓷石', depth: '3–7 m', yield: 0.9, imp: 0.15, note: '致密，需重锤破碎，烧后透光好。' },
        { id: 'l4', name: '夹层 · 铁锈带', depth: '7 m 附近', yield: 0.4, imp: 0.6, note: '铁染严重，会把白瓷烧成黄灰。' }
      ],
      use: '传统"一元配方"单用瓷石即可成瓷；配高岭土后高温不易变形。',
      note: '瓷石是天然"石质泥"，含石英、绢云母、长石，既是骨架也是熔剂。'
    },
    {
      id: 'zisha', name: '紫砂泥（底槽清）', place: '宜兴 · 赵庄山', province: '江苏',
      coord: '丁蜀镇黄龙山、赵庄矿区',
      tag: '茶器之魂',
      plasticity: 55, whiteness: 12, iron: 8.6, shrinkage: 9.5, refractory: 1580,
      comp: { SiO2: 57.8, Al2O3: 24.3, Fe2O3: 8.6, K2O: 2.2, Na2O: 0.3, LOI: 7.9 },
      layers: [
        { id: 'l1', name: '黄土层', depth: '0–2 m', yield: 0.25, imp: 0.75, note: '普通黄泥，不是紫砂。' },
        { id: 'l2', name: '甲泥 · 夹层', depth: '2–5 m', yield: 0.6, imp: 0.4, note: '紫砂的"外套"，可做粗陶。' },
        { id: 'l3', name: '底槽清 · 矿层', depth: '5–9 m', yield: 0.92, imp: 0.18, note: '紫红带青，断面有"鸡眼"颗粒，烧后呈猪肝色。' },
        { id: 'l4', name: '岩底', depth: '9 m 以下', yield: 0.35, imp: 0.5, note: '含铁质结核，硬且脆。' }
      ],
      use: '做壶、杯，不施釉，靠泥色与透气性取胜；收缩大，厚薄要匀。',
      note: '紫砂"五色土"，铁含量高、含石英云母，双气孔结构使它透气不透水。'
    },
    {
      id: 'zijin', name: '紫金土', place: '龙泉 · 大窑', province: '浙江',
      coord: '大窑、金村一带山体',
      tag: '铁足之因',
      plasticity: 48, whiteness: 30, iron: 9.4, shrinkage: 8.4, refractory: 1500,
      comp: { SiO2: 55.5, Al2O3: 23.6, Fe2O3: 9.4, K2O: 2.4, Na2O: 0.4, LOI: 7.6 },
      layers: [
        { id: 'l1', name: '山皮土', depth: '0–1 m', yield: 0.2, imp: 0.8, note: '含腐殖质，色杂。' },
        { id: 'l2', name: '紫金土 · 主层', depth: '1–5 m', yield: 0.9, imp: 0.2, note: '紫褐色，铁高，烧后胎足呈"铁足"。' },
        { id: 'l3', name: '瓷石夹层', depth: '5–8 m', yield: 0.65, imp: 0.3, note: '可同窑配胎，降低收缩。' },
        { id: 'l4', name: '深层青灰土', depth: '8 m 以下', yield: 0.45, imp: 0.45, note: '铁低，颜色偏青灰。' }
      ],
      use: '掺入瓷石做哥窑、龙泉胎，使圈足露胎处呈紫褐"铁足"。',
      note: '同一座山，胎土与釉料常在一处：龙泉的梅子青，靠的就是本地紫金土与瓷石。'
    },
    {
      id: 'jianyang', name: '建盏红土（黄泥）', place: '建阳 · 水吉', province: '福建',
      coord: '水吉镇芦花坪、大路后门山',
      tag: '厚胎蓄热',
      plasticity: 42, whiteness: 8, iron: 7.2, shrinkage: 10.5, refractory: 1450,
      comp: { SiO2: 60.1, Al2O3: 20.4, Fe2O3: 7.2, K2O: 2.8, Na2O: 0.5, LOI: 6.8 },
      layers: [
        { id: 'l1', name: '稻田耕土', depth: '0–0.6 m', yield: 0.15, imp: 0.9, note: '有机质多，不可用。' },
        { id: 'l2', name: '黄泥层', depth: '0.6–2.5 m', yield: 0.7, imp: 0.3, note: '可塑，含铁中等。' },
        { id: 'l3', name: '红土 · 建盏胎料', depth: '2.5–6 m', yield: 0.93, imp: 0.16, note: '紫红颗粒，含铁高，胎厚 0.5–1 cm 也不塌。' },
        { id: 'l4', name: '砾石层', depth: '6 m 以下', yield: 0.3, imp: 0.55, note: '粗砂多，过筛费工。' }
      ],
      use: '做建盏、茶碗；厚胎，烧成时蓄热稳，兔毫油滴都靠它。',
      note: '建盏胎含铁 7% 以上，胎厚、口大、足小，是"为斗茶而生"的器形。'
    },
    {
      id: 'cizhou', name: '大青土', place: '磁县 · 贾壁', province: '河北',
      coord: '漳河两岸，观台、彭城窑区',
      tag: '北方民窑',
      plasticity: 58, whiteness: 26, iron: 2.4, shrinkage: 8.8, refractory: 1520,
      comp: { SiO2: 52.4, Al2O3: 30.1, Fe2O3: 2.4, K2O: 2.0, Na2O: 0.6, LOI: 9.4 },
      layers: [
        { id: 'l1', name: '河滩淤土', depth: '0–1.5 m', yield: 0.35, imp: 0.65, note: '砂多，颗粒粗。' },
        { id: 'l2', name: '大青土 · 主层', depth: '1.5–5 m', yield: 0.88, imp: 0.22, note: '灰蓝色，铝高，胎体厚重不易变形。' },
        { id: 'l3', name: '二青土', depth: '5–8 m', yield: 0.7, imp: 0.3, note: '铁略低，可做细料。' },
        { id: 'l4', name: '煤层夹矸', depth: '8 m 附近', yield: 0.25, imp: 0.8, note: '含硫，烧成易生烟。' }
      ],
      use: '磁州窑白地黑花：胎上施白色化妆土，再剔划黑花，罩透明釉。',
      note: '北方胎土铁高色灰，所以磁州窑发明"化妆土"——给灰胎穿一件白衣服。'
    },
    {
      id: 'dehua', name: '德化白瓷土', place: '德化 · 屈斗宫', province: '福建',
      coord: '浔中、三班一带丘陵',
      tag: '猪油白',
      plasticity: 68, whiteness: 92, iron: 0.12, shrinkage: 11.0, refractory: 1600,
      comp: { SiO2: 68.4, Al2O3: 22.1, Fe2O3: 0.12, K2O: 6.2, Na2O: 1.2, LOI: 2.2 },
      layers: [
        { id: 'l1', name: '红壤表土', depth: '0–1 m', yield: 0.2, imp: 0.85, note: '铁高，会把白瓷染成牙黄。' },
        { id: 'l2', name: '白瓷土 · 上层', depth: '1–4 m', yield: 0.82, imp: 0.18, note: '细腻，白度高，可塑性好。' },
        { id: 'l3', name: '优质白土 · 主层', depth: '4–8 m', yield: 0.95, imp: 0.08, note: '钾高，烧后乳白温润，称"猪油白""象牙白"。' },
        { id: 'l4', name: '石英脉', depth: '8 m 以下', yield: 0.3, imp: 0.5, note: '游离石英多，需长时间研磨。' }
      ],
      use: '薄胎雕塑、白瓷杯；不加化妆土，纯靠胎土白度。',
      note: '德化土含钾高、铁极低，收缩率大（约 11%），薄胎极易变形，最考验修坯。'
    },
    {
      id: 'shiwan', name: '石湾陶土（岗泥）', place: '佛山 · 石湾', province: '广东',
      coord: '石湾镇周边岗地',
      tag: '南国陶',
      plasticity: 74, whiteness: 18, iron: 4.6, shrinkage: 9.2, refractory: 1400,
      comp: { SiO2: 55.2, Al2O3: 25.4, Fe2O3: 4.6, K2O: 2.6, Na2O: 0.8, LOI: 8.2 },
      layers: [
        { id: 'l1', name: '耕土', depth: '0–0.8 m', yield: 0.2, imp: 0.8, note: '有机质多。' },
        { id: 'l2', name: '岗泥 · 主层', depth: '0.8–4 m', yield: 0.9, imp: 0.2, note: '可塑性极好，适合手捏、盘筑、大型陶塑。' },
        { id: 'l3', name: '东莞泥夹层', depth: '4–6 m', yield: 0.6, imp: 0.35, note: '色深，可调色。' },
        { id: 'l4', name: '砂砾底', depth: '6 m 以下', yield: 0.28, imp: 0.6, note: '粗砂，需长时间水簸。' }
      ],
      use: '手捏法、泥条盘筑、人物陶塑，也可做粗陶花器。',
      note: '石湾陶土可塑性最好，手捏时"听话"，但铁高，烧后多呈红褐、酱色。'
    }
  ],

  /* ============ 二、釉料 ============ */
  glazes: [
    {
      id: 'ru', name: '汝窑天青', cls: 'classic', era: '北宋 1086–1106', place: '河南宝丰 · 清凉寺',
      color: { base: '#a9c2bd', deep: '#8ca5a1', hi: '#d2e0da' },
      sheen: 'satin', texture: 'crackle-fine', heat: 'reduction',
      firing: { tmin: 1190, tmax: 1250, slow: true },
      recipe: [
        { name: '釉果（瓷石）', origin: '景德镇南港', process: '水碓舂细 → 淘洗 → 沉淀成釉果' },
        { name: '玛瑙末', origin: '河南本地玛瑙', process: '火煅后水淬 → 磨成细粉（文献所载"玛瑙为釉"）' },
        { name: '草木灰', origin: '当地硬柴灰', process: '淋洗去碱 → 过 100 目筛' }
      ],
      note: '天青是"雨过天青云破处"的灰蓝，釉层薄而润，气泡寥若晨星。温度过高即转绿，稍欠即发灰。',
      difficulty: 5
    },
    {
      id: 'guan', name: '官窑粉青', cls: 'classic', era: '南宋', place: '浙江杭州 · 凤凰山',
      color: { base: '#b8cabf', deep: '#9aada2', hi: '#dbe6dd' },
      sheen: 'satin', texture: 'crackle', heat: 'reduction',
      firing: { tmin: 1200, tmax: 1260, slow: true },
      recipe: [
        { name: '釉果', origin: '龙泉、临安一带瓷石', process: '水碓 → 淘洗' },
        { name: '紫金土', origin: '龙泉大窑', process: '粉碎过筛，调铁色' },
        { name: '釉灰', origin: '石灰 + 狼箕草灰', process: '堆烧 → 淋洗 → 陈腐' }
      ],
      note: '官窑讲究"紫口铁足"：口沿釉薄处透出紫胎，足部露胎呈铁褐。釉厚如凝脂，多层施釉。',
      difficulty: 4
    },
    {
      id: 'ge', name: '哥窑灰青（金丝铁线）', cls: 'classic', era: '南宋', place: '浙江龙泉 · 琉华山',
      color: { base: '#a6b0a6', deep: '#8b968c', hi: '#cfd8cf' },
      sheen: 'satin', texture: 'crackle-two', heat: 'reduction',
      firing: { tmin: 1180, tmax: 1240, slow: true },
      recipe: [
        { name: '釉果', origin: '龙泉瓷石', process: '水碓舂细' },
        { name: '紫金土', origin: '龙泉大窑', process: '研磨调色，增铁' },
        { name: '釉灰', origin: '草木灰 + 石灰', process: '陈腐半年以上' }
      ],
      note: '开片不是裂，是釉与胎收缩不一致产生的应力网。出窑后"叮叮"作响，先出黑线（铁线），再沁入黄褐（金丝）。',
      difficulty: 5
    },
    {
      id: 'jun', name: '钧窑铜红窑变', cls: 'classic', era: '北宋–金', place: '河南禹州 · 神垕',
      color: { base: '#8e7f8c', deep: '#6d3f45', hi: '#d9b9a8' },
      sheen: 'gloss', texture: 'flambe', heat: 'reduction',
      firing: { tmin: 1260, tmax: 1300, slow: false },
      recipe: [
        { name: '釉果', origin: '禹州本地瓷石', process: '粉碎淘洗' },
        { name: '铜花（氧化铜）', origin: '冶炼铜副产品', process: '研细过 120 目，用量 0.3–0.8%' },
        { name: '草木灰 + 长石', origin: '当地', process: '配入助熔' }
      ],
      note: '"入窑一色，出窑万彩"。铜在还原气氛下呈红，氧化下呈绿；同一窑不同位置，颜色可以完全不同。',
      difficulty: 5, random: 0.45
    },
    {
      id: 'ding', name: '定窑牙白', cls: 'classic', era: '北宋', place: '河北曲阳 · 涧磁村',
      color: { base: '#efe5d2', deep: '#ddcfb6', hi: '#fffaf0' },
      sheen: 'gloss', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1280, tmax: 1330, slow: false },
      recipe: [
        { name: '釉果', origin: '曲阳本地瓷石', process: '水碾粉碎 → 淘洗' },
        { name: '釉灰', origin: '石灰 + 柴灰', process: '陈腐' },
        { name: '少量 iron-free 石英', origin: '本地', process: '提高白度与透光' }
      ],
      note: '覆烧（口朝下），口沿不施釉称"芒口"，后世镶金扣银。釉色暖白偏牙，泪痕如蜡泪垂流。',
      difficulty: 3
    },
    {
      id: 'longquan', name: '龙泉梅子青', cls: 'classic', era: '南宋', place: '浙江龙泉 · 大窑',
      color: { base: '#6f8f72', deep: '#4e6b52', hi: '#b6cbaa' },
      sheen: 'gloss', texture: 'none', heat: 'reduction-strong',
      firing: { tmin: 1270, tmax: 1310, slow: true },
      recipe: [
        { name: '釉果', origin: '龙泉瓷石', process: '水碓舂细，淘洗沉淀' },
        { name: '紫金土', origin: '大窑', process: '研磨，调铁 0.6–1.2%' },
        { name: '釉灰', origin: '石灰 + 草木灰', process: '陈腐 3 个月以上' }
      ],
      note: '梅子青要"厚釉、强还原、慢火"。釉厚 1.5 mm 以上，层层叠施，烧成后如青梅初熟。',
      difficulty: 5
    },
    {
      id: 'jian-hare', name: '建盏兔毫', cls: 'classic', era: '南宋', place: '福建建阳 · 水吉',
      color: { base: '#3a3128', deep: '#241d17', hi: '#7a5f3c' },
      sheen: 'gloss', texture: 'hare', heat: 'reduction-strong',
      firing: { tmin: 1300, tmax: 1360, slow: true },
      recipe: [
        { name: '建阳红土 + 釉石', origin: '水吉本地', process: '粉碎过 80 目' },
        { name: '高铁釉料（Fe2O3 6–10%）', origin: '本地红土', process: '水簸提纯' },
        { name: '草木灰', origin: '松柴灰', process: '过筛' }
      ],
      note: '兔毫是釉中铁在高温还原、缓冷时析出的针状晶体，向下流淌成毫。温度差 10℃、位置差半米，毫就没了。',
      difficulty: 5
    },
    {
      id: 'jian-oil', name: '建盏油滴', cls: 'classic', era: '南宋', place: '福建建阳 · 芦花坪',
      color: { base: '#2e2a26', deep: '#1c1815', hi: '#9a7a4e' },
      sheen: 'gloss', texture: 'oilspot', heat: 'reduction-strong',
      firing: { tmin: 1320, tmax: 1380, slow: true },
      recipe: [
        { name: '高铁釉料', origin: '水吉红土', process: '水簸，含铁 8% 以上' },
        { name: '釉石', origin: '本地', process: '舂细淘洗' },
        { name: '草木灰', origin: '松柴灰', process: '配入提高熔融' }
      ],
      note: '油滴靠"高温保温 + 缓冷析晶"。保温不足则滴小如芝麻，过长则流成一片。',
      difficulty: 6
    },
    {
      id: 'qingbai', name: '景德镇影青', cls: 'classic', era: '北宋–元', place: '江西景德镇 · 湖田',
      color: { base: '#cfdcd8', deep: '#b6c8c4', hi: '#f2f7f2' },
      sheen: 'gloss', texture: 'none', heat: 'reduction',
      firing: { tmin: 1200, tmax: 1280, slow: false },
      recipe: [
        { name: '釉果', origin: '南港瓷石', process: '水碓舂细 → 淘洗 → 沉淀' },
        { name: '釉灰', origin: '狼箕草灰 + 石灰', process: '堆烧淋洗，陈腐 1 个月' },
        { name: '配比', origin: '—', process: '釉果 : 釉灰 ≈ 8 : 2，釉浆波美 8–12°' }
      ],
      note: '釉薄处见胎，刻花处积釉呈水绿色——所谓"影青"，是刻痕里的一汪水。',
      difficulty: 3
    },
    {
      id: 'blue', name: '青花（釉下钴）', cls: 'classic', era: '元–清', place: '江西景德镇 · 珠山',
      color: { base: '#f0ece1', deep: '#e2ddcf', hi: '#fbf8ef' },
      sheen: 'gloss', texture: 'blue', heat: 'reduction',
      firing: { tmin: 1300, tmax: 1350, slow: false },
      recipe: [
        { name: '钴料（珠明料/苏麻离青）', origin: '云南、波斯进口', process: '煅烧 → 研细 → 水选去砂' },
        { name: '透明釉（釉果+釉灰）', origin: '景德镇', process: '罩于彩上，一次高温烧成' },
        { name: '坯体', origin: '二元配方胎', process: '利坯后补水，彩绘再罩釉' }
      ],
      note: '釉下彩：钴料画在生坯上，罩釉后 1320℃ 一次烧成，钴发色在还原气氛下呈宝石蓝。',
      difficulty: 4
    },
    {
      id: 'dehua-white', name: '德化白（猪油白）', cls: 'classic', era: '明', place: '福建德化 · 浔中',
      color: { base: '#f4eee2', deep: '#e6ddcb', hi: '#fffdf7' },
      sheen: 'satin', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1200, tmax: 1280, slow: false },
      recipe: [
        { name: '白瓷土', origin: '德化屈斗宫', process: '水簸 → 陈腐 → 真空练泥' },
        { name: '釉（近胎配方）', origin: '本地', process: '釉石 + 少量釉灰，薄施' }
      ],
      note: '胎釉同源，薄处透光如脂。瓷塑的手指、衣纹全靠胎土白净与修坯干净。',
      difficulty: 4
    },
    {
      id: 'persimmon', name: '紫金釉（柿釉）', cls: 'classic', era: '宋–金', place: '北方诸窑 · 定窑系',
      color: { base: '#7a4a34', deep: '#5b3423', hi: '#c58a5f' },
      sheen: 'gloss', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1250, tmax: 1300, slow: false },
      recipe: [
        { name: '富铁釉料（Fe2O3 5–8%）', origin: '本地黄土/赭石', process: '研磨淘洗' },
        { name: '釉果', origin: '本地瓷石', process: '舂细' },
        { name: '草木灰', origin: '柴灰', process: '淋洗' }
      ],
      note: '氧化气氛下铁呈红褐，厚釉处近乎黑，口沿薄处透出酱黄——所谓"紫定"。',
      difficulty: 3
    },
    {
      id: 'celadon-crystal', name: '结晶釉（现代）', cls: 'modern', era: '1950s–', place: '唐山 / 景德镇 试验窑',
      color: { base: '#c9d3c6', deep: '#9fae9c', hi: '#eef3e6' },
      sheen: 'gloss', texture: 'crystal', heat: 'oxidation',
      firing: { tmin: 1240, tmax: 1300, slow: true },
      recipe: [
        { name: '锌/钛/锰结晶剂', origin: '工业氧化物', process: '球磨 24 h，过 200 目' },
        { name: '基础釉（长石+石英+石灰石）', origin: '工业原料', process: '球磨混匀' },
        { name: '施釉', origin: '—', process: '厚施 2–3 mm，慢冷析晶' }
      ],
      note: '晶体大小由降温速率决定：缓冷晶体大如雪花，急冷则细如霜。是"看得见的物理"。',
      difficulty: 4
    },
    {
      id: 'metal', name: '金属光泽釉（现代）', cls: 'modern', era: '1980s–', place: '淄博 / 佛山 建筑陶瓷',
      color: { base: '#8f8378', deep: '#5f574f', hi: '#d8c6a8' },
      sheen: 'metal', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1180, tmax: 1240, slow: false },
      recipe: [
        { name: '锰、铜、镍氧化物', origin: '工业级', process: '球磨，粒度 < 10 μm' },
        { name: '易熔基础釉', origin: '—', process: '低温快烧' },
        { name: '还原/氧化控制', origin: '—', process: '氧化气氛，表面析出金属膜' }
      ],
      note: '釉面析出极薄金属膜，像旧铜器。适合小件、器物外壁，不耐强酸碱。',
      difficulty: 3
    },
    {
      id: 'rainbow', name: '虹彩干涉釉（现代）', cls: 'modern', era: '2000s–', place: '实验室 / 设计窑',
      color: { base: '#b7aeb6', deep: '#8a8391', hi: '#e8dfe6' },
      sheen: 'metal', texture: 'rainbow', heat: 'oxidation',
      firing: { tmin: 1150, tmax: 1220, slow: false },
      recipe: [
        { name: '钛/锡微晶层', origin: '工业氧化物', process: '控制膜厚 200–400 nm' },
        { name: '基础釉', origin: '—', process: '薄施，膜厚决定颜色' },
        { name: '冷却', origin: '—', process: '控制析晶时间' }
      ],
      note: '薄膜干涉：膜厚差几十纳米，颜色就从紫变绿。是"科技釉"里最上镜的一种。',
      difficulty: 4
    },
    {
      id: 'matte', name: '亚光窑变釉（现代）', cls: 'modern', era: '1990s–', place: '宜兴 / 景德镇 工作室',
      color: { base: '#8c8478', deep: '#6b6459', hi: '#b3ab9c' },
      sheen: 'satin', texture: 'flambe-soft', heat: 'reduction',
      firing: { tmin: 1220, tmax: 1280, slow: true },
      recipe: [
        { name: '长石+高岭+碳酸钡', origin: '工业', process: '球磨 18 h' },
        { name: '微量铜/铁着色', origin: '—', process: '0.2–0.5%' },
        { name: '慢冷', origin: '—', process: '析出微晶，形成缎面' }
      ],
      note: '不追求亮，追求"摸上去像旧绸子"。现代茶器常用，手感比视觉更重要。',
      difficulty: 3
    },
    {
      id: 'leadfree', name: '无铅镉环保釉（日用）', cls: 'modern', era: '2010s–', place: '潮州 / 醴陵 日用瓷',
      color: { base: '#f3efe4', deep: '#e6e0d1', hi: '#fffdf6' },
      sheen: 'gloss', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1180, tmax: 1260, slow: false },
      recipe: [
        { name: '无铅熔块', origin: '硼硅系熔块', process: '熔块炉 1200℃ 水淬 → 球磨' },
        { name: '色料', origin: '包裹色料（锆基）', process: '耐酸耐碱，不溶出' },
        { name: '施釉', origin: '—', process: '浸釉一次，厚 0.3 mm' }
      ],
      note: '日用瓷的安全线：铅、镉溶出量须符合 GB 4806.4。釉越亮越要担心重金属，这是实操常识。',
      difficulty: 2
    },
    {
      id: 'yaobian', name: '建盏曜变（极难）', cls: 'classic', era: '南宋 · 传世三件', place: '福建建阳 · 水吉',
      color: { base: '#1d1a1a', deep: '#0f0d0d', hi: '#8f7fb0' },
      sheen: 'gloss', texture: 'yaobian', heat: 'reduction-strong',
      firing: { tmin: 1330, tmax: 1380, slow: true },
      recipe: [
        { name: '高铁釉（Fe2O3 8–12%）', origin: '水吉红土', process: '水簸至极细' },
        { name: '极薄釉层', origin: '—', process: '一次浸釉，厚 0.6 mm 以内' },
        { name: '极窄温度窗', origin: '—', process: '1320–1350℃ 保温 20–40 min，缓冷' }
      ],
      note: '曜变是窑火与铁的偶然：黑色釉面浮着一圈圈蓝紫光晕，全世界完整传世仅三件。成功率极低。',
      difficulty: 6, random: 0.8
    },
    {
      id: 'miaose', name: '越窑秘色', cls: 'classic', era: '唐–五代', place: '浙江慈溪 · 上林湖',
      color: { base: '#b7c6ae', deep: '#96ab92', hi: '#dde7d2' },
      sheen: 'gloss', texture: 'none', heat: 'reduction',
      firing: { tmin: 1180, tmax: 1240, slow: true },
      recipe: [
        { name: '越州瓷石', origin: '上林湖本地瓷石', process: '粉碎淘洗，胎偏灰青' },
        { name: '草木灰釉', origin: '本地松柴灰', process: '淋洗陈腐，薄施' },
        { name: '还原焰', origin: '—', process: '强还原烧成，釉色如湖水' }
      ],
      note: '"九秋风露越窑开，夺得千峰翠色来"。秘色是一种灰青里透绿的薄釉，温润含蓄。',
      difficulty: 4
    },
    {
      id: 'shufu', name: '枢府卵白', cls: 'classic', era: '元', place: '江西景德镇 · 湖田',
      color: { base: '#ece5d3', deep: '#dcd2ba', hi: '#fbf6e8' },
      sheen: 'satin', texture: 'none', heat: 'reduction',
      firing: { tmin: 1240, tmax: 1300, slow: false },
      recipe: [
        { name: '瓷石 + 高岭', origin: '景德镇二元胎', process: '练泥成型' },
        { name: '含钾釉料', origin: '本地釉石', process: '薄施，釉色乳浊如卵壳' }
      ],
      note: '卵白釉微闪青灰，失透温润，元代枢密院定烧器常带"枢府"款。',
      difficulty: 3
    },
    {
      id: 'fenqing', name: '龙泉粉青', cls: 'classic', era: '南宋', place: '浙江龙泉 · 大窑',
      color: { base: '#a9bda6', deep: '#87a086', hi: '#d8e4cd' },
      sheen: 'satin', texture: 'crackle-fine', heat: 'reduction',
      firing: { tmin: 1230, tmax: 1290, slow: true },
      recipe: [
        { name: '釉果', origin: '龙泉瓷石', process: '水碓舂细淘洗' },
        { name: '紫金土', origin: '大窑', process: '研磨调铁 0.4–0.8%' },
        { name: '釉灰', origin: '石灰 + 草木灰', process: '陈腐后分层施釉' }
      ],
      note: '粉青比梅子青浅，像蒙了一层粉，釉面半失透，光从里面透出来。',
      difficulty: 4
    },
    {
      id: 'douqing', name: '豆青', cls: 'classic', era: '明–清', place: '景德镇 / 龙泉',
      color: { base: '#8ba37d', deep: '#6c8460', hi: '#c2d2ad' },
      sheen: 'gloss', texture: 'none', heat: 'reduction',
      firing: { tmin: 1250, tmax: 1300, slow: false },
      recipe: [
        { name: '基础青釉', origin: '釉果 + 釉灰', process: '配入较多铁着色' },
        { name: '氧化铁', origin: '赭石', process: '研磨 1% 左右' }
      ],
      note: '豆青色深于粉青，如豆荚初熟，清代多施于大件陈设瓷。',
      difficulty: 3
    },
    {
      id: 'yuebai', name: '钧窑月白', cls: 'classic', era: '北宋–金', place: '河南禹州 · 神垕',
      color: { base: '#cfd2cf', deep: '#aeb4b0', hi: '#f2f3ee' },
      sheen: 'satin', texture: 'flambe-soft', heat: 'reduction',
      firing: { tmin: 1250, tmax: 1290, slow: false },
      recipe: [
        { name: '钧釉基础料', origin: '本地瓷石 + 长石', process: '球磨' },
        { name: '少量铜', origin: '铜花', process: '0.2% 以下，呈乳白蓝晕' },
        { name: '乳浊剂', origin: '石英/磷灰石', process: '析出微晶使釉失透' }
      ],
      note: '月白是钧窑的乳浊基调，蓝白如云；偶带紫红沁斑，即为上品。',
      difficulty: 4
    },
    {
      id: 'lujun', name: '炉钧釉', cls: 'classic', era: '清雍正–乾隆', place: '江西景德镇',
      color: { base: '#7e8a86', deep: '#5c6a66', hi: '#b9c6bd' },
      sheen: 'gloss', texture: 'flambe', heat: 'reduction',
      firing: { tmin: 1200, tmax: 1260, slow: true },
      recipe: [
        { name: '仿钧釉料', origin: '窑内配制', process: '高温炉内二次挂釉' },
        { name: '铜、钴着色', origin: '金属氧化物', process: '形成红蓝交织斑片' }
      ],
      note: '炉钧是景德镇仿钧之作，釉面流淌如熔融，红紫蓝绿交织，有"炉钧四柱"之说。',
      difficulty: 5, random: 0.3
    },
    {
      id: 'chayemo', name: '茶叶末釉', cls: 'classic', era: '清', place: '景德镇 / 淄博',
      color: { base: '#6f6a48', deep: '#524e34', hi: '#9a9366' },
      sheen: 'satin', texture: 'speckle', heat: 'oxidation',
      firing: { tmin: 1220, tmax: 1280, slow: true },
      recipe: [
        { name: '高铁高镁釉', origin: '釉石 + 滑石', process: '球磨混匀' },
        { name: '铁、镁结晶', origin: '氧化物', process: '缓冷析出黄绿细小晶点' }
      ],
      note: '釉面满布黄绿细小晶点，如茶叶碎末；结晶靠缓冷，急冷则成普通褐釉。',
      difficulty: 4
    },
    {
      id: 'tiexiu', name: '铁锈花（黑釉锈斑）', cls: 'classic', era: '宋', place: '磁州窑 / 山西诸窑',
      color: { base: '#332c24', deep: '#1f1a15', hi: '#8a5a2e' },
      sheen: 'gloss', texture: 'rust', heat: 'oxidation',
      firing: { tmin: 1260, tmax: 1320, slow: false },
      recipe: [
        { name: '黑釉底', origin: '高铁釉料', process: '浸釉一层' },
        { name: '富铁斑料', origin: '赭石 / 铁锈土', process: '画花后高温析出褐斑' }
      ],
      note: '黑釉上洒画高铁料，烧成析出铁锈红褐斑纹，豪放质朴，北方民窑风。',
      difficulty: 4
    },
    {
      id: 'langyao', name: '郎窑红', cls: 'classic', era: '清康熙', place: '江西景德镇',
      color: { base: '#9a342c', deep: '#6d1f1a', hi: '#d98a72' },
      sheen: 'gloss', texture: 'none', heat: 'reduction',
      firing: { tmin: 1280, tmax: 1320, slow: false },
      recipe: [
        { name: '铜红釉', origin: '氧化铜 0.5–1%', process: '研细配入基础釉' },
        { name: '高温还原', origin: '—', process: '还原段铜呈鲜红，口沿露白"灯草边"' }
      ],
      note: '郎窑红浓艳如牛血，玻璃质感强，流釉至足止；"要想红，工夫穷"，烧成率低。',
      difficulty: 6, random: 0.35
    },
    {
      id: 'jiangdou', name: '豇豆红', cls: 'classic', era: '清康熙', place: '江西景德镇',
      color: { base: '#b56a63', deep: '#8f4742', hi: '#e6b3a6' },
      sheen: 'satin', texture: 'speckle', heat: 'reduction',
      firing: { tmin: 1230, tmax: 1280, slow: true },
      recipe: [
        { name: '淡铜红釉', origin: '微量铜', process: '薄施多层' },
        { name: '吹釉', origin: '—', process: '吹釉数层，烧成红绿相映' }
      ],
      note: '豇豆红是浅粉红中隐现绿苔点，娇嫩温润，多做小件文房与瓶尊。',
      difficulty: 5
    },
    {
      id: 'jilan', name: '霁蓝釉', cls: 'classic', era: '明–清', place: '江西景德镇',
      color: { base: '#2f4470', deep: '#1f2f52', hi: '#6a82b0' },
      sheen: 'gloss', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1280, tmax: 1330, slow: false },
      recipe: [
        { name: '钴蓝料', origin: '钴土矿', process: '研细配入石灰碱釉' },
        { name: '基础釉', origin: '釉果 + 釉灰', process: '氧化烧成，色如雨后晴空' }
      ],
      note: '霁蓝深沉匀净，祭天用器；与祭红、白釉合称明代三大单色釉。',
      difficulty: 3
    },
    {
      id: 'qipi', name: '茄皮紫釉', cls: 'classic', era: '明–清', place: '江西景德镇',
      color: { base: '#5c4470', deep: '#403052', hi: '#8d72a0' },
      sheen: 'gloss', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1200, tmax: 1260, slow: false },
      recipe: [
        { name: '锰紫料', origin: '氧化锰', process: '配入铅釉或石灰釉' },
        { name: '着色控制', origin: '—', process: '锰量决定紫的深浅' }
      ],
      note: '茄皮紫以锰着色，色如茄皮，深紫透亮；低温釉者多作陈设。',
      difficulty: 3
    },
    {
      id: 'youlihong', name: '釉里红（釉下铜红）', cls: 'classic', era: '元–明', place: '江西景德镇',
      color: { base: '#f0ece1', deep: '#e2ddcf', hi: '#fbf8ef' },
      sheen: 'gloss', texture: 'youlihong', heat: 'reduction',
      firing: { tmin: 1280, tmax: 1330, slow: false },
      recipe: [
        { name: '铜红料', origin: '氧化铜', process: '研细水选，画于生坯' },
        { name: '透明釉', origin: '釉果 + 釉灰', process: '罩釉后高温还原一次烧成' }
      ],
      note: '釉里红与青花工艺相同，只是把钴换成铜；铜极易烧飞，发色纯正者难得。',
      difficulty: 5, random: 0.25
    },
    {
      id: 'fencai', name: '粉彩（釉上柔彩）', cls: 'classic', era: '清康熙–雍正', place: '江西景德镇',
      color: { base: '#f3eee2', deep: '#e6ddcb', hi: '#fffdf7' },
      sheen: 'gloss', texture: 'fencai', heat: 'oxidation',
      firing: { tmin: 720, tmax: 780, slow: false },
      recipe: [
        { name: '白瓷胎', origin: '先高温烧成白瓷', process: '釉面光洁方可彩绘' },
        { name: '玻璃白 + 色料', origin: '含砷熔块', process: '打底洗染，色彩粉润' },
        { name: '二次烤花', origin: '彩炉', process: '750℃ 左右低温固定彩料' }
      ],
      note: '粉彩靠玻璃白打底洗出浓淡，立体感强；必须二次低温烤烧，否则彩料脱落。',
      difficulty: 4, secondFire: true
    },
    {
      id: 'wucai', name: '五彩（釉上硬彩）', cls: 'classic', era: '明嘉靖–万历', place: '江西景德镇',
      color: { base: '#f2ecdf', deep: '#e4dcc9', hi: '#fffaf0' },
      sheen: 'gloss', texture: 'wucai', heat: 'oxidation',
      firing: { tmin: 750, tmax: 820, slow: false },
      recipe: [
        { name: '高温白瓷', origin: '—', process: '先烧成' },
        { name: '红、绿、黄、紫彩料', origin: '矿物色料', process: '平涂勾线，二次烤花' }
      ],
      note: '五彩线条刚劲、色块平涂，与粉彩的柔润相对；同样需要二次烤花。',
      difficulty: 4, secondFire: true
    },
    {
      id: 'heiyou', name: '黑釉（乌金釉）', cls: 'classic', era: '宋–清', place: '建阳 / 景德镇',
      color: { base: '#26221f', deep: '#141210', hi: '#5a5048' },
      sheen: 'gloss', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1260, tmax: 1320, slow: false },
      recipe: [
        { name: '高铁釉料', origin: '含铁 6% 以上', process: '水簸提纯' },
        { name: '草木灰', origin: '松柴灰', process: '助熔，釉面黑亮如镜' }
      ],
      note: '乌金釉黑中泛青褐光，胎薄者口沿透褐；是兔毫、油滴、曜变的底色。',
      difficulty: 3
    },
    {
      id: 'tonglv', name: '铜绿釉（现代）', cls: 'modern', era: '2000s–', place: '工作室 / 设计窑',
      color: { base: '#4f8a6a', deep: '#356549', hi: '#8fc4a4' },
      sheen: 'satin', texture: 'none', heat: 'oxidation',
      firing: { tmin: 1150, tmax: 1220, slow: false },
      recipe: [
        { name: '铜着色基础釉', origin: '工业铜氧化物', process: '球磨，氧化呈绿' },
        { name: '易熔熔块', origin: '硼硅熔块', process: '低温烧成，色饱和' }
      ],
      note: '现代茶器常用的明快绿釉，氧化焰呈色稳，还原则转灰转红。',
      difficulty: 2
    }
  ],

  /* ============ 三、窑炉 ============ */
  kilns: [
    {
      id: 'dragon', name: '龙窑', place: '浙江龙泉 / 福建建阳', fuel: '松柴',
      tmax: 1400, control: 3, evenness: 2.5, capacity: '大（数百件）', length: '30–80 m',
      atm: '还原（波动大）', note: '依山坡而建，火从窑头烧到窑尾，升温快、气氛不稳，是建盏与龙泉青瓷的老窑。',
      pos: ['窑头 · 强还原', '窑身中段 · 最稳', '窑尾 · 氧化偏弱']
    },
    {
      id: 'mantou', name: '馒头窑', place: '河北磁县 / 河南禹州', fuel: '煤 / 柴',
      tmax: 1350, control: 4, evenness: 3.2, capacity: '中（数十件）', length: '直径 3–5 m',
      atm: '可调还原', note: '半倒焰，火在窑顶折返而下，北方磁州窑、钧窑多用。控温比龙窑稳，但烟尘大。',
      pos: ['火膛近处 · 过火', '窑室中部 · 均匀', '后壁 · 温度低']
    },
    {
      id: 'zhen', name: '镇窑（蛋形窑）', place: '江西景德镇', fuel: '松柴',
      tmax: 1380, control: 4, evenness: 4.5, capacity: '极大（千件以上）', length: '长 18 m，高 6 m',
      atm: '还原平稳', note: '清代景德镇主力窑，窑身如蛋，火焰长而柔，升温曲线平缓，最出细白瓷。',
      pos: ['窑前 · 高温', '窑中 · 最佳', '窑后 · 略低']
    },
    {
      id: 'gourd', name: '葫芦窑', place: '江西景德镇（明）', fuel: '松柴',
      tmax: 1360, control: 3.5, evenness: 3.8, capacity: '大', length: '长 10–14 m',
      atm: '还原', note: '明代窑形，前室小后室大，像葫芦。过渡形态，如今多作复烧。',
      pos: ['前室 · 高', '后室 · 稳', '窑尾 · 低']
    },
    {
      id: 'gas', name: '气窑（梭式窑）', place: '现代工作室', fuel: '液化气',
      tmax: 1400, control: 5, evenness: 5, capacity: '小–中', length: '1–4 m³',
      atm: '氧化/还原可切', note: '现代最常用。升温可编程，气氛靠风门与燃气比例切换，适合小批量精品。',
      pos: ['上层 · 偏氧', '中层 · 均匀', '下层 · 略低']
    },
    {
      id: 'electric', name: '电窑', place: '教学 / 工作室', fuel: '电阻丝',
      tmax: 1300, control: 5, evenness: 5, capacity: '小–中', length: '0.5–2 m³',
      atm: '氧化（洁净）', note: '精度最高、无灰无烟，但很难做真正还原。做铜红、梅子青要放还原盒（碳化硅+木炭）。',
      pos: ['上层 · 略高', '中层 · 均匀', '下层 · 略低']
    },
    {
      id: 'raku', name: '乐烧桶窑', place: '日本 / 现代陶艺', fuel: '液化气',
      tmax: 1100, control: 3, evenness: 1.5, capacity: '1–3 件', length: '小型桶窑',
      atm: '急冷还原', note: '烧到 900–1000℃ 即取出，埋入锯末报纸还原，急冷。开片密、金属彩，但不耐用、不盛热汤。',
      pos: ['近火 · 极快', '中位', '远火 · 不足']
    },
    {
      id: 'anagama', name: '穴窑（柴烧）', place: '现代柴烧工作室', fuel: '木柴',
      tmax: 1350, control: 2, evenness: 1.5, capacity: '数十件', length: '长 3–6 m',
      atm: '强还原 + 落灰', note: '连续烧 3–5 天，不施釉也有落灰釉。每件都不同，靠"火路"决定。',
      pos: ['火膛口 · 落灰厚', '中段 · 火痕', '烟囱侧 · 灰薄']
    }
  ],

  /* ============ 四、成型器形 ============ */
  shapes: [
    { id: 'meiping', name: '梅瓶', hw: 1.45, open: false, note: '小口、丰肩、瘦底，宋代酒器，最考拉坯的"提"与"收"。' },
    { id: 'yuhuchun', name: '玉壶春瓶', hw: 1.32, open: false, note: '撇口、细颈、垂腹，曲线舒展，宋元陈设与酒器皆有。' },
    { id: 'guan', name: '罐', hw: 1.0, open: true, note: '大口、鼓腹，拉坯入门器形。' },
    { id: 'zun', name: '尊', hw: 1.05, open: true, note: '敞口、鼓腹、高圈足，礼器气度，壁厚要匀。' },
    { id: 'shiliu', name: '石榴尊', hw: 1.0, open: false, note: '腹分瓣如石榴，口沿开裂成瓣，贴塑与分瓣最考手。' },
    { id: 'huaping', name: '长颈花器', hw: 1.8, open: false, note: '细长颈，插一枝枯枝，考验拉坯的稳定性。' },
    { id: 'huagu', name: '花觚', hw: 1.5, open: true, note: '口、腹、足三段外撇，仿古铜器，薄胎易变形。' },
    { id: 'gaiwan', name: '盖碗', hw: 0.62, open: true, note: '碗、盖、托三件合一，盖沿与碗口要严丝合缝。' },
    { id: 'wan', name: '碗', hw: 0.55, open: true, note: '敞口、浅身，看壁厚匀不匀。' },
    { id: 'zhan', name: '茶盏', hw: 0.6, open: true, note: '口大底小，建盏形，厚胎。' },
    { id: 'bei', name: '压手杯', hw: 0.65, open: true, note: '口沿外撇、腹深，握在手里"压手"。' },
    { id: 'gongdao', name: '公道杯', hw: 0.55, open: true, note: '茶海，腹浅流平，口沿要圆，便于均分茶汤。' },
    { id: 'die', name: '碟', hw: 0.28, open: true, note: '极浅广口，最容易烧塌变形。' },
    { id: 'pan', name: '盘', hw: 0.22, open: true, note: '浅腹广口，最容易烧变形。' },
    { id: 'xi', name: '笔洗', hw: 0.4, open: true, note: '圆腹浅口，文房盛水洗笔，常配刻花。' },
    { id: 'bitong', name: '笔筒', hw: 0.95, open: true, note: '直壁圆筒，文房器，最适合贴塑与镂空。' },
    { id: 'hu', name: '茶壶', hw: 0.8, open: false, note: '壶身、流、把、盖四件合一，接坯最考手。' },
    { id: 'bo', name: '钵', hw: 0.7, open: true, note: '敛口圆腹，敦厚稳当，禅意茶器常用。' }
  ],

  /* ============ 四之二、装饰工艺 ============ */
  decorTechs: [
    { id: 'none', name: '素面', stage: '—', need: '不施装饰，全靠器形与釉色说话。', note: '最好的装饰是不装饰。单色釉的高下，全在釉与形。' },
    { id: 'kehua', name: '刻花', stage: '半干坯', need: '斜刀入坯，刻出纹样凹线，施透明釉后刻痕积釉显色。', note: '刀要稳、线要连；刻太深会伤胎，烧成易沿纹路开裂。' },
    { id: 'huahua', name: '划花', stage: '半干坯', need: '尖器在坯上划出细线，比刻花浅，线条灵动。', note: '划花多配篦梳纹，一道一道排得齐不齐，全看手腕。' },
    { id: 'yinhua', name: '印花', stage: '半干坯', need: '陶范压印出规整纹样，批量一致，深浅均匀。', note: '模印要一次压正，偏了就会出现半幅纹样。' },
    { id: 'tihua', name: '剔花', stage: '化妆土', need: '胎上先施白色化妆土，干后剔去地子，露出深色胎。', note: '磁州窑看家本领：黑白两色靠刀工分界，剔得越净越精神。' },
    { id: 'tiezhu', name: '贴塑', stage: '半干坯', need: '泥片、泥条、小泥丸贴在器表，堆出花叶、兽首、铺首。', note: '贴塑与胎体含水率要一致，接缝压不实，烧成必脱。' },
    { id: 'loukong', name: '镂空', stage: '半干坯', need: '钻透壁体成孔，透气透光，最费工也最易裂。', note: '镂空处壁厚骤变，干燥与升温都要更慢，风险最高。' },
    { id: 'xiaocai', name: '釉下彩', stage: '生坯', need: '彩料画在生坯上，罩透明釉一次高温烧成，色在釉下。', note: '青花、釉里红属此类；料浓了发黑，料淡了发灰，全靠分水。' },
    { id: 'shangcai', name: '釉上彩', stage: '烧成白瓷', need: '先烧白瓷，再在釉面彩绘，二次低温烤花固定。', note: '粉彩、五彩属此类；不二次烤烧，彩料一摸就掉。' },
    { id: 'miaojin', name: '描金', stage: '烧成白瓷', need: '金彩沿纹样勾线，二次低温烤花，华贵但易磨损。', note: '金彩怕磕碰与酸碱，陈设器宜，盛热食器不宜。' },
    { id: 'jiaotai', name: '绞胎', stage: '练泥', need: '两色泥揉绞相间，纹理入胎，断面可见，不是画上去的。', note: '纹理随揉绞走向，每一件都不同；两色泥收缩要匹配。' }
  ],

  decorPatterns: [
    { id: 'chanzhilian', name: '缠枝莲', note: '枝蔓连绵不断，莲花居中，传统最常见的吉祥纹样。' },
    { id: 'juancao', name: '卷草纹', note: 'S 形卷叶连续展开，常作边饰，绕器一周。' },
    { id: 'zhezhi', name: '折枝花卉', note: '一枝一花一苞，留白多，文人气重。' },
    { id: 'lianban', name: '莲瓣纹', note: '仰覆莲瓣分层排列，多用于腹部与近足处。' },
    { id: 'kaiguang', name: '开光', note: '器表留出圆形或海棠形区域，内画山水花鸟。' },
    { id: 'yugao', name: '鱼藻纹', note: '游鱼穿水草，灵动活泼，碗盏内壁常见。' },
    { id: 'meilan', name: '梅竹双清', note: '梅枝疏斜、竹叶清瘦，文人茶器常用。' },
    { id: 'baoxiang', name: '宝相花', note: '程式化的团花，花瓣对称饱满，富丽庄重。' },
    { id: 'huiwen', name: '回纹弦线', note: '几何回纹与弦纹相间，素净克制，做边饰。' },
    { id: 'long', name: '云龙纹', note: '龙身穿行云间，气势足，官窑与陈设器多见。' },
    { id: 'huaniao', name: '花鸟', note: '折枝上栖鸟，设色明丽，釉上彩最擅长。' },
    { id: 'shanshui', name: '山水小景', note: '远山近水小景入开光，最见画意。' }
  ],

  /* 釉下/釉上彩料 */
  palette: [
    { id: 'blue', name: '钴蓝（青花）', base: '#2c4a7c', note: '钴料还原烧成呈宝石蓝；苏麻离青浓处有铁锈斑。' },
    { id: 'red', name: '铜红（釉里红）', base: '#9c3a32', note: '铜在还原下呈红，极易烧飞，十窑九不成。' },
    { id: 'tie', name: '铁褐（铁锈花）', base: '#5a3a24', note: '高铁料画在黑釉上，高温析出褐红花斑。' },
    { id: 'green', name: '铜绿', base: '#3f7a5a', note: '氧化气氛下铜呈绿，釉上彩常用。' },
    { id: 'gold', name: '金彩', base: '#b98f3e', note: '描金勾线，二次低温烤花。' },
    { id: 'pastel', name: '粉彩柔色', base: '#c98a8a', note: '玻璃白打底，色彩粉润柔和，釉上彩典型。' }
  ],

  /* ============ 五、缺陷 ============ */
  defects: [
    { id: 'bubble', name: '釉泡 / 坯泡', cause: '练泥不到位，泥中裹气；升温过快气体来不及排出', look: '釉面鼓起小泡，破后成凹坑' },
    { id: 'pinhole', name: '棕眼 / 针孔', cause: '釉料未陈腐、施釉过厚、坯体含水', look: '釉面密密麻麻小孔，像橘皮' },
    { id: 'crawl', name: '缩釉', cause: '釉与胎结合差、坯面有油污、釉层过厚', look: '釉面缩成一团，露出光胎' },
    { id: 'run', name: '流釉', cause: '过烧、釉层过厚、升温太快', look: '釉垂到足部，粘住垫饼' },
    { id: 'warp', name: '变形', cause: '胎薄、装匣不正、高温荷重', look: '器身歪斜，口沿不圆' },
    { id: 'crack', name: '开裂 / 炸坯', cause: '阴干不透、升温过猛、厚薄悬殊', look: '坯体裂开，甚至炸成几片' },
    { id: 'smoke', name: '烟熏', cause: '还原过早、排烟不畅、窑内积碳', look: '釉面发灰发黑，胎体吸碳' },
    { id: 'under', name: '欠烧（生烧）', cause: '温度不足、保温不够', look: '胎体吸水、敲声闷哑、釉面失光' },
    { id: 'over', name: '过烧', cause: '温度过高、保温过久', look: '器身塌软、釉面沸腾、颜色跑掉' },
    { id: 'stain', name: '落渣 / 粘窑', cause: '匣钵不净、垫饼未撒粉', look: '底足粘砂，或釉面粘一粒窑渣' },
    { id: 'color', name: '发色偏', cause: '气氛不对、釉料含铁偏差', look: '青瓷发黄、铜红发绿、白瓷发灰' },
    { id: 'crazed', name: '开片过密', cause: '冷却过快、釉胎膨胀差过大', look: '满身碎线，像旱地' },
    { id: 'blind', name: '芒口（口沿无釉）', cause: '覆烧工艺所致，口沿刮釉', look: '口沿一圈毛涩' },
    { id: 'peel', name: '彩料脱落', cause: '釉上彩/描金未二次烤烧，彩料未熔入釉面', look: '纹样成片掉色、露出底下白釉' }
  ],

  /* ============ 六、知识档案 ============ */
  articles: [
    {
      title: '二元配方：瓷石 + 高岭土',
      body: '景德镇元代以后的核心工艺。瓷石含绢云母与石英，可塑性好、助熔，但高温易变形；高岭土铝高、耐火，但单独不可塑。二者按 3:7 到 5:5 配比，既好拉坯、又能烧大件。配比越偏高岭，胎越"耐火"、越不易变形，但可塑性下降、收缩变小；偏高瓷石则反之。'
    },
    {
      title: '釉灰：草木灰为什么要"陈腐"',
      body: '釉灰是石灰与狼箕草（蕨类）烧灰的混合物，提供钙质助熔剂。新灰碱性重、颗粒活跃，直接配釉会"缩釉""针孔"。传统做法是把灰堆起来淋洗、陈腐数月，让可溶碱流失、颗粒熟化，釉浆才稳。'
    },
    {
      title: '开片是怎么来的',
      body: '釉的热膨胀系数大于胎，冷却时釉收缩更多，被胎"拉住"，于是产生拉应力网格。冷却越快、釉越厚、胎釉差越大，开片越密。哥窑的"金丝铁线"：先出深色铁线（釉裂渗入胎中铁质），再经岁月沁入黄褐金丝。'
    },
    {
      title: '烧成三段：氧化分解—还原—高火保温',
      body: '0–600℃ 排除吸附水与结构水，必须慢（每小时 30–60℃），否则炸坯；600–1000℃ 氧化分解碳酸盐、硫化物，需氧气充足，否则后期烟熏；1000℃ 以后转还原（气氛中 CO 增多），铁从三价变二价，青瓷才青、铜红才红；最后高火保温让釉流动、气泡排出，再缓冷。'
    },
    {
      title: '气泡：可见的"手艺账"',
      body: '泥料中的空气、有机物燃烧产生的气体、釉料分解的气体，都会在釉中形成气泡。练泥时真空度不够、揉泥次数少，气泡就留在坯里；升温过快，气泡来不及浮出釉面。釉泡破后留下棕眼，是最常见也最诚实的缺陷。'
    },
    {
      title: '收缩率与变形',
      body: '泥料干燥收缩 4–8%，烧成再收缩 3–6%，总收缩 8–14%（紫砂、德化白更大）。器形越高、壁越薄越易变形。对抗办法：泥料陈腐充分、壁厚均匀、装匣垫平、升温后期慢、避免局部过火。'
    },
    {
      title: '匣钵：为什么瓷器要"住单间"',
      body: '匣钵是耐火泥做的容器，把坯体罩住，隔开火焰与灰渣。它让窑内温度更均匀、避免落灰粘釉，也支撑薄胎不塌。装匣时要垫垫饼、撒石英粉或谷壳灰，防止釉粘底。'
    },
    {
      title: '气氛：氧化与还原',
      body: '氧化焰（氧气充足）：铁呈三价，发黄、发红褐。还原焰（缺氧、CO 多）：铁呈二价，青瓷发青、铜红发红；但还原过早或过强，碳素沉积会造成烟熏、发灰。现代气窑靠风门与燃气比例切换，电窑只能靠还原盒"局部还原"。'
    },
    {
      title: '釉下彩与釉上彩',
      body: '釉下彩（青花、釉里红）：彩绘在生坯上，罩釉后 1300℃ 一次烧成，色在釉下，永不磨蚀。釉上彩（粉彩、五彩）：先烧白瓷，再在釉面上彩绘，700–800℃ 低温烤花，色彩丰富但可能磨损。'
    },
    {
      title: '日用瓷的安全底线',
      body: '铅、镉溶出是日用陶瓷的核心安全指标，须符合 GB 4806.4《食品安全国家标准 陶瓷制品》。釉越亮、越低温、越含铅镉，风险越高。现代无铅熔块釉以硼硅替代铅，是更安全的选择。'
    }
  ]
};

/* 烧成曲线预设 */
TY.CURVES = {
  'slow-reduce': { name: '慢火还原（青瓷）', segs: [
    { to: 600, rate: 45, hold: 30, atm: 'ox' },
    { to: 1000, rate: 60, hold: 20, atm: 'ox' },
    { to: 1280, rate: 40, hold: 45, atm: 'red' },
    { to: 1280, rate: 0, hold: 20, atm: 'red' }
  ] },
  'fast-ox': { name: '快烧氧化（白瓷）', segs: [
    { to: 700, rate: 90, hold: 15, atm: 'ox' },
    { to: 1300, rate: 110, hold: 20, atm: 'ox' },
    { to: 1300, rate: 0, hold: 10, atm: 'ox' }
  ] },
  'hare': { name: '建盏强还原', segs: [
    { to: 800, rate: 80, hold: 15, atm: 'ox' },
    { to: 1200, rate: 70, hold: 15, atm: 'red' },
    { to: 1340, rate: 45, hold: 40, atm: 'red' },
    { to: 1340, rate: 0, hold: 30, atm: 'red' }
  ] },
  'crystal': { name: '结晶釉慢冷', segs: [
    { to: 900, rate: 70, hold: 20, atm: 'ox' },
    { to: 1260, rate: 50, hold: 30, atm: 'ox' },
    { to: 1100, rate: -8, hold: 60, atm: 'ox' }
  ] }
};
