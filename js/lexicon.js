/* ============================================================
   lexicon.js — 一个人的索引（数据）
   ------------------------------------------------------------
   词条全部来自《瀚海撷星》三百篇：
     w        词条名（索引里显示的中文）
     en       英文对应
     cat      类目 id（people / places / things / food / animals / sky / matters）
     re       匹配用的正则（字面量的或，长的放前面）
     gloss    一句话释义（中文）
     glossEn  一句话释义（英文）
     links    可选的「在别处」跳转（{ zh, en, href }）
   改词条只改这个文件；数量、另见、摘句都是页面自己算的。
   ============================================================ */
window.LEXICON = {
  categories: [
    { id: 'people',  zh: '人',   en: 'People',       hint: '家里的人，学校里的人',           hintEn: 'Family, and the people at school' },
    { id: 'places',  zh: '地方', en: 'Places',       hint: '院子、楼道、学校和河',           hintEn: 'Courtyard, stairwell, school and river' },
    { id: 'things',  zh: '物件', en: 'Things',       hint: '门、车、纸、灯和钉子',           hintEn: 'Doors, bikes, paper, lamps and nails' },
    { id: 'food',    zh: '吃的', en: 'Food',         hint: '糖、西瓜和油饼摊',               hintEn: 'Sweets, watermelon and the pancake stall' },
    { id: 'animals', zh: '动物', en: 'Animals',      hint: '狗、鱼和鸡',                     hintEn: 'Dogs, fish and chickens' },
    { id: 'sky',     zh: '天地', en: 'Sky & Season', hint: '风、雨、太阳和冬天',             hintEn: 'Wind, rain, sun and winter' },
    { id: 'matters', zh: '事',   en: 'Matters',      hint: '钱、声音、名字和怕',             hintEn: 'Money, sound, names and fear' }
  ],

  terms: [
    /* ---------------- 人 ---------------- */
    {
      w: '母亲', en: 'Mother', cat: 'people',
      re: '母亲|我妈|妈妈|(?<!爸)妈',
      gloss: '在纺织厂敲字的人。手麻了就盼停电；晚上回来，还要在蜡面纸上写七八十页关于我的日记。',
      glossEn: 'She typed at the textile mill; when her hands went numb she prayed for a power cut. At night she filled seventy or eighty pages of waxed paper with me.'
    },
    {
      w: '父亲', en: 'Father', cat: 'people',
      re: '父亲|我爸|爸爸',
      gloss: '教了半辈子书的老师。九七年第一个月工资四十块；骑摩托从姜庄回城，路上看见塑料瓶就停下来捡。',
      glossEn: 'A schoolteacher for half his life. His first month’s pay, in 1997, was forty yuan; riding home from Jiangzhuang he stopped for every plastic bottle.'
    },
    {
      w: '老师', en: 'Teacher', cat: 'people',
      re: '老师|班主任',
      gloss: '午睡时谁睁眼就拍一下；吃饭时谁碗里剩了就站在谁旁边。也是把那句「再来」说了一遍又一遍的人。',
      glossEn: 'She tapped any child whose eyes opened at nap-time, and stood in silence beside any bowl not emptied. Hers too was the voice that said, again, and again: again.'
    },
    {
      w: '姥爷', en: 'Grandfather', cat: 'people',
      re: '姥爷',
      gloss: '把我抱得高过狗头、徒手掰开自行车辐条的人。七十岁了，说起河里有鱼，眼睛还会亮。',
      glossEn: 'He lifted me high above the dogs and bent the bicycle spokes back with his bare hands. At seventy, speaking of fish in the river, his eyes still shone.'
    },
    {
      w: '姥姥', en: 'Grandmother', cat: 'people',
      re: '姥姥',
      gloss: '蹬三轮车接我的人。那个坡太陡，她得下来推；车斗里放一只红塑料凳。',
      glossEn: 'She pedalled the tricycle to fetch me. That slope was so steep she had to get down and push; a little red plastic stool rode in the basket.'
    },
    {
      w: '奶奶', en: 'Paternal grandmother', cat: 'people',
      re: '奶奶',
      gloss: '从大牟家骑摩托送钱来的人。生我的钱，是爷爷奶奶送来才交上的。',
      glossEn: 'She came by motorbike from Damoujia with the money. My first bill — the one for being born — was paid only when she and Grandfather arrived.'
    },
    {
      w: '爷爷', en: 'Paternal grandfather', cat: 'people',
      re: '爷爷',
      gloss: '有四个妹妹、一个弟弟；最大的那个大姑，小时候在水里游泳，淹死了。家里人说起来都很轻。',
      glossEn: 'Four sisters and a brother — and one more sister, the eldest, who drowned swimming when she was small. The family speak of her very lightly.'
    },
    {
      w: '同桌', en: 'The one beside me', cat: 'people',
      re: '同桌',
      gloss: '桌子中间有一道划痕当分界线；同桌那半边，总擦得比我的干净。',
      glossEn: 'A scratch down the desk divided our halves; the half beside me was always wiped cleaner than mine.'
    },

    /* ---------------- 地方 ---------------- */
    {
      w: '院子', en: 'Courtyard', cat: 'places',
      re: '院子|院里|院儿',
      gloss: '一到饭点，就有铝桶拖过水泥地的声音；桶一停，整个院子都是饭菜味。',
      glossEn: 'At mealtime an aluminium bucket was dragged across the concrete; when it stopped, the whole courtyard smelt of cooked food.'
    },
    {
      w: '楼道', en: 'Stairwell', cat: 'places',
      re: '楼道|楼梯间',
      gloss: '声控灯要跺一脚才亮；绿漆扶手摸久了露出锈。楼道白天也黑。',
      glossEn: 'The stair-light woke only to a stamped foot. Green paint wore through to rust on the rail. Even by day the stairwell was dark.'
    },
    {
      w: '教室', en: 'Classroom', cat: 'places',
      re: '教室',
      gloss: '黑板和墙之间有一道缝；老师喊一声「转身」，二十来把椅子一起转九十度。',
      glossEn: 'A gap stood between the blackboard and the wall. At the word “turn”, twenty chairs swung round together by ninety degrees.'
    },
    {
      w: '幼儿园', en: 'Kindergarten', cat: 'places',
      re: '幼儿园',
      gloss: '藏在两栋居民楼之间。通道墙根下一溜煤球印子；铁滑梯夏天烫屁股，冬天凉手。',
      glossEn: 'Tucked between two blocks of flats, with a row of coal-ball marks along the passage wall; an iron slide that burned in summer and froze in winter.'
    },
    {
      w: '纺织厂', en: 'Textile mill', cat: 'places',
      re: '纺织厂',
      gloss: '棉絮在光里飞，整间屋子「嗡——嗡——」地响。我妈带我去过一次，我站在门口不敢往里走。',
      glossEn: 'Cotton fluff drifted in the light and the whole room hummed. She took me once; I stood at the door and dared not go in.'
    },
    {
      w: '高密', en: 'Gaomi', cat: 'places',
      re: '高密|潍坊|大牟家|姜庄',
      gloss: '故事长出来的地方。潍坊、大牟家、姜庄——从镇上到城里，摩托要骑四十分钟。',
      glossEn: 'Where these stories grow. Weifang, Damoujia, Jiangzhuang — from the town to the city is forty minutes on a motorbike.',
      links: [{ zh: '我 · 山东高密人', en: 'Myself · born in Gaomi', href: 'index.html#about' }]
    },
    {
      w: '河', en: 'The river', cat: 'places',
      re: '河',
      gloss: '石头砌的河堤很陡。姥爷在河里下笼子，抓两寸来长的净鱼；后来河里的鱼少见了。',
      glossEn: 'A steep embankment of stone. Grandfather set traps in the river for finger-long silver fish; in later years the fish grew scarce.'
    },
    {
      w: '城里', en: 'The city', cat: 'places',
      re: '城里|县城',
      gloss: '从镇上到城里，摩托要骑四十分钟；后来买房的钱，一部分是卖地来的。',
      glossEn: 'Forty minutes by motorbike from the town; and part of the money for a flat in the city came from selling the land.'
    },
    {
      w: '小学', en: 'Primary school', cat: 'places',
      re: '小学',
      gloss: '红砖墙头上架着一圈尖头铁围栏。放学出校门有三个方向，可是没有「北路队」。',
      glossEn: 'A red-brick wall crowned with pointed iron railings. Three roads led home from the school gate — but there was no North Road team.'
    },

    /* ---------------- 物件 ---------------- */
    {
      w: '门', en: 'The door', cat: 'things',
      re: '门',
      gloss: '上半截镶一整块玻璃的防盗门，边上的密封条老了，发黑。那扇门后来出过一件事。',
      glossEn: 'A security door with a single pane of glass in its upper half and seals gone black with age. Something happened behind that door once.',
      links: [{ zh: '房间（一扇藏起来的门）', en: 'The Chamber (a hidden door)', href: 'room.html' }]
    },
    {
      w: '摩托', en: 'Motorbike', cat: 'things',
      re: '摩托',
      gloss: '一脚踹下去才着的老车；冬天排气管先冒一股蓝烟。后来卖了，只记得它的「嗡」。',
      glossEn: 'An old bike that started only after a good kicking; in winter it coughed blue smoke first. Sold later; only the hum remains.'
    },
    {
      w: '玻璃', en: 'Glass', cat: 'things',
      re: '玻璃',
      gloss: '门上的玻璃。那个晚上，碎玻璃是往里飞的；后来门框上钉了一块没刷漆的木板，露着三个钉。',
      glossEn: 'The pane in the door. That night the glass flew inward; a bare plank was nailed across the hole, three nail-heads showing.'
    },
    {
      w: '灯', en: 'Lamp', cat: 'things',
      re: '灯',
      gloss: '声控灯要跺一脚才亮；楼道里的灯从门缝照进来，直直打在对面的墙上。',
      glossEn: 'The stair-light woke to a stamp; through the gap of the door a beam fell straight upon the far wall.'
    },
    {
      w: '课桌', en: 'Desk', cat: 'things',
      re: '课桌|桌子|桌',
      gloss: '桌面中间有一道划痕分界线；转身九十度以后，同桌就在背后，看不见你，你也看不见他。',
      glossEn: 'A scratch divided the desk in two. Turned ninety degrees, the one beside you sat behind you, unseen and unseeing.'
    },
    {
      w: '瓶子', en: 'Bottles', cat: 'things',
      re: '瓶',
      gloss: '捡来的塑料瓶；一箱喝出毛病的小狗瓶；装满星星纸折的星星的玻璃罐头瓶。',
      glossEn: 'Plastic bottles picked up on the road; a box of little dog bottles that made me ill; glass jars filled with folded paper stars.'
    },
    {
      w: '铅笔', en: 'Pencil', cat: 'things',
      re: '铅笔',
      gloss: '半截铅笔芯扎进太阳穴，留了一小块灰。后来我跟人开玩笑，说我脑子进过铅。',
      glossEn: 'Half a pencil lead lodged in my temple and left a grey mark. I used to joke that my brain had been leaded.'
    },
    {
      w: '日记', en: 'Diary', cat: 'things',
      re: '日记',
      gloss: '写在一种很厚的蜡面纸上，颜色发黄。七八十页，全是我：今天会翻身了，今天哭到几点。',
      glossEn: 'Written on thick waxed paper gone yellow. Seventy or eighty pages, all of me: turned over today; cried till such an hour.'
    },
    {
      w: '照片', en: 'Photograph', cat: 'things',
      re: '照片|相片|相册|照相|拍照',
      gloss: '相册里最早的一张：我坐在塑料盆里，光着，头顶一撮毛，背后没写字也没有日期。',
      glossEn: 'The earliest in the album: me in a plastic basin, bare, a tuft on my head, nothing written on the back and no date.',
      links: [{ zh: '画册（九千八百零四张）', en: 'Atlas (nine thousand eight hundred and four)', href: 'atlas.html' }]
    },
    {
      w: '电视', en: 'Television', cat: 'things',
      re: '电视',
      gloss: '盖一块白布的电视，布上摆一只插两枝假花的塑料花瓶；还有一台永远在放、声音很小的柜台电视。',
      glossEn: 'A television under a white cloth, with a plastic vase of two false flowers on top; and a shop-counter set that played on and on, too low to hear.'
    },
    {
      w: '电话', en: 'Telephone', cat: 'things',
      re: '电话|手机',
      gloss: '那会儿家里没有电话。她问清了楼，直接上楼敲门。',
      glossEn: 'There was no telephone at home then. She asked the way, climbed the stairs, and knocked.'
    },
    {
      w: '钉子', en: 'Nail', cat: 'things',
      re: '钉子|钉',
      gloss: '钉进窗纸里压住纸的钉；钉进横梁、钉成一条线的钉。钉到后来，手艺就长在手上了。',
      glossEn: 'Nails that held paper to the window; nails driven in rows into a beam. After enough of them, the craft stayed in the hands.'
    },
    {
      w: '铁', en: 'Iron', cat: 'things',
      re: '铁',
      gloss: '铁门、铁滑梯、铁围栏、铁锅、铁皮挡板。这个地方好像什么都是铁做的。',
      glossEn: 'Iron gates, iron slides, iron railings, iron woks, tin plates on a motorbike. It seemed everything here was made of iron.'
    },

    /* ---------------- 吃的 ---------------- */
    {
      w: '糖', en: 'Sweets', cat: 'food',
      re: '糖',
      gloss: '念得好，奖一颗；含在舌头底下不能嚼，一颗能含十来分钟。',
      glossEn: 'One sweet for a good reading; held under the tongue and never chewed, it lasted ten minutes or more.'
    },
    {
      w: '西瓜', en: 'Watermelon', cat: 'food',
      re: '西瓜',
      gloss: '切成月牙形的一瓣一瓣。红瓤啃干净，再啃白皮；白皮也甜，只是淡。',
      glossEn: 'Cut into crescent slices. Gnaw the red clean, then the white rind — the rind is sweet too, only faintly.'
    },
    {
      w: '鸡架', en: 'Chicken frame', cat: 'food',
      re: '鸡架',
      gloss: '拿一个鸡架，用一张纸一包，油很快透出来；啃完的骨头不扔，还能当饵。',
      glossEn: 'A chicken frame wrapped in a sheet of paper, the oil soaking through; the bones were kept for bait.'
    },
    {
      w: '油饼', en: 'Fried pancake', cat: 'food',
      re: '油饼',
      gloss: '路边支一个铁皮案子，五点多出摊的油饼。那个味是香的——热油、面，还有一点葱。',
      glossEn: 'An iron stall by the road, pancakes out before dawn. The smell was good: hot oil, dough, a little scallion.'
    },
    {
      w: '红毛丹', en: 'Rambutan', cat: 'food',
      re: '红毛丹',
      gloss: '姥爷舍得买的那一种：红红的、扎手的小刺球，剥开是白的，核含在嘴里滑来滑去。',
      glossEn: 'The fruit Grandfather never stinted on: a red, prickly ball; peeled, its flesh is white and its stone slips about in the mouth.'
    },

    /* ---------------- 动物 ---------------- */
    {
      w: '狗', en: 'Dog', cat: 'animals',
      re: '狗',
      gloss: '天花板上像一只趴着的狗的水渍；拴在桩子上、能走三四步的小黑；还有一只让我学会绕路的狗。',
      glossEn: 'A water stain on the ceiling shaped like a lying dog; Xiaohei, chained to a post with three or four steps to roam; and the dog that taught me to take the other side of the road.'
    },
    {
      w: '鱼', en: 'Fish', cat: 'animals',
      re: '鱼',
      gloss: '两寸来长的净鱼，在太阳底下一闪；姥爷的鱼笼里，连骨头也能当饵。',
      glossEn: 'Two-inch silver fish flashing in the sun; in Grandfather’s trap even a bone served as bait.'
    },
    {
      w: '鸡', en: 'Chicken', cat: 'animals',
      re: '鸡',
      gloss: '西红柿炒鸡蛋，还有炸鸡架。鸡在这些故事里，多半是以一盘菜的样子出现的。',
      glossEn: 'Scrambled egg with tomato, and fried chicken frames. In these stories the chicken mostly appears as a dish.'
    },

    /* ---------------- 天地 ---------------- */
    {
      w: '风', en: 'Wind', cat: 'sky',
      re: '风',
      gloss: '从摩托挡板的缝里穿过去，铁皮就颤；夏天的风先到，把楼道里的电表箱盖吹得「哐哐」响。',
      glossEn: 'It slips through the tin plates on the motorbike and sets them trembling; summer wind arrives first and rattles the meter-box lids in the stairwell.'
    },
    {
      w: '雨', en: 'Rain', cat: 'sky',
      re: '雨',
      gloss: '来得很急的夏天的雨。两个人躺着听雨，地上全是碎玻璃，不敢动。',
      glossEn: 'Summer rain comes down hard. Two of us lay listening to it, broken glass all over the floor, afraid to stir.'
    },
    {
      w: '冬天', en: 'Winter', cat: 'sky',
      re: '冬天',
      gloss: '风门拉出来，一脚一脚踹摩托；她非让我再加一件，我说不冷也不行。',
      glossEn: 'Choke out, kick the bike over and over; and she insists on one more layer — saying you are not cold is not allowed.'
    },
    {
      w: '夏天', en: 'Summer', cat: 'sky',
      re: '夏天',
      gloss: '雨来得急，风是油的；幼儿园的铁滑梯烫屁股。',
      glossEn: 'Rain comes fast and the wind is oily; the kindergarten’s iron slide burns your legs.'
    },
    {
      w: '星星', en: 'Stars', cat: 'sky',
      re: '星星',
      gloss: '一毛钱一叠的星星纸，折成指甲盖大的星星，装满玻璃罐头瓶，摆在窗台上晒太阳。',
      glossEn: 'A ten-fen packet of star-paper folded into thumbnail stars, filling a glass jar set on the windowsill in the sun.',
      links: [{ zh: '瀚海撷星（三百颗星）', en: 'The star map (three hundred stars)', href: 'stories.html' }]
    },
    {
      w: '太阳', en: 'Sun', cat: 'sky',
      re: '太阳(?!穴)',
      gloss: '被子上的太阳味、窗台上晒太阳的罐头瓶、没晒过太阳的糖——很多好东西都要晒一晒。',
      glossEn: 'The smell of sun in a quilt, a jar of paper stars sunning on the sill, sweets that never saw the sun — many good things need airing.'
    },

    /* ---------------- 事 ---------------- */
    {
      w: '钱', en: 'Money', cat: 'matters',
      re: '钱',
      gloss: '家里最常压低声音说的一个字。四十块的工资、借钱的利息、卖地的钱、买房的钱——都在这里。',
      glossEn: 'The word most often spoken low at home: forty yuan of wages, interest on a loan, money from selling land, money for a flat — all in it.'
    },
    {
      w: '声音', en: 'Sound', cat: 'matters',
      re: '声音',
      gloss: '摩托的「嗡」、铝桶拖过地的「嗡」、自行车辐条转成一片白的「嗡」。很多小事，是先有声音的。',
      glossEn: 'The hum of the motorbike, of the dragged bucket, of wheel spokes blurring white. Many of these small things began as a sound.'
    },
    {
      w: '味道', en: 'Smell', cat: 'matters',
      re: '味道|味儿|气味|香(?!蕉)',
      gloss: '爸爸后背上的汗味和洗衣粉味、油饼摊的葱油味、芦荟胶凉凉的味——先想起来的是味道，然后才是事。',
      glossEn: 'Sweat and washing powder on Father’s back, scallion oil at the pancake stall, the cool green smell of aloe gel — the scent comes back first, the thing itself after.'
    },
    {
      w: '名字', en: 'Names', cat: 'matters',
      re: '名字',
      gloss: '「连」是辈分，「璟」是王字旁加一个景，笔画多，一年级写了三行。有些名字不像名字，像一段楼道。',
      glossEn: '“Lian” is my generation name; “Jing” is the king radical beside a scene. A heavy word to write; in first grade it took three lines. Some names are not names at all, but corridors.'
    },
    {
      w: '哭', en: 'Crying', cat: 'matters',
      re: '哭',
      gloss: '老师哄了一会儿没哄住，就让我坐在那儿哭；也有大人哭着从亲戚家回来，讲完就去干别的了。',
      glossEn: 'The teacher coaxed me, failed, and let me sit and cry; and there were grown-ups who came home from a relative’s in tears, told it, and went straight on with the next thing.'
    },
    {
      w: '笑', en: 'Laughter', cat: 'matters',
      re: '笑',
      gloss: '老师说完一句话，全班就笑；他也在笑，头低着，嘴角往上扯，眼睛不看人。不是每一种笑都觉得好笑。',
      glossEn: 'The class laughed at the teacher’s word; he laughed too, head down, mouth pulled up, eyes on nobody. Not every laugh means a thing is funny.'
    },
    {
      w: '病', en: 'Illness', cat: 'matters',
      re: '打针|病床|病倒|喝出毛病|生病|病了|发烧|感冒',
      gloss: '打针、病床、喝汽水喝出的毛病，还有姥爷那一场病倒——从那以后，他的身体一天不如一天。',
      glossEn: 'A needle, a hospital bed, a stomach upset from too many little bottles, and the illness that felled Grandfather — after it he was never as strong again.'
    },
    {
      w: '大人', en: 'Grown-ups', cat: 'matters',
      re: '大人',
      gloss: '大人有时候看不见；大人的眼睛不是哪儿都能看见。小孩很早就知道这件事。',
      glossEn: 'Grown-ups have eyes, but not everywhere. Children learn this very early.'
    },
    {
      w: '规矩', en: 'Rules', cat: 'matters',
      re: '规矩|规则',
      gloss: '谁睁眼就拍一下；谁碗里剩了就站在谁旁边；举手说要去厕所，老师先猜你是真的还是假的。',
      glossEn: 'Eyes open at nap-time get a tap; leave food in your bowl and someone stands beside you; raise a hand for the toilet and the teacher first guesses whether you mean it.'
    },
    {
      w: '怕', en: 'Fear', cat: 'matters',
      re: '怕',
      gloss: '怕狗，怕那扇碎了玻璃的门，怕河堤那道坡。有些怕长在身上，比记性老实。',
      glossEn: 'Afraid of the dog, of the door with broken glass, of the slope of the stone embankment. Some fears grow in the body and are more honest than memory.'
    }
  ],

  /* 全书章节：索引只管故事，这一页是整座屋子。 */
  chapters: [
    { zh: '我 · 履历', en: 'Myself · Ledger', note: ['从高密到上海，从上海到莫斯科，再回来。', 'From Gaomi to Shanghai, to Moscow, and back.'], href: 'index.html' },
    { zh: '画册', en: 'Atlas', note: ['九幅画、九千八百零四张照片，会跟着色系换光。', 'Nine paintings and nine thousand eight hundred and four photographs; all take their light from the palette.'], href: 'atlas.html' },
    { zh: '拾趣', en: 'Trifles', note: ['十七件能当场玩的小东西（含时间胶囊、打印版画册）。', 'Seventeen small things to play right here, the time capsule and printable atlas among them.'], href: 'works.html' },
    { zh: '项目', en: 'Projects', note: ['十个主题仓库、五十七个子项目；每个都链到它的 GitHub 目录。', 'Ten repositories, fifty-seven projects; each leads to its GitHub directory.'], href: 'projects.html' },
    { zh: '创意', en: 'Ideas', note: ['十四张还没做的想法：Qoder 比花、Shared Star、句寻……', 'Fourteen ideas not yet made: Qoder’s flowers, Shared Star, a game of lines…'], href: 'ideas.html' },
    { zh: '写作', en: 'Writings', note: ['寒砚清：十二本番茄小说；另收《潘宫的秘密》原作与续写二十四册。', 'Han Yanqing: twelve novels; with twenty-four volumes of the Panggong secret, original and continued.'], href: 'writing.html' },
    { zh: '瀚海撷星', en: 'Stories', note: ['三百颗星。这本索引的词条，全是从这里捞出来的。', 'Three hundred stars. Every headword in this index was fished out of them.'], href: 'stories.html' },
    { zh: '图寻', en: 'Geo', note: ['五百二十八道照片题，一百四十七座城市；每轮抽五道。', 'Five hundred and twenty-eight photograph riddles across a hundred and forty-seven cities; five to a round.'], href: 'guess.html' },
    { zh: '玩', en: 'Play', note: ['一盆花，和一间幼稚园。', 'A pot of flowers, and a kindergarten.'], href: 'play.html' },
    { zh: '年表', en: 'Eras', note: ['二〇〇四到现在的六段；按 Y 也能打开。', 'Six seasons from 2004 to now; press Y anywhere.'], href: 'index.html', era: true }
  ]
};
