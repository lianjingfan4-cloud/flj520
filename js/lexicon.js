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
    { id: 'people',  zh: '人',   en: 'People',       hint: '家里的人，和那些年在学校里遇见的人。', hintEn: 'Family, and the people at school' },
    { id: 'places',  zh: '地方', en: 'Places',       hint: '小时候住过的院子、读过的学校，还有那条常去的河。', hintEn: 'Courtyard, stairwell, school and river' },
    { id: 'things',  zh: '物件', en: 'Things',       hint: '屋里屋外都是些旧东西：门、灯、课桌、旧摩托，还有瓶瓶罐罐和铁器。', hintEn: 'Doors, bikes, paper, lamps and nails' },
    { id: 'food',    zh: '吃的', en: 'Food',         hint: '小时候难得吃到的好东西，后来想起来，多半带着点甜味或油香。', hintEn: 'Sweets, watermelon and the pancake stall' },
    { id: 'animals', zh: '动物', en: 'Animals',      hint: '院子里见过的狗、河里的鱼，还有总在饭桌上遇见的鸡。', hintEn: 'Dogs, fish and chickens' },
    { id: 'sky',     zh: '天地', en: 'Sky & Season', hint: '风、雨、太阳、星星，还有一年一年冷热分明的冬天和夏天。', hintEn: 'Wind, rain, sun and winter' },
    { id: 'matters', zh: '事',   en: 'Matters',      hint: '钱、声音、味道、名字，还有大人不太明说的事和小孩心里的怕。', hintEn: 'Money, sound, names and fear' }
  ],

  terms: [
    /* ---------------- 人 ---------------- */
    {
      w: '母亲', en: 'Mother', cat: 'people',
      re: '母亲|我妈|妈妈|(?<!爸)妈',
      gloss: '我妈在纺织厂敲字，那种键盘的键很高，敲一天下来手是麻的，她那时候最盼停电，好坐在那儿发一会儿呆。刚去那几年，又累又烦的活儿最后都落到她那儿；晚上回到家，我爸站在她身后，一下一下给她揉肩。',
      glossEn: 'She typed at the textile mill; when her hands went numb she prayed for a power cut. At night she filled seventy or eighty pages of waxed paper with me.'
    },
    {
      w: '父亲', en: 'Father', cat: 'people',
      re: '父亲|我爸|爸爸',
      gloss: '我爸教了半辈子书，九七年第一个月工资拿回四十块。那些年他骑摩托从姜庄回城，路上看见塑料瓶就停下来捡；冬天戴一双线手套，到家拿热水洗手，手还是红的。',
      glossEn: 'A schoolteacher for half his life. His first month’s pay, in 1997, was forty yuan; riding home from Jiangzhuang he stopped for every plastic bottle.'
    },
    {
      w: '老师', en: 'Teacher', cat: 'people',
      re: '老师|班主任',
      gloss: '午睡时谁睁眼，老师就拍一下；谁碗里剩了饭，她就站在谁旁边，一句话不说。可也是这位老师，在我哭得哄不住的时候握着我的手腕，不重，很稳；教我用手指比「九」的时候，她一遍一遍地说「再来」，我就再来。',
      glossEn: 'She tapped any child whose eyes opened at nap-time, and stood in silence beside any bowl not emptied. Hers too was the voice that said, again, and again: again.'
    },
    {
      w: '姥爷', en: 'Grandfather', cat: 'people',
      re: '姥爷',
      gloss: '姥爷住在柏城，会下笼子抓两寸来长的净鱼；七十岁了，站在河边说起河里有鱼，眼睛还会亮。他把我抱得高过狗头，我摔进车轮那回，他一句话不说，用两只手把辐条一根一根掰开。',
      glossEn: 'He lifted me high above the dogs and bent the bicycle spokes back with his bare hands. At seventy, speaking of fish in the river, his eyes still shone.'
    },
    {
      w: '姥姥', en: 'Grandmother', cat: 'people',
      re: '姥姥',
      gloss: '姥姥骑三轮车接送我，车斗里放一只红塑料凳。幼儿园门口那道坡很陡，她得下来一步一步推；我坐在后头，看见的总是她的后背。有一回我跳下车往前跑，她在后面喊，我听见了，假装没听见。',
      glossEn: 'She pedalled the tricycle to fetch me. That slope was so steep she had to get down and push; a little red plastic stool rode in the basket.'
    },
    {
      w: '奶奶', en: 'Paternal grandmother', cat: 'people',
      re: '奶奶',
      gloss: '生我的钱，是奶奶和爷爷从大牟家骑着摩托送来的。从镇上到城里一路颠，两个人就这么颠过来；家里一直等到钱送到，才算把我生了下来。这件事我听过很多遍，每次听都像在说别人。',
      glossEn: 'She came by motorbike from Damoujia with the money. My first bill — the one for being born — was paid only when she and Grandfather arrived.'
    },
    {
      w: '爷爷', en: 'Paternal grandfather', cat: 'people',
      re: '爷爷',
      gloss: '爷爷有四个妹妹、一个弟弟，最大的那个大姑小时候在水里游泳，淹死了。家里提起她时语气都很轻，一句就过去了；我出生时的那笔钱，也是他和奶奶从大牟家骑着摩托送来的。',
      glossEn: 'Four sisters and a brother — and one more sister, the eldest, who drowned swimming when she was small. The family speak of her very lightly.'
    },
    {
      w: '同桌', en: 'The one beside me', cat: 'people',
      re: '同桌',
      gloss: '我和同桌之间隔着一道划痕，谁的东西过了线，就要被推回去；他那半边总擦得比我的干净，我一直没弄明白为什么。上课一喊「转身」，他就到了我背后，我看不见他，他也看不见我。',
      glossEn: 'A scratch down the desk divided our halves; the half beside me was always wiped cleaner than mine.'
    },

    /* ---------------- 地方 ---------------- */
    {
      w: '院子', en: 'Courtyard', cat: 'places',
      re: '院子|院里|院儿',
      gloss: '快到中午，院子里会有大铝桶拖过水泥地的声音。桶一停，饭菜味就飘满整个院子；我不知道那是谁家做的，只知道该吃饭了。',
      glossEn: 'At mealtime an aluminium bucket was dragged across the concrete; when it stopped, the whole courtyard smelt of cooked food.'
    },
    {
      w: '楼道', en: 'Stairwell', cat: 'places',
      re: '楼道|楼梯间',
      gloss: '我们那栋楼六层，没有电梯，楼道白天也黑，声控灯要跺一脚才亮。我小时候上楼一路跺着脚，觉得是在跟楼打招呼；铁扶手上的绿漆摸得久了会掉，露出里面的锈。',
      glossEn: 'The stair-light woke only to a stamped foot. Green paint wore through to rust on the rail. Even by day the stairwell was dark.'
    },
    {
      w: '教室', en: 'Classroom', cat: 'places',
      re: '教室',
      gloss: '教室里的黑板和墙之间留着一道缝，不宽，一个人侧着身能进去；我们天天看着那块黑板，没人想过后面能站人。上课前老师喊一声「转身」，二十来把椅子一起转九十度，凳子腿在水泥地上划出一片「刺啦」声。',
      glossEn: 'A gap stood between the blackboard and the wall. At the word “turn”, twenty chairs swung round together by ninety degrees.'
    },
    {
      w: '幼儿园', en: 'Kindergarten', cat: 'places',
      re: '幼儿园',
      gloss: '幼儿园藏在两栋居民楼中间，要穿过一条窄通道才能进去，墙根下留着一溜煤球印子。院里的铁滑梯夏天烫屁股，冬天凉手，滑到接缝处还会「咯噔」一下，蹭得大腿疼。',
      glossEn: 'Tucked between two blocks of flats, with a row of coal-ball marks along the passage wall; an iron slide that burned in summer and froze in winter.'
    },
    {
      w: '纺织厂', en: 'Textile mill', cat: 'places',
      re: '纺织厂',
      gloss: '纺织厂里成排的纺机转着，棉絮在光里飞，整间屋子都「嗡嗡」地响，说话得贴到耳朵上。我妈带我去过一次，我站在门口，没敢往里走。',
      glossEn: 'Cotton fluff drifted in the light and the whole room hummed. She took me once; I stood at the door and dared not go in.'
    },
    {
      w: '高密', en: 'Gaomi', cat: 'places',
      re: '高密|潍坊|大牟家|姜庄',
      gloss: '高密是我长大的地方，这些故事大多是从这里长出来的。姥姥家在柏城，爷爷奶奶在大牟家，爸爸每天从姜庄骑摩托回城，路上要四十分钟。',
      glossEn: 'Where these stories grow. Weifang, Damoujia, Jiangzhuang — from the town to the city is forty minutes on a motorbike.',
      links: [{ zh: '我 · 山东高密人', en: 'Myself · born in Gaomi', href: 'index.html#about' }]
    },
    {
      w: '河', en: 'The river', cat: 'places',
      re: '河',
      gloss: '河堤是方石砌的，很陡，我小时候好像从上头滚下去过一回，后来再路过，身子会自己往靠里的一侧走。姥爷在河里下笼子抓净鱼，两寸来长，出水时一片银光；等我十八岁，河里已经基本见不到了。',
      glossEn: 'A steep embankment of stone. Grandfather set traps in the river for finger-long silver fish; in later years the fish grew scarce.'
    },
    {
      w: '城里', en: 'The city', cat: 'places',
      re: '城里|县城',
      gloss: '从镇上到城里，骑摩托要四十分钟；我爸那些年每天在这条路上来回，冬天到家手是红的。后来家里在城里买房，钱有一部分是卖地来的，几亩地换了一个落脚的地方。',
      glossEn: 'Forty minutes by motorbike from the town; and part of the money for a flat in the city came from selling the land.'
    },
    {
      w: '小学', en: 'Primary school', cat: 'places',
      re: '小学',
      gloss: '小学的墙是红砖的，墙头架着一圈尖头铁围栏，掉漆的地方露着锈，看着还是牢靠。放学出校门有三个方向，东路队、西路队，还有走天桥到街对面的；有一回老师问我是哪个路队，我说北路队，她说没有北路队。',
      glossEn: 'A red-brick wall crowned with pointed iron railings. Three roads led home from the school gate — but there was no North Road team.'
    },

    /* ---------------- 物件 ---------------- */
    {
      w: '门', en: 'The door', cat: 'things',
      re: '门',
      gloss: '家里那扇防盗门的上半截镶着一整块玻璃，从屋里能看见楼道的灯，边上的密封条已经发黑。后来玻璃在一个晚上碎了，碎碴全朝屋里飞，我们躺着听雨，谁也不敢动。第二天我爸买回一块没刷漆的木板，钉上去，露着三个钉。',
      glossEn: 'A security door with a single pane of glass in its upper half and seals gone black with age. Something happened behind that door once.',
      links: [{ zh: '房间（一扇藏起来的门）', en: 'The Chamber (a hidden door)', href: 'room.html' }]
    },
    {
      w: '摩托', en: 'Motorbike', cat: 'things',
      re: '摩托',
      gloss: '那辆摩托一脚踹下去才着，冬天要先拉风门，一只脚撑地，一下一下踹上一分多钟，着了就从排气管冒出一股蓝烟。后来车卖了，卖多少钱我不知道，只记得它的声音，低低的一阵「嗡」，像有块石头在铁皮里滚。',
      glossEn: 'An old bike that started only after a good kicking; in winter it coughed blue smoke first. Sold later; only the hum remains.'
    },
    {
      w: '玻璃', en: 'Glass', cat: 'things',
      re: '玻璃',
      gloss: '门上的那块玻璃碎掉时是朝屋里飞的，亮亮的一整片扑到地砖上，哗啦一声。后来我爸扫过一遍，又蹲下去用手一寸一寸地摸，把没扫干净的小块捡起来；第二天，门框上多了一块没刷漆的木板，露着三个钉。',
      glossEn: 'The pane in the door. That night the glass flew inward; a bare plank was nailed across the hole, three nail-heads showing.'
    },
    {
      w: '灯', en: 'Lamp', cat: 'things',
      re: '灯',
      gloss: '楼道的声控灯要跺一脚才亮。门玻璃炸开的那一秒，楼道的灯从缝里照进来，笔直地打在对面的墙上；那条光大概只亮了半秒，屋里却亮得我到现在还记得。',
      glossEn: 'The stair-light woke to a stamp; through the gap of the door a beam fell straight upon the far wall.'
    },
    {
      w: '课桌', en: 'Desk', cat: 'things',
      re: '课桌|桌子|桌',
      gloss: '课桌桌面中间有一道划痕，把两个人的地方分开。上课一喊「转身」，身体朝着黑板，桌子还朝着同桌，写字得把上半身扭回去，本子斜着放；一节课下来，后背有一块是木的。',
      glossEn: 'A scratch divided the desk in two. Turned ninety degrees, the one beside you sat behind you, unseen and unseeing.'
    },
    {
      w: '瓶子', en: 'Bottles', cat: 'things',
      re: '瓶',
      gloss: '印着小狗的汽水瓶一箱二十几瓶，我一天喝三四瓶，后来闹肚子，箱子就被搬到了柜子顶上。装星星的玻璃罐头瓶摆在窗台晒太阳，我爸在路上见了塑料瓶，也会停下来捡。',
      glossEn: 'Plastic bottles picked up on the road; a box of little dog bottles that made me ill; glass jars filled with folded paper stars.'
    },
    {
      w: '铅笔', en: 'Pencil', cat: 'things',
      re: '铅笔',
      gloss: '有个小孩反握着铅笔，笔尖朝下，一下扎进我右边的太阳穴，铅笔芯断在里头一厘米多。后来那里只留下一小块灰点，老师给我抹了凉凉的芦荟胶；再后来，我拿这件事开玩笑，说我脑子进过铅。',
      glossEn: 'Half a pencil lead lodged in my temple and left a grey mark. I used to joke that my brain had been leaded.'
    },
    {
      w: '日记', en: 'Diary', cat: 'things',
      re: '日记',
      gloss: '我妈的日记写在一种很厚的蜡面纸上，滑，像打过蜡，颜色发黄，翻页时有一声很轻的「唰」。她白天在纺织厂敲字，晚上回来写，七八十页全是我：今天会翻身了，今天拉了几回，今天哭到几点。',
      glossEn: 'Written on thick waxed paper gone yellow. Seventy or eighty pages, all of me: turned over today; cried till such an hour.'
    },
    {
      w: '照片', en: 'Photograph', cat: 'things',
      re: '照片|相片|相册|照相|拍照',
      gloss: '相册里最早的一张照片，是我坐在一只塑料盆里，光着身子，头顶一撮毛，盆边放着一只搪瓷缸子；背后没写字，也没有日期。后来再翻，看见一个穿校服的人站在走廊上笑，和记忆里对不上，我就把相册放回去，再没翻过。',
      glossEn: 'The earliest in the album: me in a plastic basin, bare, a tuft on my head, nothing written on the back and no date.',
      links: [{ zh: '画册（九千八百零四张）', en: 'Atlas (nine thousand eight hundred and four)', href: 'atlas.html' }]
    },
    {
      w: '电视', en: 'Television', cat: 'things',
      re: '电视',
      gloss: '家里的电视上盖着一块白布，布上摆一只塑料花瓶，插两枝假花，一红一黄。落了灰，就把布拿到水龙头底下冲，甩两下，还湿着又摆回去；小店的柜台里也有一台电视，永远开着，声音很小，听不清在说什么。',
      glossEn: 'A television under a white cloth, with a plastic vase of two false flowers on top; and a shop-counter set that played on and on, too low to hear.'
    },
    {
      w: '电话', en: 'Telephone', cat: 'things',
      re: '电话|手机',
      gloss: '那会儿家里没有电话，幼儿园门口也没有。中午别的小朋友一个个被接走，我站在门口等到院子里没人了，也不知道我妈什么时候来；后来有一回，有人问清了楼，直接上楼来敲门。',
      glossEn: 'There was no telephone at home then. She asked the way, climbed the stairs, and knocked.'
    },
    {
      w: '钉子', en: 'Nail', cat: 'things',
      re: '钉子|钉',
      gloss: '窗户纸上压着一排排小钉子，帽大，都很短；我蹲在窗底下数，数到三十几个就乱了，只好从头再数。后来我在旧木头上练钉钉子，歪了就拔出来重钉，久了钉子进去又正又稳，那点手艺是那两年玩出来的。',
      glossEn: 'Nails that held paper to the window; nails driven in rows into a beam. After enough of them, the craft stayed in the hands.'
    },
    {
      w: '铁', en: 'Iron', cat: 'things',
      re: '铁',
      gloss: '小时候好像什么都是铁做的：幼儿园的铁门一推就吱一声，铁滑梯夏天烫屁股，小学墙头立着尖头铁围栏，摩托两边挂着铁皮挡板。家里的老铁锅沉，锅边一圈黑垢，连楼道扶手摸久了也露出锈。',
      glossEn: 'Iron gates, iron slides, iron railings, iron woks, tin plates on a motorbike. It seemed everything here was made of iron.'
    },

    /* ---------------- 吃的 ---------------- */
    {
      w: '糖', en: 'Sweets', cat: 'food',
      re: '糖',
      gloss: '念书念得好，老师奖一颗糖，含在舌头底下，不许嚼，一颗能含十来分钟。有一回我念到一半，眼睛盯着那颗糖，嘴动得慢了，老师马上把糖收了回去；那种眼看就要没有了的滋味，比一开始就没有还难受。',
      glossEn: 'One sweet for a good reading; held under the tongue and never chewed, it lasted ten minutes or more.'
    },
    {
      w: '西瓜', en: 'Watermelon', cat: 'food',
      re: '西瓜',
      gloss: '西瓜切成月牙形的瓣，红瓤啃干净了，我还会接着啃白皮；白皮也甜，只是淡一点，最里头靠近皮的地方有一点点咸。上幼儿园那会儿，我们二十来个小孩坐在水泥台阶上，膝盖挨着膝盖，排成一排啃西瓜，谁也别想挪。',
      glossEn: 'Cut into crescent slices. Gnaw the red clean, then the white rind — the rind is sweet too, only faintly.'
    },
    {
      w: '鸡架', en: 'Chicken frame', cat: 'food',
      re: '鸡架',
      gloss: '鸡架用一张纸一包，油很快就透出来，吃完手指头亮亮的，往裤子膝盖上一擦，那块布就总是油的。剩下的骨头也不扔，姥爷拿去放进抓鱼的小笼子里当饵；一样东西吃到只剩骨头，还能再用一次。',
      glossEn: 'A chicken frame wrapped in a sheet of paper, the oil soaking through; the bones were kept for bait.'
    },
    {
      w: '油饼', en: 'Fried pancake', cat: 'food',
      re: '油饼',
      gloss: '街边卖油饼的摊子，五点多就支起来了，铁皮案子上摆着平底锅、一团面、一勺油。那个味是香的，热油混着面香和一点葱；后来我每回闻见，先想起来的是那个总迟到的同学，然后才想起来该买几个。',
      glossEn: 'An iron stall by the road, pancakes out before dawn. The smell was good: hot oil, dough, a little scallion.'
    },
    {
      w: '红毛丹', en: 'Rambutan', cat: 'food',
      re: '红毛丹',
      gloss: '红毛丹是姥爷舍得给我买的那种：一盒二十五块，那会儿够买一袋面或两三斤肉，拿回来只有几个，一顿就吃完了。剥开带小刺的红皮，里头的肉白而黏手，核含在嘴里滑来滑去；那股滑我记得，味道反倒忘了。',
      glossEn: 'The fruit Grandfather never stinted on: a red, prickly ball; peeled, its flesh is white and its stone slips about in the mouth.'
    },

    /* ---------------- 动物 ---------------- */
    {
      w: '狗', en: 'Dog', cat: 'animals',
      re: '狗',
      gloss: '午睡时天花板上有块水渍，形状像一只趴着的狗，我每天中午看着它，一看就是三年。后来在院子里见过被链子拴着的狗，也见过一条短腿狗，我伸手去摸，它没咬我，只舔了舔我的手指，舌头软软的，是热的。',
      glossEn: 'A water stain on the ceiling shaped like a lying dog; Xiaohei, chained to a post with three or four steps to roam; and the dog that taught me to take the other side of the road.'
    },
    {
      w: '鱼', en: 'Fish', cat: 'animals',
      re: '鱼',
      gloss: '姥爷把鱼笼下在河里，收的时候手一提绳，笼子出水「哗」一声，里头一片银光乱跳，两寸来长的净鱼在太阳底下一闪一闪。后来姥爷老了，站在河边说这河里有鱼，还想下去抓；等我十八岁，河里已经基本见不到这种鱼了。',
      glossEn: 'Two-inch silver fish flashing in the sun; in Grandfather’s trap even a bone served as bait.'
    },
    {
      w: '鸡', en: 'Chicken', cat: 'animals',
      re: '鸡',
      gloss: '在这三百篇里，鸡很少活着出现，多半是一盘菜。西红柿煮烂了糊在鸡蛋上，拌米饭特别好吃；要么就是炸鸡架，用纸一包，油透出来，啃完的骨头还能拿去当鱼饵。',
      glossEn: 'Scrambled egg with tomato, and fried chicken frames. In these stories the chicken mostly appears as a dish.'
    },

    /* ---------------- 天地 ---------------- */
    {
      w: '风', en: 'Wind', cat: 'sky',
      re: '风',
      gloss: '摩托开起来，风从两边的铁皮挡板缝里钻过去，挡板一路颤着「嗡嗡」响。夏天的雨来之前，也是风先到，把楼道里的电表箱盖吹得「哐哐」响；那风油乎乎的，黏在皮肤上，吹完还得擦一把。',
      glossEn: 'It slips through the tin plates on the motorbike and sets them trembling; summer wind arrives first and rattles the meter-box lids in the stairwell.'
    },
    {
      w: '雨', en: 'Rain', cat: 'sky',
      re: '雨',
      gloss: '夏天的雨来得急，傍晚天还亮着，风先到了，我妈把窗关了一半，说今晚要下大的。那天晚上玻璃碎了，我和我妈躺在沙发上听雨，谁也不敢动；雨到后半夜才停，第二天我爸照常去上班。',
      glossEn: 'Summer rain comes down hard. Two of us lay listening to it, broken glass all over the floor, afraid to stir.'
    },
    {
      w: '冬天', en: 'Winter', cat: 'sky',
      re: '冬天',
      gloss: '冬天早上打不着摩托，得把风门拉出来，一只脚撑地，一下一下踹上一分多钟；踹着了，排气管先冒一股蓝烟。我穿了三件，她还说再加一件，我说不冷，她说你说不冷不行；她没上过学，可冷不冷这件事，得由她看着。',
      glossEn: 'Choke out, kick the bike over and over; and she insists on one more layer — saying you are not cold is not allowed.'
    },
    {
      w: '夏天', en: 'Summer', cat: 'sky',
      re: '夏天',
      gloss: '幼儿园的铁滑梯被太阳晒了一天，坐上去烫屁股；中午的水泥台阶背阴，二十来个小孩排一排坐着啃西瓜，坐一会儿屁股就凉透了。到了傍晚，夏天的雨常常来得急，风先到，油乎乎地黏在皮肤上。',
      glossEn: 'Rain comes fast and the wind is oily; the kindergarten’s iron slide burns your legs.'
    },
    {
      w: '星星', en: 'Stars', cat: 'sky',
      re: '星星',
      gloss: '一毛钱一叠的星星纸，裁成细条，能折出指甲盖那么大的星星，鼓鼓的，五个角，捏在手里轻飘飘。有个女生折得凶，折满一玻璃罐头瓶，用红绳把瓶口一绑，摆在窗台上晒太阳；我那几张纸后来也进了她的瓶子，太阳一照，有几颗特别亮。',
      glossEn: 'A ten-fen packet of star-paper folded into thumbnail stars, filling a glass jar set on the windowsill in the sun.',
      links: [{ zh: '瀚海撷星（三百颗星）', en: 'The star map (three hundred stars)', href: 'stories.html' }]
    },
    {
      w: '太阳', en: 'Sun', cat: 'sky',
      re: '太阳(?!穴)',
      gloss: '被子晒过以后有一股太阳味，也混着一点别的孩子的味；我躺在幼儿园的小床上，被头一蒙就能闻见。窗台上的玻璃罐头瓶也晒着太阳，里头的纸星星亮得不一样；那种绿的圆糖，要挑颜色深的，那是没晒过太阳的。',
      glossEn: 'The smell of sun in a quilt, a jar of paper stars sunning on the sill, sweets that never saw the sun — many good things need airing.'
    },

    /* ---------------- 事 ---------------- */
    {
      w: '钱', en: 'Money', cat: 'matters',
      re: '钱',
      gloss: '家里最常压低声音说的一个字，就是钱。九七年我爸第一个月工资四十块；后来买房，一部分钱是卖地来的，不够的向亲戚借，有的要很高的利息，有的说没有，第二天他家却买了新电视。我妈去借过几回，回来是哭着回来的。',
      glossEn: 'The word most often spoken low at home: forty yuan of wages, interest on a loan, money from selling land, money for a flat — all in it.'
    },
    {
      w: '声音', en: 'Sound', cat: 'matters',
      re: '声音',
      gloss: '摩托的「嗡」、铝桶拖过水泥地的「嗡」、木工房圆盘锯沉沉的「嗡」，很多事我都是先记住声音的。连一瓣西瓜自己裂开的那声「咔」，我现在还喜欢听；幼儿园的铁门一推，长长地「吱」一声，我就知道有人进出了。',
      glossEn: 'The hum of the motorbike, of the dragged bucket, of wheel spokes blurring white. Many of these small things began as a sound.'
    },
    {
      w: '味道', en: 'Smell', cat: 'matters',
      re: '味道|味儿|气味|香(?!蕉)',
      gloss: '我爸后背上的味，是汗味混着洗衣粉味；骑摩托时我把脸埋在他背上，一路闻着。后来还有油饼摊的葱油味、小屋里晒过草似的土味、老师抹在我脸上的护肤霜那股甜香；很多事都是先想起味道，再想起事情本身。',
      glossEn: 'Sweat and washing powder on Father’s back, scallion oil at the pancake stall, the cool green smell of aloe gel — the scent comes back first, the thing itself after.'
    },
    {
      w: '名字', en: 'Names', cat: 'matters',
      re: '名字',
      gloss: '我叫范连璟，「连」是辈分，「璟」是王字旁加一个景。这个字笔画多，一年级我写了三行，最后的「王」往下歪着，老师打了个问号；我不服，回家又写了一整页。有些名字熟得像小时候谁家的门牌号，一看见，就像走回了某条楼道。',
      glossEn: '“Lian” is my generation name; “Jing” is the king radical beside a scene. A heavy word to write; in first grade it took three lines. Some names are not names at all, but corridors.'
    },
    {
      w: '哭', en: 'Crying', cat: 'matters',
      re: '哭',
      gloss: '中午在幼儿园哭，老师哄了一会儿没哄住，就让我坐在那儿哭；我记得她握着我的手腕，不重，但是很稳。后来我也见过大人哭，我妈从亲戚家借钱回来，是哭着进门的，讲完这件事就去干别的了。',
      glossEn: 'The teacher coaxed me, failed, and let me sit and cry; and there were grown-ups who came home from a relative’s in tears, told it, and went straight on with the next thing.'
    },
    {
      w: '笑', en: 'Laughter', cat: 'matters',
      re: '笑',
      gloss: '老师拿油饼味开玩笑，全班都笑了，他也跟着笑，头低着，嘴角往上扯，眼睛不看人；那种笑我后来在别处也见过，别人都笑了，自己不笑更难看。倒是我姥爷说「今天用新油炸的」时也在笑，油早黑了，他还一个劲儿让我快吃。',
      glossEn: 'The class laughed at the teacher’s word; he laughed too, head down, mouth pulled up, eyes on nobody. Not every laugh means a thing is funny.'
    },
    {
      w: '病', en: 'Illness', cat: 'matters',
      re: '打针|病床|病倒|喝出毛病|生病|病了|发烧|感冒',
      gloss: '我小时候喝小狗瓶汽水喝出过毛病，闹肚子，不想吃饭，一箱汽水被搬到了柜子顶上。姥爷有一回下了水，扎了一身凉水，第二天就病倒了；病好以后，身体一天不如一天。',
      glossEn: 'A needle, a hospital bed, a stomach upset from too many little bottles, and the illness that felled Grandfather — after it he was never as strong again.'
    },
    {
      w: '大人', en: 'Grown-ups', cat: 'matters',
      re: '大人',
      gloss: '有些事大人看得见，有些事他们看不见。我妈送我去幼儿园，是趁我不注意走的，她大概觉得看不见离别，就不算离别；我喝小狗瓶汽水喝出毛病，箱子被搬到柜子顶上，那也是大人的决定。小孩很早就知道这些，只是还不会说。',
      glossEn: 'Grown-ups have eyes, but not everywhere. Children learn this very early.'
    },
    {
      w: '规矩', en: 'Rules', cat: 'matters',
      re: '规矩|规则',
      gloss: '那几年有不少规矩：午睡谁睁眼就拍一下，吃饭谁碗里剩了就站在谁旁边，不说话，就那么站着。要上厕所，得先举手，老师还得猜你是真想去，还是想借机出去；猜完了，还得让你先「吊一吊」。',
      glossEn: 'Eyes open at nap-time get a tap; leave food in your bowl and someone stands beside you; raise a hand for the toilet and the teacher first guesses whether you mean it.'
    },
    {
      w: '怕', en: 'Fear', cat: 'matters',
      re: '怕',
      gloss: '我怕狗，路上碰见就绕开，脸上还得装出没绕的样子；也怕河堤那道陡坡，后来每次路过，身子会自己往靠里的一侧走。还有那扇碎了玻璃的门，那天晚上我们躺着听雨，地上全是碎碴，一动也不敢动。',
      glossEn: 'Afraid of the dog, of the door with broken glass, of the slope of the stone embankment. Some fears grow in the body and are more honest than memory.'
    }
  ],

  /* 全书章节：索引只管故事，这一页是整座屋子。 */
  chapters: [
    { zh: '我 · 履历', en: 'Myself · Ledger', note: ['我从山东高密到上海读书，后来去了莫斯科，如今又回到上海读研究生。', 'From Gaomi to Shanghai, to Moscow, and back.'], href: 'index.html' },
    { zh: '画册', en: 'Atlas', note: ['先看九千八百零四张照片，再看一百零八幅从克利夫兰美术馆开放版权藏品里挑来的画；画下面都写了几句话。', 'Nine thousand eight hundred and four photographs, then one hundred and eight open-access paintings from the Cleveland Museum of Art, each with a note.'], href: 'atlas.html' },
    { zh: '拾趣', en: 'Trifles', note: ['十三件能当场点开玩的小东西：一隅花园、一盆花、幼稚园、拼图、记忆翻牌、轨道小课堂、乒乓、发射窗口、字体实验室、时间胶囊、打印版画册，还有刚补上入口的明信片和色彩考古。', 'Thirteen small things to play right here, from 一隅花园, a kindergarten and puzzles to a time capsule, a printable atlas, a postcard maker and a palette archaeology page.'], href: 'works.html' },
    { zh: '项目', en: 'Projects', note: ['十个主题仓库里放着五十七个做出来的项目，每一个都链到了它在 GitHub 上的目录。仓库现在是私有的，得登录有权限的账号才打得开。', 'Ten repositories, fifty-seven projects; each leads to its GitHub directory.'], href: 'projects.html' },
    { zh: '创意', en: 'Ideas', note: ['十四个还没做的想法，比如 Qoder 也来比花、Shared Star、句寻；先记在这里，等以后慢慢做。', 'Fourteen ideas not yet made: Qoder’s flowers, Shared Star, a game of lines…'], href: 'ideas.html' },
    { zh: '写作', en: 'Writings', note: ['寒砚清写的十二本番茄小说，还有《潘宫的秘密》的原作和续写，各十二册，都收在这里。', 'Han Yanqing: twelve novels; with twenty-four volumes of the Panggong secret, original and continued.'], href: 'writing.html' },
    { zh: '瀚海撷星', en: 'Stories', note: ['三百篇小故事，像三百颗星。这本索引里的词条，都是从里头一篇一篇捞出来的。', 'Three hundred stars. Every headword in this index was fished out of them.'], href: 'stories.html' },
    { zh: '图寻', en: 'Geo', note: ['五百二十八道看图猜地的照片题，来自一百四十七座城市，每一局随机抽五道。', 'Five hundred and twenty-eight photograph riddles across a hundred and forty-seven cities; five to a round.'], href: 'guess.html' },
    { zh: '环游', en: 'Voyage', note: ['小组成员一起做的旅行规划 Agent：说一句想去哪儿，它把吃住行和预算排成一张行程单。每位访客每日两次、每周三次、每月五次的 AI 额度。', 'A trip-planning agent built with teammates: tell it where you want to go and it lays out the days, meals, stays and budget. Each visitor gets a small AI allowance.'], href: 'travel/index.html' },
    { zh: '年表', en: 'Eras', note: ['从二〇〇四年到现在，分成六段记着；在页面里按一下 Y，也能把年表打开。', 'Six seasons from 2004 to now; press Y anywhere.'], href: 'index.html', era: true }
  ]
};
