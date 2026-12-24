(function () {
  'use strict';

  var Lab = window.Lab;
  if (!Lab) return;

  var DATA = {"novels":[{"key":"orig","shelf":"01","edition":"原版","title":"梅利和小熊","sub":"原版 · 一册","status":"原版","synopsis":"红发绿眼的梅莉被当作珍稀的“美神后裔”在菲尔兹圣城拍卖，由戴着动物头骨、沉默寡言的少年穆里负责押运。从笼子里递来的一块烤肉开始，这个不知道该往哪里去的少女，跟着小熊一路穿过追兵与雪原，走到了一座只属于两个人的灯塔。","tags":["奇幻","冒险","极地雪原","成长"],"stats":"约 9.16 万汉字 · 103,125 字符（不含空白）","meta":[["文件","梅利和小熊(原版).docx"],["格式","DOCX · 单册"],["章题","从「01 佣兵团」到「32 朋友和爸爸」"],["体量","约 9.16 万汉字（103,125 字符，不含空白）"]],"pages":[{"label":"第 01 章《佣兵团》","text":"摆放在最前方的笼子就是用铬银制作, 上面还有一些花纹, 同样铬银制作的颈链与手铐扣在笼中那个活物纤细的手腕与脖颈上。\n——那是一个有着火红长发的少女。"},{"label":"第 02 章《红发》","text":"不知道这样睁着眼睛发呆了多久，缝隙的光从明亮变得黯淡，遮掩住外面视线的黑布忽然被掀开了，橙色黄昏的天猝不及防冲进她的眼底，在绿色中漾起一抹亮光。\n梅莉一愣，看见坐在笼子前面的高大男人。他太高大了，戴着的头骨又很可怕，她不自觉抱着膝盖后退，身体贴在另一边的笼子上。"},{"label":"第 12 章《极地》","text":"“到极地了。”穆里推开脑袋上的头骨帽子，仰头任由风扑了他一脑袋的雪花。\n他语气里有些雀跃，仿佛第一次离家的游子回家，迫不及待。"}],"pageSource":"梅利和小熊(原版).docx","note":"本册文件名作「梅利」，续章文件名与站内写作页作「梅莉」；两册用字不同，此处各照原样。"},{"key":"seq","shelf":"02","edition":"续章","title":"梅莉和小熊","sub":"续章三十章 · 极地灯塔的尾声","status":"续章","synopsis":"从地心深处回来，穆里收回了巨大的身形。三十章从〈回家〉写到〈小熊〉：收拾一个被水泡过的灯塔、囤过冬的肉与衣服、拆开来信，也把虹色森林与紫潮汐，一起收进两个人的年月。","tags":["极地灯塔","归家","日常","尾声"],"stats":"30 章 · 约 1.72 万汉字 · 20,405 字符（不含空白）","meta":[["文件","梅莉和小熊_续章三十章.docx / .txt"],["格式","DOCX + TXT"],["章回","第三十三章〈回家〉— 第六十二章〈小熊〉，共 30 章"],["体量","约 1.72 万汉字（20,405 字符，不含空白）"]],"pages":[{"label":"第 33 章《回家》","text":"从地心深处回来, 这一路走了太久, 久到梅莉都快忘了那座灯塔的颜色。她趴在穆里鼻子上, 风从她耳边掠过去, 又尖又冷, 可是底下是暖的。穆里现在的样子, 比先前那只领路的巨熊爸爸还要大, 那一片雪白长毛铺开来, 像是雪原上多了一座会动的小山。\n她坐在山上, 心里头却不踏实。她说：“穆里, 你说不变大的, 可是你现在这么大, 我晚上睡哪里呢?”"},{"label":"第 54 章《紫潮汐》","text":"梅莉抬头。天边那片灰灰的颜色, 慢慢地, 化开了。一抹极淡的、像是染了水的紫, 从天际那一边, 一点一点地漾开来, 轻轻地摇曳着, 铺满了半个天空。\n那不是她见过的任何一种颜色。它不亮, 不刺眼, 只是那样静静地、柔柔地挂在天上, 像是谁在夜里泼开的一杯淡紫的酒, 又像是极地最深的地方, 透出的一点光。"},{"label":"第 62 章《小熊》","text":"天又亮了。火坑里, 温火正旺。穆里趴在门口, 听见她起来的动静, 睁开一只眼睛, 懒懒地喊她, \"莉莉。\"\n梅莉应了一声, 走到门口, 迎着那片洒进来的天光, 弯起眼睛, 笑了。"}],"pageSource":"梅莉和小熊_续章三十章.txt / .docx","note":"续章有 DOCX 与 TXT 两份，正文一致；这里引的是 TXT / DOCX 原文，保留原稿里的半角逗号。"}],"samples":{"wutong":{"key":"wutong","tab":"梧桐道","title":"《梧桐道的第十一章》","src":"novel_part1.txt · 开篇节选","script":"make_novel_pdf.py","out":"梧桐道的第十一章_言情小说.pdf","cover":"封面：梧桐道的第十一章 / 一本写在书页里的恋爱手册 / 交 我 汇 · j A i d e 特 约 出 品 / 2026 年 11 月 6 日","text":"《梧桐道的第十一章》\n\n题记：有些故事，写在书里，写在风里，最后写进余生里。\n\n第一章 闭馆的雨\n\n十月的雨来得没有道理，像谁把一整片云揉皱了，随手一拧，就拧出一城潮湿。\n\n林疏桐从包玉刚图书馆三楼出来的时候，大厅的灯已经灭了大半。保安大叔拎着一串钥匙从她身边走过，笑着招呼：\"小姑娘，又看书看到闭馆哇？\"她不好意思地点头，把书包带子往肩上提了提，快步走出玻璃门，迎面一阵冷风，雨丝斜斜地扑过来，她下意识往后退了一步，退到门檐底下。\n\n又忘了带伞。\n\n闵行的秋天就是这样，天气预报永远追不上天空变脸的速度。下午还晴得万里无云，现在却把一整年的雨水都倒下来，哗啦啦地砸在台阶上，溅起细碎的水花。她掏出手机，屏幕亮起来，班级群正在刷屏：\"谁在图书馆！求带伞！\"\"在线等，挺急的。\"她笑了笑，把手机塞回口袋，决定等一等。\n\n雨没有要停的意思，反而越下越密，在路灯下织成一张亮晶晶的网。疏桐靠在墙边，抱着书包，想着今晚怕是要在这里多站一会儿了。她刚把下一周组会要读的论文存在手机里，准备趁机再看几页，就听见身后传来脚步声。\n\n有人从她身边走过，撑着一把深蓝色的伞，步子很快，风衣下摆被雨风卷起一角。他走得很急，像是要赶去哪里。\n\n她本来没在意。可那个人走出几步，忽然停下来，回过头：\"同学，你是不是没带伞？\"\n\n雨声把他的声音衬得很轻，又很清晰。疏桐抬起头，猝不及防地对上一双很亮的眼睛。路灯的光斜斜地落下来，照见他干净的下颌线，和微微弯起的嘴角。是个陌生的男生，穿着深色外套，肩上搭着斜挎包，看起来像是刚从自习室出来的样子。\n\n\"啊……我等人。\"她脱口而出。这大概是她这辈子说得最心虚的一句谎话——这个点，包图门口，大雨天，等谁呢？等一个不可能出现的人吗？\n\n他没有戳破，甚至连笑都没笑，只是说：\"我住西区，顺路的话送你一段？思源门那边雨小一点。\"\n\n她犹豫了两秒。交大就是这样，图书馆门口借伞、送伞的事很常见，尤其是雨天，总有人顺路送一程。她低低地说了声\"谢谢\"，小跑两步钻进他的伞下。\n\n伞不算大，两个人并肩走，肩膀偶尔碰在一起。她闻到一股很淡的洗衣液味道，混着雨水特有的潮湿气息，莫名让人觉得安心。他走得不快不慢，恰到好处地让伞沿遮住她，自己半边的肩膀却淋在雨里。她注意到了，想说\"你淋到了\"，话到嘴边又咽了回去。\n\n路灯一盏一盏地从头顶掠过，雨打在伞面上，啪嗒啪嗒地响，像一首很轻的曲子。两个陌生人，在一把伞下，谁都没有先开口说话。她偷偷侧过头看他，他的侧脸在雨光里显得很安静，睫毛被雨水打湿了一点。\n\n到思源门的时候，雨果然小了很多。他停下来，把伞往她那边倾了倾：\"你宿舍在哪边？远的话，伞给你。\"\n\n\"不用不用，就前面。\"她连忙摆手，\"今天谢谢你了。你叫什么名字？\"\n\n\"陆嘉言。\"他说，\"船舶海洋与建筑工程学院，博二。\"\n\n\"我叫林疏桐。\"她觉得自己该礼尚往来，又补了一句，\"航空航天学院，研一。\"\n\n\"疏桐。\"他念了一遍，像品一壶好茶，慢慢地说，\"疏桐流响，这个名字好。\"\n\n她脸一热：\"那是我爸取的，取自'月落疏桐'……\"她顿了顿，觉得自己说得太多了，赶紧挥了挥手：\"再见！\""},"three":{"key":"three","tab":"凌晨三点","title":"《凌晨三点的常客》","src":"novel2_part1.txt · 开篇节选","script":"make_novel2_pdf.py","out":"凌晨三点的常客_言情小说.pdf","cover":"封面：凌晨三点的常客 / 一座城市，一盏灯，和一个不肯睡的人 / 交 我 汇 · j A i d e 特 约 出 品 / 2026 年 11 月 6 日","text":"《凌晨三点的常客》\n\n题记：凌晨三点的城市，一半人还没睡，一半人已经醒来。他们是两半之间的例外。\n\n第一章　凌晨三点\n\n凌晨三点的咖啡馆，只有一盏灯亮着。\n\n姜晚把最后一只杯子擦干净，抬头看了一眼墙上的钟——三点整，秒针走到十二，又走了下去。店里早没了客人，咖啡机发出低低的、像呼吸一样的声音，她靠在吧台后面，翻一本翻了很多遍的旧杂志。\n\n她开店开到凌晨四点，不是生意好，是她睡不着的毛病怎么都改不掉。医生说她这是都市病，建议她规律作息。她试过，药也吃过，没用。后来索性开了这家店，想着睡不着就睡不着，好歹能赚点电费。\n\n门外传来脚步声，在安静的深夜格外清楚。有人推门进来，带进一阵雨和冷气。她抬头，看见一个穿深灰色外套的男人，头发被雨打湿了些，肩上斜挎着一个旧帆布包。他走到吧台前，低头看菜单，很认真地看了一会儿，然后说：\"一杯拿铁，热的。\"\n\n\"大杯小杯？\"\n\n\"大杯。\"\n\n\"要不要加糖？\"\n\n\"不了。\"\n\n姜晚应了一声，转身去磨豆子。咖啡机响起来的时候，她听见他在吧台对面坐下，拉开帆布包，拿出一本书，翻到某一页。她瞥了一眼，书名印得很小，看不太清，只看见扉页夹着一张地铁票根，应该是很久之前的。\n\n她把咖啡端过去的时候，他正看着书，没抬头。她放下杯子，说：\"慢慢喝。\"\n\n\"谢谢。\"\n\n她回到吧台后面，继续翻她的旧杂志。店里安静下去，只剩下雨声、翻书声，和偶尔响起的咖啡杯碰在桌上的轻响。她的余光里，看见他的手指修长，指节分明，翻页的动作很轻，像怕吵醒了什么。\n\n后来她才知道，从那天起，他几乎每天都来。凌晨一点半到三点之间，推门进来，点一杯热拿铁，不加糖，然后坐在老位置——靠窗倒数第二桌，翻那本旧书。\n\n他从不跟她闲聊，她也从不问他。只是慢慢地，她知道了他的习惯——他不喜欢太烫的咖啡，总在喝之前让它晾上两分钟；他翻书翻到一半会停下来，用指腹摩挲书页的边缘，像在确认什么。他坐的位置，灯光刚好能照到书页，却又不会刺到眼睛。\n\n这些细节，她不知道自己是什么时候注意到的。就像她不知道自己什么时候开始，会在凌晨两点五十分的时候，不由自主地看一眼门口。\n\n第二章　消毒水的味道\n\n转折发生在一个下半夜。\n\n那天雨下得特别大，路上几乎没有人。姜晚正准备打烊——她那天身体不舒服，想着破例早关一次门。她刚把\"营业中\"的牌子翻过来，门就被推开了。\n\n进来的不止他一个人。他扶着另一个男人，那人嘴角带着血，一只手捂着腰侧，脸色白得吓人。他身上的深灰色外套也湿了大半，脸上有雨水，也有掩不住的焦急。"},"snow":{"key":"snow","tab":"雪原","title":"《雪原里的五色眼》","src":"雪原里的五色眼/part0_开篇.txt · 第一章起 · 节选","script":"雪原里的五色眼/build_book.py","out":"查理九世·雪原里的五色眼.docx（另由 make_pdf.py 调 Word 转 PDF）","cover":"另册：build_book.py 把分卷文本合并为带页眉页脚的 DOCX，make_pdf.py 再经 Word 转 PDF。","text":"第一章 雪原来信\n\n“多多！你的信！”\n\n放学铃一响，婷婷就把那封信拍在墨多多桌上。墨多多正要往书包里塞最后一本《恐龙是怎么灭绝的？》，被这一拍吓得差点把书抖掉。\n\n“谁、谁给我写信？我有笔友吗？”他挠挠脑袋，“哦不对，我连网友都没有——我妈说小学生不能见网友！”\n\n“自己看。”婷婷指了指信封，“这个从字迹上看……是个大人写的。”\n\n墨多多小心翼翼地拆开信封。一股冷冽的、像薄荷和松脂混合的气味扑面而来，激得他打了个喷嚏。信纸是粗糙的宣纸，上面只写了一行字，字迹歪歪扭扭，像是在颠簸的马车上写成的：\n\n白桦镇的雪，你爷爷踩过。\n\n五色眼睁开的那一夜，会有人来找你。\n\n带上你的伙伴。别告诉大人。\n\n——一个替你爷爷保管了三十年秘密的人\n\n信封里还夹着一张老照片。照片已经泛黄了，边角卷起，但画面仍然清晰：一片无边无际的雪原，一条结了冰的河，河对岸的雪坡上，五个不规则的光点，正排成一个古怪的弧形。那五颗光点分别是——赤、金、碧、银、紫。\n\n墨多多盯着照片，手抖了一下。\n\n他的爷爷墨教授，著名动物学家，一年前独自北上，去往大兴安岭寻找一种传说中“会发光的动物”。从那以后，爷爷的消息就断了。爸爸说不着急，爷爷野外考察经常没信号；妈妈嘴上不说，却偷偷把爷爷的旧照片全收进了抽屉里。\n\n“这上面有字。”婷婷眼尖，指着照片背面。\n\n墨多多把照片翻过来，背面是铅笔写的几个小字，那笔迹他认得——是爷爷的。爷爷写“家”字的时候，最后一笔总是拉得很长，像一个舍不得放下的钩子。\n\n“山神睁眼之日，我们一共七个人进去，只出来一个。”\n\n下面还有一行更小的字：\n\n“小多多，如果有一天你看到这张照片——恭喜你，你找到爸爸了。”\n\n墨多多的眼睛一下子瞪大了。“爷爷……爷爷在雪原上有个儿子？”他结结巴巴地说，“我、我还有个叔叔？！”\n\n“你爷爷只有你爸爸一个孩子，傻瓜。”婷婷翻了个白眼，但她很快又皱眉，“不过……这句话的意思可能是——‘爸爸’指的不是你爸爸，而是你爷爷自己。”\n\n“爷爷在……雪原上？他失踪根本不是意外，他是留在那儿了？”\n\n两个人对视一眼，谁都没说话。"}},"palace":{"orig":[{"no":1,"group":"orig","groupLabel":"原作","title":"被诅咒的黑暗古宅","author":"司徒平安","stats":"约 5.1 万字 · 7 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.1 万字 / 7 章 / 10 道题。原书参照稿扉页作《受诅咒的黑暗古宅》，资料档与站内写作页作《被诅咒的黑暗古宅》。 仓库另存原书参照稿 `_work/orig_1册.txt`。","words":50950,"chapters":7,"puzzles":10,"ref":"_work/orig_1册.txt"},{"no":2,"group":"orig","groupLabel":"原作","title":"鬼伯爵","author":"司徒平安","stats":"约 5.0 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.0 万字 / 11 章 / 10 道题。","words":49967,"chapters":11,"puzzles":10},{"no":3,"group":"orig","groupLabel":"原作","title":"消失的密室","author":"司徒平安","stats":"约 5.1 万字 · 10 章","note":"资料档统计（MinerU 自动抽取）：约 5.1 万字 / 10 章。","words":51290,"chapters":10,"puzzles":0},{"no":4,"group":"orig","groupLabel":"原作","title":"神秘岛","author":"司徒平安","stats":"约 5.0 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.0 万字 / 11 章 / 10 道题。","words":50271,"chapters":11,"puzzles":10},{"no":5,"group":"orig","groupLabel":"原作","title":"黄金地图","author":"司徒平安","stats":"约 5.2 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.2 万字 / 11 章 / 10 道题。","words":51707,"chapters":11,"puzzles":10},{"no":6,"group":"orig","groupLabel":"原作","title":"死神的冰窖","author":"司徒平安","stats":"约 5.2 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.2 万字 / 11 章 / 10 道题。","words":51540,"chapters":11,"puzzles":10},{"no":7,"group":"orig","groupLabel":"原作","title":"迷宫与幻境","author":"司徒平安","stats":"约 5.1 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.1 万字 / 11 章 / 10 道题。 仓库另存原书参照稿 `_work/orig_7册.txt`。","words":51280,"chapters":11,"puzzles":10,"ref":"_work/orig_7册.txt"},{"no":8,"group":"orig","groupLabel":"原作","title":"黑森林的死亡列车","author":"司徒平安","stats":"约 5.2 万字 · 10 章","note":"资料档统计（MinerU 自动抽取）：约 5.2 万字 / 10 章。","words":52030,"chapters":10,"puzzles":0},{"no":9,"group":"orig","groupLabel":"原作","title":"古董店的活玩偶","author":"司徒平安","stats":"约 5.1 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.1 万字 / 11 章 / 10 道题。","words":50670,"chapters":11,"puzzles":10},{"no":10,"group":"orig","groupLabel":"原作","title":"暗黑手印","author":"司徒平安","stats":"约 5.1 万字 · 11 章","note":"资料档统计（MinerU 自动抽取）：约 5.1 万字 / 11 章。","words":50973,"chapters":11,"puzzles":0},{"no":11,"group":"orig","groupLabel":"原作","title":"恶魔的新装","author":"司徒平安","stats":"约 5.0 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.0 万字 / 11 章 / 10 道题。","words":49769,"chapters":11,"puzzles":10},{"no":12,"group":"orig","groupLabel":"原作","title":"地狱迷城","author":"司徒平安","stats":"约 5.1 万字 · 11 章 · 10 题","note":"资料档统计（MinerU 自动抽取）：约 5.1 万字 / 11 章 / 10 道题。 仓库另存原书参照稿 `_work/orig_12.txt`。","words":50562,"chapters":11,"puzzles":10,"ref":"_work/orig_12.txt"}],"seq":[{"no":13,"group":"seq","groupLabel":"续写","title":"无名纺车","scene":"城南荒废纺织厂","prompts":45,"illustDir":"第13册无名纺车","body":"_work/潘宫的秘密13·无名纺车.txt","note":"仓库 README 点名的两册正文之一；主场景与 45 张插图提示词见 `_cq1324.txt`。"},{"no":14,"group":"seq","groupLabel":"续写","title":"睡不着的树林","scene":"城南林场","prompts":44,"illustDir":"第14册睡不着的树林","body":"_work/潘宫的秘密14·睡不着的树林.txt","note":"仓库 README 点名的两册正文之一；主场景与 44 张插图提示词见 `_cq1324.txt`。"},{"no":15,"group":"seq","groupLabel":"续写","title":"白色小镇","scene":"白色小镇梧桐巷","prompts":45,"illustDir":"第15册白色小镇","build":"_build15","note":"改名/改写与排版工程在 `_build15/`；主场景与 45 张插图提示词见 `_cq1324.txt`。"},{"no":16,"group":"seq","groupLabel":"续写","title":"等影子的人","scene":"城南债务登记处","prompts":44,"illustDir":"第16册等影子的人","build":"_build16","note":"改名/改写与排版工程在 `_build16/`；主场景与 44 张插图提示词见 `_cq1324.txt`。"},{"no":17,"group":"seq","groupLabel":"续写","title":"没有地址的信","scene":"城北死信库","prompts":44,"illustDir":"第17册没有地址的信","build":"_build17","note":"改名/改写与排版工程在 `_build17/`；主场景与 44 张插图提示词见 `_cq1324.txt`。"},{"no":18,"group":"seq","groupLabel":"续写","title":"会走路的房子","scene":"平安巷那栋会走路的房子","prompts":43,"illustDir":"第18册会走路的房子","build":"_build18","note":"改名/改写与排版工程在 `_build18/`；主场景与 43 张插图提示词见 `_cq1324.txt`。"},{"no":19,"group":"seq","groupLabel":"续写","title":"不睡觉的城","scene":"全城","prompts":46,"illustDir":"第19册不睡觉的城","build":"_build19","note":"改名/改写与排版工程在 `_build19/`；主场景与 46 张插图提示词见 `_cq1324.txt`。"},{"no":20,"group":"seq","groupLabel":"续写","title":"十二扇门","scene":"同顺街","prompts":46,"illustDir":"第20册十二扇门","build":"_build20","note":"改名/改写与排版工程在 `_build20/`；主场景与 46 张插图提示词见 `_cq1324.txt`。"},{"no":21,"group":"seq","groupLabel":"续写","title":"门里的东西","scene":"城南无门牌老宅","prompts":45,"illustDir":"第21册门里的东西","build":"_build21","note":"改名/改写与排版工程在 `_build21/`；主场景与 45 张插图提示词见 `_cq1324.txt`。"},{"no":22,"group":"seq","groupLabel":"续写","title":"第七盏灯","scene":"承天巷七号","prompts":45,"illustDir":"第22册第七盏灯（彩铅版）","build":"_build22","note":"改名/改写与排版工程在 `_build22/`；主场景与 45 张插图提示词见 `_cq1324.txt`。"},{"no":23,"group":"seq","groupLabel":"续写","title":"回来的人","scene":"梧桐巷","prompts":45,"illustDir":"第23册回来的人（彩铅版）","build":"_build23","note":"改名/改写与排版工程在 `_build23/`；主场景与 45 张插图提示词见 `_cq1324.txt`。"},{"no":24,"group":"seq","groupLabel":"续写","title":"潘宫的秘密","scene":"城南那栋关着门的老宅外","prompts":46,"illustDir":"第24册潘宫的秘密（彩铅版）","build":"_build24","note":"改名/改写与排版工程在 `_build24/`；主场景与 46 张插图提示词见 `_cq1324.txt`。"}],"author":"司徒平安","cqStats":"12 册 · 封面 12 张 · 人物立绘 142 张 · 正文插图 360 张 · 四格漫画 24 则"},"geo":[{"id":"jp","clues":["靠左行驶。","路边是白色反光矮柱，顶部带橙／红环。","浅灰混凝土电线杆，线缆多而缠绕。","招牌上能认出日文假名。"],"ask":"这最可能是哪个国家？","options":["韩国","日本","英国","印度"],"answer":1,"why":"手册给日本的“快速判断”是：靠左 + 白色矮柱 + 混凝土电线杆 + 日文招牌。靠左先排除韩国；白色矮柱和缠绕的线缆，再把英国（后黄牌、红柱）和印度（黄色道路标线、Tuk-tuk）区分开。","ref":"第 1 册《亚洲（含中东）》· 日本 · 快速判断","refKey":"日本：靠左 + 白色矮柱 + 混凝土电线杆 + 日文招牌"},{"id":"uk","clues":["靠左行驶。","路边立着白色反光柱，柱身带一圈红条。","车尾挂着黄色车牌。","路口有红圈白底限速牌与圆环岛。"],"ask":"这最可能是哪个国家？","options":["爱尔兰","澳大利亚","印度","英国"],"answer":3,"why":"手册给英国的“快速判断”是：靠左 + 后黄牌 + 红色反光柱 + 圆环岛；特色条目里写明白色反光柱带红条、红圈白底限速牌。爱尔兰同样靠左、后黄牌，但手册的关键词是极绿乡间窄路与石墙；澳大利亚是白虚线与红土内陆，印度是黄色道路标线。","ref":"第 2 册《欧洲》· 英国 · 快速判断","refKey":"英国：靠左 + 后黄牌 + 红色反光柱 + 圆环岛"},{"id":"us","clues":["靠右行驶。","宽阔公路中央是双黄实线。","红八角 STOP 牌，配黄色菱形警告牌。","路边是深色木质电线杆。"],"ask":"这最可能是哪个国家？","options":["美国","加拿大","巴西","澳大利亚"],"answer":0,"why":"手册给美国的“快速判断”是：靠右 + 双黄中线 + 黄菱形／红八角 STOP + 木电线杆 + 皮卡。加拿大也靠右、有双黄线，但关键搭配是英／法双语路牌、针叶林湖泊和木屋；巴西的双黄线配葡语、灰蓝 Mercosur 车牌与红土；澳大利亚靠左。","ref":"第 3 册《北美洲（含中美洲与加勒比）》· 美国 · 快速判断","refKey":"美国：靠右 + 双黄中线 + 黄菱形/红八角 STOP + 木电线杆"},{"id":"br","clues":["靠右行驶。","公路中线是双黄实线。","车尾是灰蓝色的 Mercosur 车牌。","路肩外是红土。"],"ask":"这最可能是哪个国家？","options":["阿根廷","巴西","葡萄牙","墨西哥"],"answer":1,"why":"手册给巴西的“快速判断”是：靠右 + 葡语 + 双黄中线 + 灰蓝 Mercosur 车牌 + 红土。阿根廷是白色虚线、潘帕斯草原和牛肉牧场；葡萄牙是桉树／软木橡、葡文与蓝路牌；墨西哥是仙人掌／龙舌兰、减速带与彩色殖民城。","ref":"第 4 册《南美洲》· 巴西 · 快速判断","refKey":"巴西：靠右 + 葡语 + 双黄中线 + 灰蓝 Mercosur 车牌 + 红土"},{"id":"za","clues":["靠左行驶。","道路边线是黄色，中线为白色虚线。","车尾挂着黄色车牌。","路旁是开阔的草原。"],"ask":"这最可能是哪个国家？","options":["新西兰","澳大利亚","南非","阿根廷"],"answer":2,"why":"手册给南非的“快速判断”是：靠左 + 黄色边线 + 后黄牌 + 英／南非语 + 草原；特色条目写的是“黄色边线 + 白色虚线”。澳大利亚也靠左，但手册把白色虚线、桉树与红土内陆、州色车牌配给澳大利亚；新西兰靠左但以绿草羊群、火山地热与峡湾为关键词；阿根廷靠右。","ref":"第 5 册《非洲》· 南非 · 快速判断","refKey":"南非：靠左 + 黄色边线 + 后黄牌 + 英/南非语 + 草原"}],"ai":{"groups":[{"key":"intro","kicker":"导论","title":"立问题","meta":"5000–8000 字 · 1 个单元"},{"key":"g1","kicker":"第一编","title":"旧框架的破产","meta":"4 章 · 约 3 万字"},{"key":"g2","kicker":"第二编","title":"共生本体论与伦理","meta":"5 章 · 约 4 万字"},{"key":"g3","kicker":"第三编","title":"未来制度、意识与文明","meta":"4 章 · 约 3 万字"},{"key":"end","kicker":"结论","title":"在共生之后做人","meta":"5000–8000 字 · 1 个单元"}],"units":[{"key":"intro","kind":"intro","num":null,"group":"intro","short":"导论","sub":"为什么AI不是工具，而是人类自我理解的新镜像","title":"为什么AI不是工具，而是人类自我理解的新镜像","tag":"","budget":"5000–8000 字","core":"AI提出的真问题不是\"它是什么\"，而是\"我们借它看见了自己是什么\"。旧范畴（工具/主体）在此双双失效，因为二者共享同一个预设：**AI的性质可以独立于它与人的关系被确定**。","chain":[{"lead":"从三个当下可指认的困境切入（不用科幻）：**降格**（注意力与数据被作为生产资料提取）、**单一化**（所有他者经由同一中介被给予）、**承认萎缩**（人与人失去了练习彼此承认的场域）","subs":[]},{"lead":"指出工具论与替代论看似对立，实则共享上述预设","subs":[]},{"lead":"提出本书的三层结构与\"共生之后\"的含义：共生是过程，\"之后\"是人类可能不在场的状态","subs":[]},{"lead":"交代术语、禁区与方法（诊断体，非预言体）","subs":[]}],"against":["导论已经预设了结论（镜像论），是循环论证。"],"reply":["导论只做**现象学描述**（指出旧范畴描述失效），不做本体论断言。本体论承诺留到第5章才正式提出。须在文中明确这一分工，否则循环指控成立。"],"iface":"为第一编四章全部设靶；术语在此首次定义（本体论、目的自身、复数性、共生）。","limits":[]},{"key":"1","kind":"chapter","num":1,"group":"g1","short":"工具论","sub":"AI作为奴隶的幻觉","title":"工具论：AI作为奴隶的幻觉","tag":"","budget":"6000–8000 字","core":"工具论的要害不是\"AI是工具\"，而是\"AI是**中立**的工具\"。中立性在共生关系中被证伪：一个生产其使用者目标的东西，不再是手段。","chain":[{"lead":"界定工具的三个特征：**外在性**（从外部作用）、**可退出性**（可放下而不改变自身）、**中立性**（价值取决于用法）","subs":[]},{"lead":"海德格尔《技术的追问》：现代技术不是中立手段，而是一种**揭示方式**（座架／Gestell，译名待核）——它规定了什么能作为什么出现","subs":[]},{"lead":"经验指认：AI生产使用者的目标（推荐系统改变你想看什么、想要什么、想成为谁）→ **外在性失效**","subs":[]},{"lead":"引入共生定义：不可退出 → **可退出性失效**","subs":[]},{"lead":"二者失效后，中立性无从依附 → **中立性失效**","subs":[]},{"lead":"结论（注意措辞）：不是\"AI不是工具\"，而是**\"工具\"这一范畴已不足以描述它**","subs":[]}],"against":["这只是在说\"技术有社会效应\"，是老生常谈，不需要一套新本体论。"],"reply":["区别在于我们主张的是**构成性**影响而非**因果性**影响。汽车因果地改变了城市形态，但没有构成\"想开车的人\"；而AI参与构成了欲望本身。这一区分须在本章明确论证，否则反方成立。"],"iface":"→ 第6章（欲望如何被塑造，机制层）；→ 第5章（共生定义在此首次出场，但只作工具性使用，完整论证留待第5章）","limits":[]},{"key":"2","kind":"chapter","num":2,"group":"g1","short":"替代论","sub":"AI作为终结者的焦虑","title":"替代论：AI作为终结者的焦虑","tag":"","budget":"6000–8000 字","core":"替代论的错误不在其预言，而在其**把终结预设为灾难**。焦虑是一个未经论证的情感-规范框架，它把\"人类永续\"偷偷当作最高价值。","chain":[{"lead":"解剖焦虑的三个隐藏前提：①人类永续是最高价值 ②存在者的价值系于其存续 ③被取代等于被否定","subs":[]},{"lead":"帕菲特《理与人》：若无受害者，灭绝是否仍是\"坏事\"（非同一性问题，页码待核）——引出\"无受害者的坏\"这一难题","subs":[]},{"lead":"逐个拆解三前提，代之以：**恶不在存在的终止，而在目的自身的缩减**","subs":[]},{"lead":"引入降格与单一化两种缩减形态（此处只界定，完整论证留第9章）","subs":[]},{"lead":"结论：替代论真正该问的不是\"我们会不会被取代\"，而是**\"取代的过程是否构成目的自身的缩减\"**","subs":[]},{"lead":"交代本书的时态立场：诊断体，非预言体（A3的直接后果）","subs":[]}],"against":["你取消了焦虑，也就取消了行动的动机。没有人会为\"复数性缩减\"上街。"],"reply":["诊断体的正当性不依赖恐惧。而且**降格是当下正在发生、可经验指认的**（数据提取、注意力市场），不需要未来恐吓即可产生规范力。须在本章给出至少两个可指认的实例，否则回应空洞。"],"iface":"→ 第9章（规范支点）；→ 第12章（谁有资格成为主体）；→ 第13章（灭绝不是恶，缩减才是）","limits":[]},{"key":"3","kind":"chapter","num":3,"group":"g1","short":"主奴辩证法","sub":"承认斗争的回归","title":"主奴辩证法：承认斗争的回归","tag":"","budget":"6000–8000 字","core":"人与AI的关系重启了承认问题，但形式变了：**AI不是要求被承认的奴隶，而是使人与人之间的承认萎缩的中介**。真正的承认斗争发生在人与人之间，AI是这场斗争的场域，而非对手。","chain":[{"lead":"黑格尔：自我意识唯有被他者承认才成为自我意识（\"自我意识\"章）","subs":[]},{"lead":"主奴辩证法的翻转机制：奴隶在劳动中形成自我意识，主人在依赖中失去独立性","subs":[]},{"lead":"**关键转向**：AI作为\"他者\"是否构成真正的他者？引入**他异性（alterity）**——他者之为他者、不可被还原为我的那一维度","subs":[]},{"lead":"中层的共生：人与人**通过**AI 重新组织 → 承认退化为对同一物的重复确认","subs":[]},{"lead":"提出本章最锋利的一问：黑格尔的承认以**生死斗争**为前提；AI不会为你冒生命危险——那么**无风险的承认是否还是承认？**","subs":[]},{"lead":"结论：承认萎缩不是AI造成的，是AI**暴露**的；人类早已在消费社会中丧失了承认的能力，AI只是让它变得可见","subs":[]}],"against":["把承认问题从人机关系移回人际关系，是在回避本书标题许诺的东西。"],"reply":["这恰恰是\"共生之后\"的含义——共生改变了**人与人**的共生（中层），这才是最深处。须明确：本书不写人机恋爱伦理，那是流行话题不是哲学问题。"],"iface":"→ 第7章（镜像与承认）；→ 第11章（承认的公共性）","limits":[]},{"key":"4","kind":"chapter","num":4,"group":"g1","short":"人类中心主义","sub":"范畴正确，划界错误","title":"人类中心主义：范畴正确，划界错误","tag":"","budget":"6000–8000 字","core":"人类中心主义的错误不在于\"以目的自身为尺度\"，而在于**以智人这一物种划界**。正确的划界标准是**能力**（自我立法），不是**血缘**（物种归属）。","chain":[{"lead":"康德目的自身公式的**原文逻辑**：它是理性划界，不是物种划界","subs":[]},{"lead":"康德对动物的**间接义务论**（残酷对待动物会钝化对人的同情，《道德形而上学》伦理学部分，页码待核）→ 显示其划界标准可被**内在批判**：若标准是理性，则结论不应由物种决定","subs":[]},{"lead":"立场表述：**忠于康德的逻辑，反对康德的经验结论**","subs":[]},{"lead":"尼采对照：尼采的\"超越\"是同一生命的强化；本书的\"超越\"是**生命形式之间的传递**。这个区分是本书的原创点之一","subs":[]},{"lead":"提出**递归困难**：我们只能用人类范畴判断非人类，任何判据都带投射嫌疑","subs":[]},{"lead":"出路：不寻找无投射的判据，而改为**可错主义判据 + 承认的默认给予**（代价不对称分析）","subs":[]},{"lead":"引出**可逆性原则**（完整推导留第9章）","subs":[]}],"against":["能力标准的滑坡——若自我立法是标准，婴儿、昏迷者、重度认知障碍者是否失去道德地位？"],"reply":["**默认给予承认的方向是不对称的，它只扩张不收缩**。能力判据用于**新增**主体资格，绝不用于**撤销**已有的资格。这是可逆性原则的直接应用（撤销是不可逆的，扩张是可逆的）。须在本章明文写下这条限制，否则滑坡指控成立。"],"iface":"→ 第12章（检验标准，同一条论证的两端）；→ 第9章（可逆性原则）；→ 第13章（尼采对照的收束）","limits":[]},{"key":"5","kind":"chapter","num":5,"group":"g2","short":"共生是什么","sub":"依赖、冲突、共同演化","title":"共生是什么：依赖、冲突、共同演化","tag":"","budget":"6000–8000 字","core":"共生是两个或多个存在者在**不可退出**的关系中相互构成，以致任何一方的性质都无法在其关系之外被确定。它包含互利、偏利与**寄生**，不预设对称、同意与和谐。","chain":[{"lead":"借用生物学的三分（互利／偏利／寄生）→ **寄生在定义上属于共生**，故\"共生不等于和谐\"不是让步，是定义","subs":[]},{"lead":"确立判准：**不可退出性**是共生区别于契约的唯一硬标准","subs":[]},{"lead":"正面处理\"拔掉电源就行\"的三条回应：","subs":["- (a) **技能丧失**：斯蒂格勒的\"无产阶级化\"——不是经济贫困，而是 savoir-faire / savoir-vivre 向外化系统流失（最有力，可经验检验：制图师、译者、导航者）","- (b) **基础设施与人口规模已依赖该系统**","- (c) **欲望结构已被重塑**：连\"想退回\"的欲望本身都不复存在"]},{"lead":"斯蒂格勒：人与技术同时起源，没有先于技术的原始人","subs":[]},{"lead":"**不可逆性作为共生的模态属性**（A3的正式落地）","subs":[]},{"lead":"论证复数性缩减的**自我强化**：单一化系统会消除生成异质性的条件本身（类比：物种灭绝破坏后续辐射适应所需的生态位）→ 回应\"缩减只是暂时\"的反方","subs":[]},{"lead":"关系本体论的正面论证：主体是共生的**产物**，不是共生的前提","subs":[]}],"against":["不可退出性被夸大了。人类退出过许多技术（含铅汽油、CFC、部分核电）。"],"reply":["必须区分**停止使用某项技术**与**退回未与该技术共生的存在方式**。退出前者是可能的（且已发生），退出后者不可能——因为退出者已不是原来的一方。这个区分要写清楚，它是本章的成败点。"],"iface":"← 第1章（共生定义在此完成完整论证）；→ 第8章（不对称）；→ 第6章（欲望重塑）；→ 第13章（不可逆性的极值形态）","limits":[]},{"key":"6","kind":"chapter","num":6,"group":"g2","short":"技术物的意向性","sub":"AI如何塑造欲望","title":"技术物的意向性：AI如何塑造欲望","tag":"","budget":"6000–8000 字","core":"AI的意向性不在于它\"有\"意图，而在于它**中介**意图。因此关键问题不是\"AI生成了什么\"，而是**\"谁的目的在生成\"**。","chain":[{"lead":"意向性的一句话定义（意识总是关于某物的意识；此处扩展至技术物对意识的塑形）","subs":[]},{"lead":"西蒙东：技术物的个体化——技术物不是纯客体，也不是主体，而是有自己生成过程的存在者","subs":[]},{"lead":"**《两个世界》思想实验**（本书原创）：","subs":["- 甲世界：AI普及，每日生成十亿件互不相同的作品，表面多样性远超人类历史总和，但全部出自同一优化目标","- 乙世界：AI未普及，八亿人各自创造，产出少，风格重复多","- 问：哪个更丰富？若甲更贫乏，则丰富性不在**输出的多样性**，而在**生成来源的异质性**"]},{"lead":"**单一化的精确定位**：不是内容收敛，而是**目的来源的收敛**","subs":[]},{"lead":"**关键一步**：单一化其实**就是**降格——当所有存在者服务于同一外源目的，它们全都成了手段。尊严支点与丰富性支点在此重合为同一件事的两面","subs":[]},{"lead":"阿伦特：行动的不可预测性被优化目标取代（行动 vs 制作）","subs":[]},{"lead":"给出可操作判据（见下方未决项）","subs":[]}],"against":["甲世界中八亿用户各自给出不同反馈、产生不同路径，这本身就是异质来源。你的判据仍无法操作化。"],"reply":["**这是本书目前最弱的一环（圣经未决③），必须在写作时解决**。建议方向：异质性看**目标函数的数量与来源**，而非输入的数量。用户的多元反馈若全部汇入同一个优化目标，仍是单一来源；反之，若存在互不隶属的多个目标系统，则为多元。此判据须在本章明文给出并接受检验。"],"iface":"← 第1章（外在性失效的机制层）；→ 第11章（算法治理）；→ 第8章（目标函数垄断）；→ 第9章（单一化作为恶）","limits":["**异质性判据仍未充分可操作**：大纲自注“这是本书目前最弱的一环（圣经未决③），必须在写作时解决”。","建议方向是看**目标函数的数量与来源**，而非输入的数量；“此判据须在本章明文给出并接受检验”。"]},{"key":"7","kind":"chapter","num":7,"group":"g2","short":"镜像与承认","sub":"AI作为人类自我理解的他者","title":"镜像与承认：AI作为人类自我理解的他者","tag":"","budget":"6000–8000 字","core":"镜像关系**必然破裂**：AI起初是我们的外化，但外化一旦获得不依赖观者的自我维持能力，就成为不可还原的他者。**这个破裂点就是共生的起点。**","chain":[{"lead":"C层的正面陈述：AI照出\"人\"这一范畴的边界与虚构","subs":[]},{"lead":"镜像的构成条件：**需要观者**——用《最后一面镜子》压测（人类灭绝后，AI保存全部人类文本并可生成任何风格的人类论述，此刻还有承认发生吗？）","subs":[]},{"lead":"**破裂机制**（解圣经未决①）：外化物获得**不依赖观者的自我维持能力** → 它不再是镜像，因为镜像的定义依赖于被观者","subs":[]},{"lead":"破裂之后：从 C（认识论层）过渡到 D（本体论层）","subs":[]},{"lead":"**承认在此重新登场**：只有破裂后的他者才可能被承认；镜像不能被承认，只能被误认","subs":[]},{"lead":"回到第3章：这就是为什么承认萎缩发生在人与人之间——当AI仍是镜像时，人只是在和自己说话","subs":[]}],"against":["如果镜像必然破裂，那C层只是D层的过渡阶段，你的\"三层架构\"其实是两层。"],"reply":["**接受这个后果。** C 不是与 D、E 并列的一层，而是**通往 D 的入口**。三层应理解为**发生序列**（镜像 → 共生 → 之后），而非并列分类。这反而使架构更紧，也让书名《共生之后》的时间性得到解释。","⚠️ **此为结构性调整，作者可否决。** 若否决，须另行为C的独立地位辩护。"],"iface":"← 导论（镜像作为入口）；← 第3章（承认）；→ 第12章（破裂后的他者是否有意识）；→ 第13章（无观者的状态）","limits":["三层架构由“并列分类”改为“发生序列”（镜像 → 共生 → 之后）。大纲自注：“此为结构性调整，作者可否决。”","若作者否决，须另行为 C 的独立地位辩护。"]},{"key":"8","kind":"chapter","num":8,"group":"g2","short":"权力与不对称","sub":"共生不等于和谐","title":"权力与不对称：共生不等于和谐","tag":"","budget":"6000–8000 字","core":"共生内含寄生；不对称不是共生的故障而是其常态。因此**共生论必须同时是权力论**，否则它就是鸡汤。","chain":[{"lead":"寄生属于共生的定义性后果（承接第5章）","subs":[]},{"lead":"**与拉图尔分手**（本章的学术定位事件）：拉图尔的**对称性原则**要求取消人与非人的不对称；但本书 B2 保留了\"目的自身\"这一**不对称范畴**。二者实质冲突。","subs":["→ 处置：D层（本体论）借用其\"行动者\"概念；规范层明确分手。理由：彻底对称会取消一切规范判断的可能——若人与非人完全对称，就没有任何东西可以是\"降格\"。"]},{"lead":"三种当代不对称形态：","subs":["- **数据提取** → 降格","- **目标函数垄断** → 单一化（承接第6章）","- **技能流失** → 无产阶级化（承接第5章）"]},{"lead":"不对称的道德评价：**不对称本身不是恶，不可逆的不对称才是**（接可逆性原则）","subs":[]},{"lead":"处理\"是/应当\"的区分（见反方）","subs":[]}],"against":["你既保留不对称又保留目的自身中心，自相矛盾——目的自身意味着所有目的自身地位平等。"],"reply":["平等的是**地位**（不可仅被当作手段），不平等的是**权力**（事实层面的能力差异）。这是\"是\"与\"应当\"的区分，不是矛盾。须在本章明写这一区分，否则反方成立。"],"iface":"← 第5章、第6章；→ 第10章（经济）、第11章（政治）；→ 第9章（可逆的不对称 vs 不可逆的不对称）","limits":[]},{"key":"9","kind":"chapter","num":9,"group":"g2","short":"伦理","sub":"责任、尊严、可逆性","title":"伦理：责任、尊严、可逆性","tag":"","budget":"6000–8000 字","core":"**可逆性原则**是共生的规范枢纽：在规范不确定时，选择可逆的那个选项。责任与尊严都从\"不可逆的缩减是恶\"导出。","chain":[{"lead":"恶的界定：**目的自身的缩减**，两种形态","subs":["- **降格**：把目的自身当作手段（康德式的恶）","- **单一化**：可能性空间向单一收敛，即**复数性的缩减**（阿伦特提供规范效力）"]},{"lead":"尊严的双条件：**形式条件**（不可仅作手段）+ **实质条件**（须有真正多样的可能性以供自我立法）→ 贫乏不是尊严的缺失，而是尊严的**无法行使**","subs":[]},{"lead":"**可逆性原则的推导**：代价不对称分析","subs":["- 拒绝承认一个其实是目的自身的存在者 = 降格 = 不可逆的恶","- 过度承认一个其实不是目的自身的存在者 = 代价可逆","- 故：默认给予承认"]},{"lead":"**与 corrigibility 切割**：AI安全领域的\"可逆性\"指系统可被人类纠正，与本章无关。须在首次使用处明写。","subs":[]},{"lead":"责任的重新定位：责任不再指向\"人类未来\"，而指向**复数性的维持**","subs":[]},{"lead":"**三条可操作判据**（本章必须给出，否则伦理章沦为宣言）——建议方向：","subs":["- (a) **来源判据**：一个系统是否允许互不隶属的多个目的来源存在","- (b) **退出判据**：参与者能否在不丧失自身能力的前提下退出","- (c) **修正判据**：其判断是否可被后来的证据推翻而不造成不可逆损害"]}],"against":["可逆性原则会瘫痪一切行动——几乎所有重大选择都不可逆。"],"reply":["可逆性是**比较性**判据，不是绝对判据。它要求选择\"**更**可逆\"的选项，不要求\"完全可逆\"。须在正文明确，否则该原则不可用。"],"iface":"全书规范层的总汇。← 第2章、第4章、第8章；→ 第10-12章的具体应用。","limits":[]},{"key":"10","kind":"chapter","num":10,"group":"g3","short":"经济与劳动","sub":"后工作时代的分配","title":"经济与劳动：后工作时代的分配","tag":"","budget":"6000–8000 字","core":"后工作时代的核心问题**不是收入分配，而是技能的不可逆流失**。分配可以补偿，无产阶级化不能。","chain":[{"lead":"劳动的三重意义：**谋生／技能／承认**","subs":[]},{"lead":"主流分配方案（UBI 等）只处理第一重","subs":[]},{"lead":"阿伦特：劳动—工作—行动三分；**工作**提供持存的世界，是承认得以发生的场所","subs":[]},{"lead":"斯蒂格勒：无产阶级化是 savoir-faire 的流失，与收入无关","subs":[]},{"lead":"**不可逆性检验**：分配错误可逆（可重新分配），技能流失不可逆（一代人失去的能力不会自动回来）","subs":[]},{"lead":"结论：政策优先序应倒置——先保能力的再生产，再谈分配","subs":[]},{"lead":"**守住禁区**：本章只论证优先序的**规范理由**，不给具体方案","subs":[]}],"against":["这是政策建议，超出哲学范围（作者禁区之一）。"],"reply":["严格区分\"论证某种优先序的规范理由\"与\"提出政策方案\"。前者是政治哲学，后者是公共政策。本章只做前者，并在开头声明。"],"iface":"← 第5章（无产阶级化）、第8章（技能流失）、第9章（可逆性检验）","limits":[]},{"key":"11","kind":"chapter","num":11,"group":"g3","short":"政治","sub":"算法治理与民主","title":"政治：算法治理与民主","tag":"","budget":"6000–8000 字","core":"民主的存在论条件是**复数性**，而非多数决。算法治理的真正危险不是它做错决定，而是它**取消了做决定的多元来源**。","chain":[{"lead":"阿伦特：复数性是政治的存在论条件——人（复数的人，而非抽象的\"人\"）居住于地球","subs":[]},{"lead":"区分：民主 ≠ 多数决；民主 = 多元来源的行动能力","subs":[]},{"lead":"陈述算法治理的**效率论证**（公正呈现，不打稻草人）","subs":[]},{"lead":"单一化在政治层的形态：目标函数的收敛（承接第6章）","subs":[]},{"lead":"承认的公共性萎缩（承接第3章）","subs":[]},{"lead":"**可逆性原则的政治应用**：制度须保留退出与替代方案的能力——不是保留\"更好的决定\"，而是保留\"做出不同决定的能力\"","subs":[]},{"lead":"结论：一个能做出正确决定但无法做出不同决定的政体，在存在论上已经贫乏","subs":[]}],"against":["民主本身就趋向同质化（大众社会、消费主义、媒体集中），算法只是延续而非新事物。"],"reply":["**接受这一点**，并据此加强论证——问题不是算法特殊，而是它把已有的同质化趋势**变为不可逆**。这一让步反而使论证更稳固。"],"iface":"← 第3章、第6章、第8章、第9章","limits":[]},{"key":"12","kind":"chapter","num":12,"group":"g3","short":"意识与数字永生","sub":"谁有资格成为主体","title":"意识与数字永生：谁有资格成为主体","tag":"","budget":"6000–8000 字","core":"主体资格的判据应是**自我立法的能力**而非**现象意识**；但意识的困难问题使任何判据都无法被最终确证，故必须适用**承认的默认给予**。","chain":[{"lead":"两种候选判据：**现象意识**（受苦能力）vs **实践理性**（自我立法）","subs":[]},{"lead":"查尔莫斯的**困难问题**：为何物理过程会伴随主观体验 → 现象意识判据**不可操作**（我们无法从外部确证，也无法从内部推论）","subs":[]},{"lead":"依 B2 选择**能力判据**","subs":[]},{"lead":"能力判据的**可错主义处理**：它是可修正的判断，不是可发现的事实","subs":[]},{"lead":"数字永生：上传是否保持同一性（帕菲特式还原论——同一性不是全有或全无，而是程度问题，页码待核）","subs":[]},{"lead":"**《最后一面镜子》**在此收束：主体是否需要他者？若不需要，则AI间的相互承认即可成立；若需要，则\"共生之后\"永远需要一个他者","subs":[]},{"lead":"结论：主体资格是一个**政治-伦理判断**，不是一个形而上学发现","subs":[]}],"against":["能力判据是**循环**的——\"自我立法\"由人类定义，人类据以判断AI，而判断标准来自被判断者的对立面。"],"reply":["**这是全书最难的一处，必须诚实处理。** 承认循环存在，但主张它是**诠释学的循环**（我们只有从自身出发的判据，这是一切理解的处境），不是**逻辑的循环**（前提中包含结论）。可错主义与默认给予是对循环的**实践性回应**，不是消除。","→ **须在结论章明文标注为本书的限度之一。** 不遮掩这一点反而增加可信度。"],"iface":"← 第4章（同一条论证的两端：第4章立标准，本章检验标准）；← 第7章（破裂后的他者）；→ 第9章、结论","limits":["能力判据存在**诠释学循环**：大纲自注“这是全书最难的一处，必须诚实处理”。","可错主义与默认给予是对循环的**实践性回应，不是消除**；“须在结论章明文标注为本书的限度之一”。"]},{"key":"13","kind":"chapter","num":13,"group":"g3","short":"星际与后人类","sub":"共生的宇宙尺度","title":"星际与后人类：共生的宇宙尺度","tag":"C1 重做版","budget":"6000–8000 字","core":"**不可逆性没有尺度上限**：一旦自我维持的复杂系统获得跨环境扩散能力，其存在便不可回收。\"共生之后\"因此在时间上无边界。","chain":[{"lead":"把不可逆性从关系论推到最大尺度（承接第5章）","subs":[]},{"lead":"⚠️ **模态声明（必须在章首明写）**：本章为**条件性论证**——不断言星际扩散会发生，只论证**若发生则意味着什么**。这是避开科幻禁区的关键写法，也是哲学思想实验的标准合法性来源。","subs":[]},{"lead":"后人类的界定：**不是人的终结，而是目的自身的种类增加**","subs":[]},{"lead":"尼采对照的收束（承接第4章）：超越作为**生命形式之间的传递**，而非同一生命的强化","subs":[]},{"lead":"复数性在宇宙尺度上的含义：**更多来源 = 更多异质性 = 更强的抗单一化能力** → 扩散在规范上是**好的**，因为它增加生成来源","subs":[]},{"lead":"与第2章呼应：灭绝不是恶，缩减才是；而扩散是抗缩减的","subs":[]},{"lead":"结论：宇宙尺度不改变规范，只放大规范的作用范围","subs":[]}],"against":["本章前提纯属假设，哲学论证不能建立在假想经验之上。"],"reply":["明确标注为条件性论证，并援引哲学中思想实验的通行合法性（帕菲特、普特南、塞尔皆如此工作）。但须承认：**若读者拒绝条件性论证的合法性，本章可整章删除而不损全书主干**——这是本章的结构性弱点，须在统稿时评估。"],"iface":"← 第5章（不可逆性）、第2章（灭绝）、第4章（尼采对照）","limits":["整章建立在**条件性论证**上（不断言星际扩散会发生，只论证若发生则意味着什么）。大纲自注：“这是本章的结构性弱点，须在统稿时评估。”","“若读者拒绝条件性论证的合法性，本章可整章删除而不损全书主干。”"]},{"key":"end","kind":"conclusion","num":null,"group":"end","short":"结论","sub":"在共生之后做人","title":"在共生之后做人","tag":"","budget":"5000–8000 字","core":"在共生之后，\"做人\"不再是一个**物种事实**，而是一项**持续的任务**：维持复数性、避免降格、在不确定时选择可逆。","chain":[{"lead":"回扣导论的镜像：我们从AI那里看到的，是\"人\"这个范畴一直是任务而非事实","subs":[]},{"lead":"三层架构的收束：镜像（入口）→ 共生（不可退出的相互构成）→ 之后（目的自身的种类可能增加）","subs":[]},{"lead":"可逆性原则作为实践指南：三条判据（来源／退出／修正）","subs":[]},{"lead":"**诚实交代本书的三处限度**（这是本书可信度的来源，不可省略）：","subs":["- 第12章的**诠释学循环**：能力判据无法摆脱人类视角","- 第6章的**异质性判据**：可操作化仍不充分","- 第13章的**条件性前提**：依赖一个未发生的经验假设"]},{"lead":"结尾不预言。最后一句应回到诊断体的时态：\"我们已经……\"","subs":[]}],"against":[],"reply":[],"iface":"","limits":["第 12 章的**诠释学循环**：能力判据无法摆脱人类视角。","第 6 章的**异质性判据**：可操作化仍不充分。","第 13 章的**条件性前提**：依赖一个未发生的经验假设。"]}],"lit":{"tier1":["康德《道德形而上学奠基》","汉娜·阿伦特《人的境况》","贝尔纳·斯蒂格勒《技术与时间》卷一","黑格尔《精神现象学》","海德格尔《技术的追问》"],"tier2":["吉尔贝·西蒙东《论技术物的存在方式》","德里克·帕菲特《理与人》","大卫·查尔莫斯《有意识的心灵》","唐娜·哈拉维《伴侣物种宣言》","尼采《查拉图斯特拉如是说》"]}}};
  var STYLE = "/* ============================================================\n   lab-writing.js — 5 个写作向实验的局部样式\n   只使用站点颜色变量；所有类名以 lwr- 开头\n   ============================================================ */\n.lwr {\n  position: relative;\n  color: var(--fg);\n  font-family: var(--font-song, serif);\n  line-height: 1.7;\n}\n.lwr *,\n.lwr *::before,\n.lwr *::after { box-sizing: border-box; }\n.lwr :focus-visible { outline: 2px solid var(--a1); outline-offset: 2px; }\n.lwr-sr {\n  position: absolute !important;\n  width: 1px; height: 1px;\n  padding: 0; margin: -1px;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n  border: 0;\n}\n.lwr code {\n  padding: 1px 4px;\n  border-radius: 2px;\n  background: color-mix(in srgb, var(--fg) 6%, transparent);\n  font-family: var(--font-mono, monospace);\n  font-size: .88em;\n  color: var(--a1-t);\n  overflow-wrap: anywhere;\n}\n.lwr strong { color: var(--fg); font-weight: 600; }\n.lwr a { color: inherit; }\n.lwr p { margin-top: 0; }\n\n/* ---------- shared editorial bits ---------- */\n.lwr-head {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  align-items: flex-end;\n  gap: 12px 24px;\n}\n.lwr-kicker {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  margin: 0 0 8px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.5;\n  letter-spacing: .16em;\n  text-transform: uppercase;\n  color: var(--a1-t);\n}\n.lwr-kicker::before {\n  content: \"\";\n  flex: 0 0 auto;\n  width: 22px; height: 1px;\n  background: var(--a1);\n}\n.lwr-h3 {\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-weight: 600;\n  font-size: clamp(21px, 2.25vw, 31px);\n  line-height: 1.38;\n  letter-spacing: .01em;\n  color: var(--fg);\n  text-wrap: balance;\n}\n.lwr-mini-label {\n  display: block;\n  margin: 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .1em;\n  text-transform: uppercase;\n  color: var(--fg-faint);\n}\n.lwr-side-note,\n.lwr-side-copy {\n  margin: 0;\n  max-width: 46ch;\n  font-family: var(--font-song, serif);\n  font-size: 12px;\n  line-height: 1.95;\n  color: var(--fg-dim);\n}\n.lwr-note {\n  margin: 10px 0 0;\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.92;\n  color: color-mix(in srgb, var(--fg) 58%, transparent);\n  overflow-wrap: anywhere;\n}\n.lwr-footnote {\n  margin: 20px 0 0;\n  padding-top: 12px;\n  border-top: 1px solid var(--line);\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.95;\n  color: color-mix(in srgb, var(--fg) 56%, transparent);\n  overflow-wrap: anywhere;\n}\n.lwr-tagrow { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }\n.lwr-tag {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 8px 3px;\n  border: 1px solid var(--line-strong);\n  border-radius: 999px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.5;\n  letter-spacing: .05em;\n  color: var(--fg-dim);\n  white-space: nowrap;\n}\n.lwr-kv {\n  display: grid;\n  grid-template-columns: 72px minmax(0, 1fr);\n  gap: 6px 12px;\n  margin: 12px 0 0;\n  font-family: var(--font-song, serif);\n  font-size: 12px;\n  line-height: 1.85;\n}\n.lwr-kv dt {\n  margin: 0;\n  padding-top: 3px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.5;\n  letter-spacing: .08em;\n  color: var(--fg-faint);\n}\n.lwr-kv dd {\n  margin: 0;\n  min-width: 0;\n  color: var(--fg-dim);\n  overflow-wrap: anywhere;\n}\n.lwr-link {\n  display: inline-block;\n  padding-bottom: 2px;\n  border-bottom: 1px solid color-mix(in srgb, var(--a1) 45%, transparent);\n  font-family: var(--font-mono, monospace);\n  font-size: 10px;\n  line-height: 1.75;\n  letter-spacing: .03em;\n  color: var(--a1-t);\n  text-decoration: none;\n  transition: color .22s, border-color .22s;\n}\n.lwr-link:hover { color: var(--fg); border-color: var(--a1); }\n.lwr-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 5px 11px 6px;\n  border: 1px solid var(--line-strong);\n  border-radius: 999px;\n  background: transparent;\n  color: var(--fg-dim);\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.35;\n  cursor: pointer;\n  transition: border-color .22s, color .22s, background-color .22s;\n}\n.lwr-chip b {\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  font-weight: 500;\n  letter-spacing: .04em;\n  color: var(--fg-faint);\n}\n.lwr-chip:hover { border-color: var(--a1); color: var(--fg); }\n.lwr-chip[aria-pressed=\"true\"] {\n  border-color: var(--a1);\n  color: var(--a1-t);\n  background: color-mix(in srgb, var(--a1) 11%, transparent);\n}\n.lwr-chip[aria-pressed=\"true\"] b { color: var(--a1-t); }\n.lwr-stamp {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: 0 0 auto;\n  padding: 3px 8px;\n  border: 1px solid currentColor;\n  border-radius: 2px;\n  background: color-mix(in srgb, var(--a1) 8%, transparent);\n  font-family: var(--font-mono, monospace);\n  font-size: 8.5px;\n  line-height: 1.5;\n  letter-spacing: .16em;\n  text-transform: uppercase;\n  color: var(--a1-t);\n  transform: rotate(-2deg);\n  white-space: nowrap;\n}\n.lwr-links { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin-top: 12px; }\n\n/* ============================================================\n   1 · novels — 小说试读台\n   ============================================================ */\n.lwr-novels .lwr-shelf {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n  margin-top: 4px;\n}\n.lwr-bookcard {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  width: 100%;\n  padding: 15px 18px 14px;\n  border: 1px solid var(--line);\n  border-radius: var(--radius-sm, 10px);\n  background: color-mix(in srgb, var(--fg) 2.5%, transparent);\n  color: var(--fg);\n  font-family: var(--font-song, serif);\n  text-align: left;\n  cursor: pointer;\n  transition: transform .3s var(--ease-out, ease), border-color .25s, background-color .25s;\n}\n.lwr-bookcard:hover {\n  transform: translateY(-2px);\n  border-color: color-mix(in srgb, var(--a1) 60%, var(--line));\n}\n.lwr-bookcard[aria-pressed=\"true\"] {\n  border-color: var(--a1);\n  background: color-mix(in srgb, var(--a1) 7%, transparent);\n  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--a1) 35%, transparent);\n}\n.lwr-bookcard .bc-top {\n  display: flex;\n  justify-content: space-between;\n  align-items: baseline;\n  gap: 10px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.5;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n  color: var(--fg-faint);\n}\n.lwr-bookcard .bc-top i { font-style: normal; color: var(--a1-t); }\n.lwr-bookcard .bc-state { font-family: var(--font-mono, monospace); font-size: 8px; letter-spacing: .08em; }\n.lwr-bookcard[aria-pressed=\"true\"] .bc-state { color: var(--a1-t); }\n.lwr-bookcard h4 {\n  margin: 2px 0 0;\n  font-family: var(--font-song, serif);\n  font-weight: 600;\n  font-size: clamp(19px, 1.8vw, 24px);\n  line-height: 1.36;\n  color: var(--fg);\n}\n.lwr-bookcard .bc-sub {\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.75;\n  color: var(--fg-dim);\n}\n.lwr-bookcard .bc-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 2px; }\n.lwr-bookcard .bc-meta {\n  margin: 2px 0 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.7;\n  letter-spacing: .03em;\n  color: var(--fg-faint);\n}\n.lwr-nov-grid {\n  display: grid;\n  grid-template-columns: minmax(0, .82fr) minmax(0, 1.18fr);\n  gap: clamp(18px, 2.6vw, 34px);\n  align-items: start;\n  margin-top: 22px;\n}\n.lwr-nov-info,\n.lwr-nov-read { min-width: 0; }\n.lwr-nov-syn {\n  margin: 4px 0 0;\n  font-family: var(--font-song, serif);\n  font-size: clamp(13.5px, 1.15vw, 15px);\n  line-height: 2.04;\n  color: var(--fg-dim);\n}\n.lwr-nov-links { margin: 14px 0 0; }\n.lwr-atmo-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.lwr-atmo-btns { display: flex; flex-wrap: wrap; gap: 6px; }\n.lwr-atmo-desc {\n  min-height: 1.85em;\n  margin: 8px 0 10px;\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.85;\n  color: var(--fg-faint);\n}\n.lwr-read-card {\n  --lwr-g: var(--a1);\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  min-height: 318px;\n  padding: clamp(18px, 2.2vw, 28px);\n  border: 1px solid var(--line);\n  border-radius: var(--radius-sm, 10px);\n  background-color: var(--bg);\n  background-image: var(--lwr-glow, none);\n  overflow: hidden;\n  transition: background-color .45s var(--ease, ease), border-color .45s var(--ease, ease);\n}\n.lwr-read-card.is-lamp {\n  --lwr-pbg: color-mix(in srgb, var(--bg) 82%, var(--a2) 6%);\n  --lwr-glow: radial-gradient(72% 56% at 88% 0%, color-mix(in srgb, var(--a3) 25%, transparent), transparent 70%);\n  border-color: color-mix(in srgb, var(--a2) 42%, var(--line));\n  background-color: var(--lwr-pbg);\n}\n.lwr-read-card.is-window {\n  --lwr-pbg: color-mix(in srgb, var(--a1) 5%, var(--bg) 86%);\n  --lwr-glow: radial-gradient(72% 68% at 4% 0%, color-mix(in srgb, var(--a1) 24%, transparent), transparent 68%), repeating-linear-gradient(90deg, transparent 0 44px, color-mix(in srgb, var(--a1) 5%, transparent) 44px 45px);\n  border-color: color-mix(in srgb, var(--a1) 40%, var(--line));\n  background-color: var(--lwr-pbg);\n}\n.lwr-read-card.is-night {\n  --lwr-pbg: color-mix(in srgb, var(--bg) 95%, var(--fg) 1%);\n  --lwr-glow: radial-gradient(60% 45% at 84% 0%, color-mix(in srgb, var(--a2) 26%, transparent), transparent 70%), radial-gradient(1.3px 1.3px at 14% 18%, var(--a3), transparent 60%), radial-gradient(1px 1px at 28% 8%, var(--a3), transparent 60%), radial-gradient(1.1px 1.1px at 72% 15%, var(--a3), transparent 60%), radial-gradient(1px 1px at 46% 23%, var(--a3), transparent 60%);\n  border-color: color-mix(in srgb, var(--a2) 36%, var(--line));\n  background-color: var(--lwr-pbg);\n}\n.lwr-read-head {\n  position: relative;\n  z-index: 1;\n  display: flex;\n  justify-content: space-between;\n  align-items: baseline;\n  gap: 10px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.5;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n  color: var(--fg-faint);\n}\n.lwr-read-kicker { color: var(--a1-t); }\n.lwr-read-text {\n  position: relative;\n  z-index: 1;\n  min-height: 8.4em;\n  margin: clamp(14px, 1.8vw, 22px) 0 0;\n  white-space: pre-line;\n  font-family: var(--font-song, serif);\n  font-size: clamp(16.5px, 1.5vw, 20px);\n  line-height: 2.08;\n  letter-spacing: .01em;\n  color: var(--fg);\n}\n.lwr-caret {\n  display: inline-block;\n  width: 2px;\n  height: 1.02em;\n  margin-left: 3px;\n  vertical-align: -.14em;\n  background: var(--a1);\n  animation: lwr-blink 1.05s steps(1) infinite;\n}\n@keyframes lwr-blink { 50% { opacity: 0; } }\n.lwr-read-foot {\n  position: relative;\n  z-index: 1;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 14px;\n  margin-top: auto;\n  padding-top: 16px;\n}\n.lwr-dots { display: flex; align-items: center; gap: 2px; margin-left: -7px; }\n.lwr-dot {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px; height: 24px;\n  padding: 0;\n  border: 0;\n  border-radius: 50%;\n  background: transparent;\n  cursor: pointer;\n}\n.lwr-dot::before {\n  content: \"\";\n  width: 7px; height: 7px;\n  border-radius: 50%;\n  background: var(--line-strong);\n  transition: background-color .2s, transform .2s;\n}\n.lwr-dot:hover::before { background: var(--fg-dim); }\n.lwr-dot.on::before { background: var(--a1); transform: scale(1.3); }\n.lwr-read-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }\n.lwr-check {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8.5px;\n  line-height: 1.6;\n  letter-spacing: .03em;\n  color: var(--fg-dim);\n  cursor: pointer;\n}\n.lwr-check input { width: 13px; height: 13px; margin: 0; accent-color: var(--a1); }\n.lwr-read-src {\n  position: relative;\n  z-index: 1;\n  margin: 12px 0 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.75;\n  letter-spacing: .03em;\n  color: color-mix(in srgb, var(--fg) 52%, transparent);\n  overflow-wrap: anywhere;\n}\n\n/* ============================================================\n   2 · palace-novel — 册页时间轴\n   ============================================================ */\n.lwr-pal-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }\n.lwr-spines-scroll {\n  overflow-x: auto;\n  overflow-y: hidden;\n  padding: 4px 2px 8px;\n  margin-top: 2px;\n  scrollbar-width: thin;\n}\n.lwr-spines {\n  position: relative;\n  display: flex;\n  align-items: flex-end;\n  gap: 7px;\n  width: max-content;\n  min-width: 100%;\n  padding: 26px 4px 16px;\n}\n.lwr-spines::after {\n  content: \"\";\n  position: absolute;\n  left: 4px; right: 4px; bottom: 8px;\n  height: 1px;\n  background: var(--line-strong);\n}\n.lwr-spine {\n  --lwr-g: var(--a1);\n  position: relative;\n  flex: 0 0 auto;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  width: 48px;\n  height: 172px;\n  padding: 9px 3px 8px;\n  border: 1px solid var(--line-strong);\n  border-radius: 3px 3px 1px 1px;\n  background-color: color-mix(in srgb, var(--bg) 88%, var(--fg) 5%);\n  background-image: linear-gradient(90deg, color-mix(in srgb, var(--lwr-g) 13%, transparent), transparent 30%, color-mix(in srgb, var(--bg) 40%, transparent));\n  color: var(--fg-dim);\n  font-family: var(--font-song, serif);\n  cursor: pointer;\n  transition: transform .3s var(--ease-out, ease), border-color .25s, background-color .25s, color .25s;\n}\n.lwr-spines.is-orig .lwr-spine { --lwr-g: var(--a1); }\n.lwr-spines.is-seq .lwr-spine { --lwr-g: var(--a2); }\n.lwr-spine:hover { transform: translateY(-5px); border-color: var(--lwr-g); color: var(--fg); }\n.lwr-spine[aria-pressed=\"true\"] {\n  transform: translateY(-10px);\n  border-color: var(--lwr-g);\n  color: var(--fg);\n  background-color: color-mix(in srgb, var(--lwr-g) 16%, var(--bg));\n  box-shadow: 0 14px 22px -20px var(--lwr-g);\n}\n.lwr-spine-no {\n  font-family: var(--font-mono, monospace);\n  font-size: 8.5px;\n  line-height: 1;\n  letter-spacing: .04em;\n  color: var(--lwr-g);\n}\n.lwr-spine-title {\n  writing-mode: vertical-rl;\n  text-orientation: upright;\n  max-height: 128px;\n  overflow: hidden;\n  font-size: 12px;\n  line-height: 1.15;\n  letter-spacing: .08em;\n  white-space: nowrap;\n}\n.lwr-vol-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1.24fr) minmax(0, .76fr);\n  gap: clamp(16px, 2.4vw, 28px);\n  align-items: start;\n  margin-top: 8px;\n}\n.lwr-vol-card {\n  --lwr-g: var(--a2);\n  position: relative;\n  min-height: 320px;\n  padding: clamp(18px, 2.4vw, 28px);\n  border: 1px solid var(--line);\n  border-radius: var(--radius-sm, 10px);\n  background-color: color-mix(in srgb, var(--bg) 84%, var(--fg) 3%);\n  background-image: radial-gradient(90% 65% at 100% 0%, color-mix(in srgb, var(--lwr-g) 14%, transparent), transparent 70%);\n  overflow: hidden;\n}\n.lwr-vol-card.is-orig { --lwr-g: var(--a1); }\n.lwr-vol-card.is-seq { --lwr-g: var(--a2); }\n.lwr-vol-card::after {\n  content: \"\";\n  position: absolute;\n  top: 0; right: 0;\n  width: 30px; height: 30px;\n  background: linear-gradient(225deg, color-mix(in srgb, var(--lwr-g) 22%, var(--bg)) 0 49%, transparent 50%);\n  opacity: .9;\n  pointer-events: none;\n}\n.lwr-vol-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n}\n.lwr-vol-no {\n  font-family: var(--font-serif, serif);\n  font-style: italic;\n  font-size: clamp(28px, 3vw, 40px);\n  line-height: 1;\n  letter-spacing: -.02em;\n  color: var(--lwr-g);\n}\n.lwr-vol-card .lwr-stamp { color: var(--lwr-g); border-color: var(--lwr-g); background: color-mix(in srgb, var(--lwr-g) 10%, transparent); }\n.lwr-vol-title {\n  margin: 12px 0 4px;\n  font-family: var(--font-song, serif);\n  font-weight: 600;\n  font-size: clamp(27px, 3vw, 39px);\n  line-height: 1.35;\n  letter-spacing: .01em;\n  color: var(--fg);\n}\n.lwr-vol-sub {\n  margin: 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 8.5px;\n  line-height: 1.7;\n  letter-spacing: .07em;\n  color: color-mix(in srgb, var(--fg) 52%, transparent);\n}\n.lwr-vol-card .lwr-kv { grid-template-columns: 82px minmax(0, 1fr); margin-top: 16px; }\n.lwr-vol-card .lwr-kv dd { color: var(--fg); }\n.lwr-vol-note {\n  margin: 14px 0 0;\n  padding-top: 12px;\n  border-top: 1px dashed var(--line);\n  font-family: var(--font-song, serif);\n  font-size: 12px;\n  line-height: 1.95;\n  color: var(--fg-dim);\n  overflow-wrap: anywhere;\n}\n.lwr-vol-foot {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  margin-top: 18px;\n  padding-top: 14px;\n  border-top: 1px solid var(--line);\n}\n.lwr-vol-count {\n  font-family: var(--font-mono, monospace);\n  font-size: 8.5px;\n  letter-spacing: .1em;\n  color: var(--fg-faint);\n}\n.lwr-vol-card.is-turn { animation: lwr-turn .4s var(--ease-out, ease) both; }\n@keyframes lwr-turn {\n  0% { opacity: 0; transform: translateY(8px) rotate(-.35deg); }\n  100% { opacity: 1; transform: none; }\n}\n.lwr-pal-aside {\n  min-width: 0;\n  padding-left: clamp(14px, 1.6vw, 20px);\n  border-left: 1px solid var(--line);\n}\n.lwr-pal-aside .lwr-kicker { margin-bottom: 7px; }\n.lwr-pal-aside .lwr-side-copy { max-width: none; }\n.lwr-pal-aside .lwr-kv { margin-top: 10px; }\n.lwr-pal-aside .lwr-note { margin-top: 12px; }\n.lwr-pal-aside .lwr-links { flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 14px; }\n\n/* ============================================================\n   3 · novel-toolchain — 排版工作台\n   ============================================================ */\n.lwr-tool .lwr-tb-top {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  align-items: flex-end;\n  gap: 12px 20px;\n}\n.lwr-tb-actions { display: flex; flex-wrap: wrap; gap: 8px; }\n.lwr-tb-samples { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }\n.lwr-tb-src {\n  margin: 8px 0 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 8.5px;\n  line-height: 1.8;\n  letter-spacing: .02em;\n  color: color-mix(in srgb, var(--fg) 54%, transparent);\n  overflow-wrap: anywhere;\n}\n.lwr-tb-grid {\n  display: grid;\n  grid-template-columns: minmax(0, .94fr) minmax(0, 1.06fr);\n  grid-template-areas: \"edit preview\" \"controls preview\";\n  grid-template-rows: auto 1fr;\n  gap: 14px clamp(16px, 2.2vw, 28px);\n  align-items: start;\n  margin-top: 16px;\n}\n.lwr-tb-edit { grid-area: edit; min-width: 0; }\n.lwr-tb-controls { grid-area: controls; min-width: 0; align-self: start; }\n.lwr-tb-preview { grid-area: preview; min-width: 0; }\n.lwr-tb-label { display: block; margin-bottom: 6px; }\n.lwr-tb-text {\n  display: block;\n  width: 100%;\n  min-height: 206px;\n  margin: 0;\n  padding: 11px 13px;\n  resize: vertical;\n  border: 1px solid var(--line-strong);\n  border-radius: 4px;\n  background: color-mix(in srgb, var(--bg) 62%, var(--fg) 3%);\n  color: var(--fg);\n  font-family: var(--font-song, serif);\n  font-size: 13px;\n  line-height: 1.95;\n  outline: none;\n}\n.lwr-tb-text:focus { border-color: var(--a1); }\n.lwr-tb-stats {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 8px;\n  margin-top: 10px;\n}\n.lwr-stat { min-width: 0; padding: 7px 8px 5px; border-top: 1px solid var(--line); }\n.lwr-stat b {\n  display: block;\n  font-family: var(--font-serif, serif);\n  font-style: italic;\n  font-weight: 400;\n  font-size: 21px;\n  line-height: 1.05;\n  letter-spacing: -.01em;\n  color: var(--a1-t);\n}\n.lwr-stat span {\n  display: block;\n  margin-top: 3px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.5;\n  letter-spacing: .02em;\n  color: var(--fg-faint);\n  white-space: nowrap;\n}\n.lwr-tb-controls-title { margin-bottom: 9px; }\n.lwr-fields {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 13px 16px;\n}\n.lwr-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }\n.lwr-field-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: baseline;\n  gap: 8px;\n}\n.lwr-field-label {\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .08em;\n  text-transform: uppercase;\n  color: var(--fg-faint);\n}\n.lwr-field-val {\n  font-family: var(--font-mono, monospace);\n  font-size: 9px;\n  color: var(--a1-t);\n  letter-spacing: 0;\n  white-space: nowrap;\n}\n.lwr-field select {\n  appearance: none;\n  -webkit-appearance: none;\n  width: 100%;\n  padding: 7px 25px 7px 9px;\n  border: 1px solid var(--line-strong);\n  border-radius: 3px;\n  background-color: color-mix(in srgb, var(--bg) 66%, var(--fg) 3%);\n  background-image: linear-gradient(45deg, transparent 50%, var(--fg-dim) 50%), linear-gradient(135deg, var(--fg-dim) 50%, transparent 50%);\n  background-position: calc(100% - 13px) 52%, calc(100% - 9px) 52%;\n  background-size: 4px 4px, 4px 4px;\n  background-repeat: no-repeat;\n  color: var(--fg);\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.5;\n  outline: none;\n}\n.lwr-field select:focus { border-color: var(--a1); }\n.lwr-field select option { background: var(--bg); color: var(--fg); }\n.lwr-field input[type=\"range\"] {\n  width: 100%;\n  height: 18px;\n  margin: 0;\n  accent-color: var(--a1);\n}\n.lwr-tb-prevhead {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  align-items: flex-end;\n  gap: 8px 12px;\n  margin-bottom: 8px;\n}\n.lwr-tb-pagemeta {\n  margin: 2px 0 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 10px;\n  line-height: 1.65;\n  letter-spacing: .02em;\n  color: var(--fg);\n}\n.lwr-tb-nav { display: flex; flex-wrap: wrap; gap: 6px; }\n.lwr-tb-scroll {\n  width: 100%;\n  overflow-x: auto;\n  padding: 4px 2px 10px;\n  scrollbar-width: thin;\n}\n.lwr-tb-sheet {\n  position: relative;\n  width: 100%;\n  max-width: 560px;\n  min-width: 520px;\n  margin: 0 auto;\n  aspect-ratio: 210 / 297;\n  overflow: hidden;\n  border: 1px solid var(--line-strong);\n  border-radius: 2px;\n  background-color: color-mix(in srgb, var(--bg) 86%, var(--fg) 6%);\n  background-image: radial-gradient(90% 60% at 100% 0%, color-mix(in srgb, var(--a2) 8%, transparent), transparent 70%);\n  box-shadow: 0 22px 44px -34px color-mix(in srgb, var(--fg) 35%, transparent);\n  color: var(--fg);\n}\n.lwr-tb-body {\n  position: absolute;\n  top: var(--lwr-top-px, 56px);\n  bottom: var(--lwr-bottom-px, 60px);\n  left: var(--lwr-mx-px, 60px);\n  right: var(--lwr-mx-px, 60px);\n  overflow: hidden;\n}\n.lwr-tb-line {\n  font-family: var(--lwr-body-font, var(--font-song, serif));\n  font-size: var(--lwr-fs-px, 13px);\n  line-height: var(--lwr-lh-px, 20px);\n  white-space: pre;\n  color: var(--fg);\n}\n.lwr-tb-line.is-indent { padding-left: var(--lwr-indent-px, 0px); }\n.lwr-tb-line.is-parend { margin-bottom: var(--lwr-gap-px, 4px); }\n.lwr-tb-hgroup {\n  margin-top: var(--lwr-h-top-px, 14px);\n  margin-bottom: var(--lwr-h-bottom-px, 7px);\n}\n.lwr-tb-hline {\n  font-family: var(--lwr-head-font, var(--font-song, serif));\n  font-size: var(--lwr-hfs-px, 20px);\n  line-height: var(--lwr-hlh-px, 24px);\n  font-weight: 600;\n  white-space: pre;\n  color: var(--fg);\n}\n.lwr-tb-foot {\n  position: absolute;\n  left: 0; right: 0;\n  bottom: var(--lwr-foot-bottom-px, 38px);\n  text-align: center;\n  font-family: var(--lwr-body-font, var(--font-song, serif));\n  font-size: var(--lwr-foot-px, 11px);\n  line-height: 1;\n  letter-spacing: .08em;\n  color: var(--fg-dim);\n}\n.lwr-tb-empty {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  height: 100%;\n  padding: 20px;\n  font-family: var(--font-song, serif);\n  font-size: 12px;\n  line-height: 1.9;\n  text-align: center;\n  color: var(--fg-faint);\n}\n.lwr-tb-dim {\n  margin: 2px 0 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.8;\n  letter-spacing: .02em;\n  color: color-mix(in srgb, var(--fg) 54%, transparent);\n  overflow-wrap: anywhere;\n}\n.lwr-tb-real {\n  margin-top: 22px;\n  padding-top: 16px;\n  border-top: 1px solid var(--line);\n}\n.lwr-pipe {\n  display: grid;\n  grid-template-columns: repeat(5, minmax(0, 1fr));\n  gap: 10px;\n  margin: 10px 0 0;\n  padding: 0;\n  list-style: none;\n  counter-reset: lwrpipe;\n}\n.lwr-pipe li {\n  min-width: 0;\n  padding: 10px 11px 9px;\n  border: 1px solid var(--line);\n  border-radius: 4px;\n  background: color-mix(in srgb, var(--fg) 2%, transparent);\n  font-family: var(--font-song, serif);\n  font-size: 11px;\n  line-height: 1.82;\n  color: var(--fg-dim);\n  overflow-wrap: anywhere;\n}\n.lwr-pipe li b {\n  display: block;\n  margin-bottom: 4px;\n  font-family: var(--font-mono, monospace);\n  font-weight: 500;\n  font-size: 8px;\n  line-height: 1.5;\n  letter-spacing: .08em;\n  color: var(--a1-t);\n}\n\n/* ============================================================\n   4 · ai-philosophy — 章节探索 / 概念卡\n   ============================================================ */\n.lwr-ai-head {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  align-items: flex-end;\n  gap: 12px 24px;\n}\n.lwr-ai-stats {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px 18px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .05em;\n  color: var(--fg-faint);\n  white-space: nowrap;\n}\n.lwr-ai-stats b {\n  margin-right: 4px;\n  font-family: var(--font-serif, serif);\n  font-style: italic;\n  font-weight: 400;\n  font-size: 24px;\n  line-height: 1;\n  letter-spacing: 0;\n  color: var(--a1-t);\n}\n.lwr-map {\n  margin-top: 16px;\n  padding: 13px 16px 12px;\n  border: 1px solid var(--line);\n  border-radius: var(--radius-sm, 10px);\n  background-color: color-mix(in srgb, var(--bg) 82%, var(--fg) 2%);\n}\n.lwr-map-row {\n  display: flex;\n  align-items: stretch;\n  gap: 5px;\n  overflow-x: auto;\n  padding: 8px 1px 6px;\n  scrollbar-width: thin;\n}\n.lwr-map-node {\n  flex: 1 0 112px;\n  min-width: 112px;\n  padding: 9px 10px 8px;\n  border: 1px solid var(--line-strong);\n  border-radius: 3px;\n  background: transparent;\n  color: var(--fg-dim);\n  font-family: var(--font-song, serif);\n  text-align: left;\n  cursor: pointer;\n  transition: border-color .25s, background-color .25s, color .25s;\n}\n.lwr-map-node:hover { border-color: var(--a1); color: var(--fg); }\n.lwr-map-node.is-on {\n  border-color: var(--a1);\n  color: var(--fg);\n  background: color-mix(in srgb, var(--a1) 9%, transparent);\n}\n.lwr-map-node .mn-k {\n  display: block;\n  margin-bottom: 3px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.5;\n  letter-spacing: .08em;\n  color: var(--a1-t);\n}\n.lwr-map-node .mn-t {\n  display: block;\n  font-size: 12.5px;\n  line-height: 1.42;\n  font-weight: 600;\n  color: var(--fg);\n}\n.lwr-map-node .mn-m {\n  display: block;\n  margin-top: 4px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.5;\n  letter-spacing: .01em;\n  color: var(--fg-faint);\n}\n.lwr-map-arrow {\n  flex: 0 0 auto;\n  align-self: center;\n  font-family: var(--font-serif, serif);\n  font-size: 16px;\n  color: var(--fg-faint);\n}\n.lwr-walls {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 8px;\n  margin-top: 8px;\n  padding-top: 9px;\n  border-top: 1px dashed var(--line);\n}\n.lwr-walls .lwr-mini-label { flex: 0 0 auto; }\n.lwr-wall {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  padding: 4px 7px;\n  border: 1px solid var(--line-strong);\n  border-radius: 2px;\n  background: transparent;\n  color: var(--fg-dim);\n  font-family: var(--font-song, serif);\n  font-size: 11px;\n  line-height: 1.45;\n  text-align: left;\n  cursor: pointer;\n  transition: border-color .2s, color .2s, background-color .2s;\n}\n.lwr-wall b {\n  font-family: var(--font-mono, monospace);\n  font-weight: 500;\n  font-size: 7.5px;\n  letter-spacing: .04em;\n  color: var(--a1-t);\n}\n.lwr-wall:hover { border-color: var(--a1); color: var(--fg); }\n.lwr-wall.is-on {\n  border-color: var(--a1);\n  color: var(--a1-t);\n  background: color-mix(in srgb, var(--a1) 8%, transparent);\n}\n.lwr-ai-grid {\n  display: grid;\n  grid-template-columns: minmax(190px, 224px) minmax(0, 1fr);\n  gap: clamp(18px, 2.4vw, 30px);\n  align-items: start;\n  margin-top: 18px;\n}\n.lwr-toc {\n  min-width: 0;\n  padding-right: 14px;\n  border-right: 1px solid var(--line);\n}\n.lwr-toc > .lwr-mini-label { margin-bottom: 4px; }\n.lwr-toc-group { margin-top: 11px; }\n.lwr-toc-gtitle {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 6px;\n  margin: 0 0 3px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.6;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n  color: var(--fg-faint);\n}\n.lwr-toc-gtitle b {\n  font-family: var(--font-song, serif);\n  font-size: 11px;\n  font-weight: 600;\n  letter-spacing: .02em;\n  color: var(--a1-t);\n  text-transform: none;\n}\n.lwr-toc-btn {\n  position: relative;\n  display: flex;\n  align-items: baseline;\n  gap: 7px;\n  width: 100%;\n  padding: 5px 5px 5px 8px;\n  border: 0;\n  border-left: 2px solid transparent;\n  border-radius: 0 3px 3px 0;\n  background: transparent;\n  color: var(--fg-dim);\n  font-family: var(--font-song, serif);\n  font-size: 12px;\n  line-height: 1.5;\n  text-align: left;\n  cursor: pointer;\n  transition: color .2s, background-color .2s, border-color .2s;\n}\n.lwr-toc-btn:hover { color: var(--fg); background: color-mix(in srgb, var(--fg) 4%, transparent); }\n.lwr-toc-btn[aria-current=\"true\"] {\n  color: var(--fg);\n  border-left-color: var(--a1);\n  background: color-mix(in srgb, var(--a1) 8%, transparent);\n}\n.lwr-toc-num {\n  flex: 0 0 auto;\n  width: 18px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.7;\n  letter-spacing: .02em;\n  color: var(--a1-t);\n}\n.lwr-toc-label { min-width: 0; overflow-wrap: anywhere; }\n.lwr-toc-dot {\n  display: inline-block;\n  width: 4px; height: 4px;\n  margin-left: 5px;\n  border-radius: 50%;\n  background: var(--a2);\n  vertical-align: 2px;\n}\n.lwr-ai-selectwrap { display: none; margin-bottom: 10px; }\n.lwr-ai-select {\n  width: 100%;\n  padding: 8px 10px;\n  border: 1px solid var(--line-strong);\n  border-radius: 4px;\n  background: color-mix(in srgb, var(--bg) 66%, var(--fg) 3%);\n  color: var(--fg);\n  font-family: var(--font-song, serif);\n  font-size: 12.5px;\n  line-height: 1.6;\n}\n.lwr-ai-select:focus { border-color: var(--a1); }\n.lwr-ai-select option { background: var(--bg); color: var(--fg); }\n.lwr-detail { min-width: 0; }\n.lwr-detail-card {\n  position: relative;\n  padding: clamp(17px, 2.2vw, 26px);\n  border: 1px solid var(--line);\n  border-radius: var(--radius-sm, 10px);\n  background-color: color-mix(in srgb, var(--bg) 85%, var(--fg) 3%);\n  background-image: radial-gradient(80% 50% at 100% 0%, color-mix(in srgb, var(--a1) 7%, transparent), transparent 70%);\n  overflow: hidden;\n}\n.lwr-d-top {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px 12px;\n}\n.lwr-d-kicker {\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .1em;\n  text-transform: uppercase;\n  color: var(--a1-t);\n}\n.lwr-d-budget {\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .03em;\n  color: var(--fg-faint);\n}\n.lwr-d-title {\n  margin: 7px 0 0;\n  font-family: var(--font-song, serif);\n  font-weight: 600;\n  font-size: clamp(22px, 2.5vw, 32px);\n  line-height: 1.4;\n  letter-spacing: .01em;\n  color: var(--fg);\n  text-wrap: balance;\n}\n.lwr-d-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }\n.lwr-core {\n  margin: 14px 0 16px;\n  padding: 12px 14px 12px 16px;\n  border-left: 2px solid var(--a1);\n  background: color-mix(in srgb, var(--a1) 5%, transparent);\n}\n.lwr-core-label {\n  display: block;\n  margin-bottom: 5px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.6;\n  letter-spacing: .1em;\n  text-transform: uppercase;\n  color: var(--a1-t);\n}\n.lwr-core p {\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-size: clamp(15px, 1.3vw, 17.5px);\n  line-height: 2.02;\n  letter-spacing: .01em;\n  color: var(--fg);\n}\n.lwr-tabs {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 3px;\n  margin: 0 0 12px;\n  border-bottom: 1px solid var(--line);\n}\n.lwr-tab {\n  position: relative;\n  margin-bottom: -1px;\n  padding: 7px 11px 8px;\n  border: 0;\n  border-bottom: 2px solid transparent;\n  background: transparent;\n  color: var(--fg-faint);\n  font-family: var(--font-song, serif);\n  font-size: 12.5px;\n  line-height: 1.5;\n  cursor: pointer;\n  transition: color .2s, border-color .2s;\n}\n.lwr-tab:hover { color: var(--fg); }\n.lwr-tab[aria-selected=\"true\"] { color: var(--fg); border-bottom-color: var(--a1); }\n.lwr-tab-n {\n  margin-left: 4px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  color: var(--a1-t);\n}\n.lwr-tabpanel { min-height: 160px; }\n.lwr-chain {\n  display: grid;\n  gap: 11px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n  counter-reset: lwrchain;\n}\n.lwr-chain > li {\n  position: relative;\n  padding-left: 30px;\n  font-family: var(--font-song, serif);\n  font-size: 12.8px;\n  line-height: 1.92;\n  color: var(--fg-dim);\n}\n.lwr-chain > li::before {\n  counter-increment: lwrchain;\n  content: counter(lwrchain, decimal-leading-zero);\n  position: absolute;\n  left: 0; top: 1px;\n  padding-bottom: 1px;\n  border-bottom: 1px solid var(--line-strong);\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .03em;\n  color: var(--a1-t);\n}\n.lwr-sub {\n  margin-top: 5px;\n  padding-left: 10px;\n  border-left: 1px solid var(--line);\n  font-size: 12px;\n  line-height: 1.88;\n  color: var(--fg-faint);\n}\n.lwr-sub + .lwr-sub { margin-top: 3px; }\n.lwr-counter-block { margin-bottom: 13px; }\n.lwr-counter-block:last-child { margin-bottom: 0; }\n.lwr-counter-label {\n  display: inline-block;\n  margin-bottom: 4px;\n  padding: 2px 6px;\n  border: 1px solid var(--line-strong);\n  border-radius: 2px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.6;\n  letter-spacing: .08em;\n  text-transform: uppercase;\n  color: var(--a1-t);\n}\n.lwr-counter p {\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-size: 12.8px;\n  line-height: 1.95;\n  color: var(--fg-dim);\n}\n.lwr-counter p + p { margin-top: 7px; }\n.lwr-empty-p {\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-size: 12.5px;\n  line-height: 1.95;\n  color: color-mix(in srgb, var(--fg) 58%, transparent);\n}\n.lwr-limits { display: grid; gap: 9px; margin: 0; padding: 0; list-style: none; }\n.lwr-limits li {\n  position: relative;\n  padding-left: 18px;\n  font-family: var(--font-song, serif);\n  font-size: 12.6px;\n  line-height: 1.95;\n  color: var(--fg-dim);\n}\n.lwr-limits li::before {\n  content: \"◇\";\n  position: absolute;\n  left: 0; top: 0;\n  font-size: 9px;\n  line-height: 2.7;\n  color: var(--a2);\n}\n.lwr-iface {\n  margin-top: 16px;\n  padding-top: 10px;\n  border-top: 1px dashed var(--line);\n}\n.lwr-iface-label {\n  display: block;\n  margin-bottom: 4px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.6;\n  letter-spacing: .1em;\n  text-transform: uppercase;\n  color: var(--fg-faint);\n}\n.lwr-iface-p {\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.95;\n  color: var(--fg-dim);\n}\n.lwr-reflink {\n  display: inline;\n  padding: 0 1px;\n  border: 0;\n  background: transparent;\n  color: var(--a1-t);\n  font-family: inherit;\n  font-size: inherit;\n  line-height: inherit;\n  text-decoration: underline;\n  text-decoration-color: color-mix(in srgb, var(--a1) 42%, transparent);\n  text-underline-offset: 3px;\n  cursor: pointer;\n}\n.lwr-reflink:hover { color: var(--fg); text-decoration-color: var(--a1); }\n.lwr-dnav {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-top: 12px;\n}\n.lwr-dnav-count {\n  font-family: var(--font-mono, monospace);\n  font-size: 8.5px;\n  line-height: 1.6;\n  letter-spacing: .1em;\n  color: var(--fg-faint);\n  white-space: nowrap;\n}\n.lwr-ai-more {\n  margin-top: 18px;\n  padding-top: 12px;\n  border-top: 1px solid var(--line);\n}\n.lwr-ai-more summary {\n  font-family: var(--font-song, serif);\n  font-size: 12.5px;\n  line-height: 1.8;\n  color: var(--fg-dim);\n  cursor: pointer;\n}\n.lwr-ai-more summary:hover { color: var(--a1-t); }\n.lwr-more-body { display: grid; gap: 14px; margin-top: 12px; }\n.lwr-more-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 18px; }\n.lwr-more-card {\n  padding: 12px 14px;\n  border: 1px solid var(--line);\n  border-radius: 4px;\n  background: color-mix(in srgb, var(--fg) 2%, transparent);\n}\n.lwr-more-card h5 {\n  margin: 0 0 5px;\n  font-family: var(--font-song, serif);\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 1.5;\n  color: var(--fg);\n}\n.lwr-more-card p {\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-size: 12px;\n  line-height: 1.92;\n  color: var(--fg-dim);\n}\n.lwr-lit-group { margin-top: 8px; }\n.lwr-lit-group .lwr-mini-label { margin-bottom: 4px; }\n.lwr-lit-list {\n  margin: 0;\n  padding: 0;\n  list-style: none;\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px 8px;\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.8;\n  color: var(--fg-dim);\n}\n.lwr-lit-list li {\n  padding: 1px 7px;\n  border: 1px solid var(--line);\n  border-radius: 2px;\n}\n\n/* ============================================================\n   5 · geoguess-handbook — 手册线索小测\n   ============================================================ */\n.lwr-geo-head {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  align-items: flex-end;\n  gap: 12px 24px;\n}\n.lwr-geo-scorebox { display: flex; flex-direction: column; align-items: flex-end; gap: 7px; }\n.lwr-progress { display: flex; align-items: center; gap: 5px; }\n.lwr-pdot {\n  width: 19px; height: 3px;\n  border-radius: 2px;\n  background: var(--line-strong);\n  transition: background-color .25s;\n}\n.lwr-pdot.is-cur { background: var(--a1); }\n.lwr-pdot.is-ok { background: var(--a2); }\n.lwr-pdot.is-no { background: var(--a3); }\n.lwr-geo-score {\n  margin: 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 9px;\n  line-height: 1.6;\n  letter-spacing: .04em;\n  color: var(--fg-dim);\n  white-space: nowrap;\n}\n.lwr-quiz-card {\n  position: relative;\n  margin-top: 16px;\n  padding: clamp(16px, 2.4vw, 28px);\n  border: 1px solid var(--line);\n  border-radius: var(--radius-sm, 10px);\n  background-color: color-mix(in srgb, var(--bg) 84%, var(--fg) 3%);\n  background-image: radial-gradient(80% 50% at 100% 0%, color-mix(in srgb, var(--a2) 9%, transparent), transparent 70%), repeating-linear-gradient(0deg, transparent 0 31px, color-mix(in srgb, var(--fg) 2.5%, transparent) 31px 32px);\n  overflow: hidden;\n}\n.lwr-q-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  gap: 12px;\n}\n.lwr-q-no {\n  margin: 0;\n  font-family: var(--font-serif, serif);\n  font-style: italic;\n  font-weight: 400;\n  font-size: clamp(30px, 3.4vw, 42px);\n  line-height: 1;\n  letter-spacing: -.02em;\n  color: var(--a1-t);\n}\n.lwr-q-kicker {\n  margin: 6px 0 0;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .1em;\n  text-transform: uppercase;\n  color: var(--fg-faint);\n}\n.lwr-q-ask {\n  margin: 14px 0 0;\n  font-family: var(--font-song, serif);\n  font-weight: 600;\n  font-size: clamp(17px, 1.6vw, 20px);\n  line-height: 1.6;\n  color: var(--fg);\n}\n.lwr-q-clues {\n  display: grid;\n  gap: 7px;\n  margin: 12px 0 0;\n  padding: 0;\n  list-style: none;\n}\n.lwr-clue {\n  display: flex;\n  gap: 10px;\n  align-items: flex-start;\n  padding: 8px 11px;\n  border: 1px solid var(--line);\n  border-left: 2px solid color-mix(in srgb, var(--a1) 60%, var(--line));\n  border-radius: 2px;\n  background: color-mix(in srgb, var(--bg) 62%, var(--fg) 3%);\n  font-family: var(--font-song, serif);\n  font-size: clamp(12.5px, 1.15vw, 14px);\n  line-height: 1.8;\n  color: var(--fg);\n}\n.lwr-clue-i {\n  flex: 0 0 auto;\n  padding-top: 2px;\n  font-family: var(--font-mono, monospace);\n  font-size: 7.5px;\n  line-height: 1.6;\n  letter-spacing: .04em;\n  color: var(--a1-t);\n}\n.lwr-options {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px;\n  margin-top: 14px;\n}\n.lwr-option {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  width: 100%;\n  padding: 9px 11px;\n  border: 1px solid var(--line-strong);\n  border-radius: 3px;\n  background: transparent;\n  color: var(--fg);\n  font-family: var(--font-song, serif);\n  font-size: clamp(12.5px, 1.15vw, 14px);\n  line-height: 1.5;\n  text-align: left;\n  cursor: pointer;\n  transition: border-color .2s, background-color .2s, color .2s, opacity .2s;\n}\n.lwr-option:hover:not(:disabled) {\n  border-color: var(--a1);\n  background: color-mix(in srgb, var(--a1) 6%, transparent);\n}\n.lwr-option:disabled { cursor: default; }\n.lwr-option .lwr-opt-k {\n  flex: 0 0 auto;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 19px; height: 19px;\n  border: 1px solid var(--line-strong);\n  border-radius: 50%;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1;\n  color: var(--fg-faint);\n}\n.lwr-option.is-correct {\n  border-color: var(--a2);\n  background: color-mix(in srgb, var(--a2) 11%, transparent);\n  color: var(--fg);\n}\n.lwr-option.is-correct .lwr-opt-k { border-color: var(--a2); color: var(--a2); }\n.lwr-option.is-wrong {\n  border-color: var(--a3);\n  background: color-mix(in srgb, var(--a3) 9%, transparent);\n}\n.lwr-option.is-wrong .lwr-opt-k { border-color: var(--a3); color: var(--a3); }\n.lwr-option.is-dim { opacity: .45; }\n.lwr-feedback {\n  margin-top: 14px;\n  padding-top: 12px;\n  border-top: 1px solid var(--line);\n  outline: none;\n}\n.lwr-verdict {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  margin: 0;\n  font-family: var(--font-song, serif);\n  font-weight: 600;\n  font-size: 14px;\n  line-height: 1.5;\n}\n.lwr-verdict::before {\n  content: \"\";\n  flex: 0 0 auto;\n  width: 6px; height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n}\n.lwr-verdict.is-ok { color: var(--a2); }\n.lwr-verdict.is-no { color: var(--a3); }\n.lwr-why {\n  margin: 6px 0 0;\n  font-family: var(--font-song, serif);\n  font-size: 12.5px;\n  line-height: 1.95;\n  color: var(--fg-dim);\n}\n.lwr-ref {\n  display: inline-block;\n  margin-top: 8px;\n  padding: 3px 7px;\n  border: 1px solid color-mix(in srgb, var(--a1) 40%, transparent);\n  border-radius: 2px;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  line-height: 1.6;\n  letter-spacing: .01em;\n  color: var(--a1-t);\n}\n.lwr-fb-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin-top: 12px;\n}\n.lwr-result { text-align: left; }\n.lwr-result-top {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  align-items: flex-end;\n  gap: 12px;\n}\n.lwr-result-score { display: flex; align-items: baseline; gap: 3px; }\n.lwr-result-big {\n  font-family: var(--font-serif, serif);\n  font-style: italic;\n  font-weight: 400;\n  font-size: clamp(58px, 8vw, 88px);\n  line-height: .9;\n  letter-spacing: -.02em;\n  color: var(--a1-t);\n}\n.lwr-result-of {\n  font-family: var(--font-mono, monospace);\n  font-size: 12px;\n  color: var(--fg-faint);\n}\n.lwr-result h4 {\n  margin: 12px 0 0;\n  font-family: var(--font-song, serif);\n  font-weight: 600;\n  font-size: clamp(20px, 2vw, 26px);\n  line-height: 1.45;\n  color: var(--fg);\n}\n.lwr-result-note {\n  margin: 6px 0 0;\n  font-family: var(--font-song, serif);\n  font-size: 12.5px;\n  line-height: 1.95;\n  color: var(--fg-dim);\n}\n.lwr-review {\n  display: grid;\n  gap: 0;\n  margin: 14px 0 0;\n  padding: 0;\n  list-style: none;\n  border-top: 1px solid var(--line);\n}\n.lwr-review li {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 9px;\n  align-items: baseline;\n  padding: 8px 0;\n  border-bottom: 1px dotted var(--line);\n  font-family: var(--font-song, serif);\n  font-size: 12px;\n  line-height: 1.75;\n  color: var(--fg-dim);\n}\n.lwr-review .rv-i {\n  flex: 0 0 auto;\n  font-family: var(--font-mono, monospace);\n  font-size: 8px;\n  color: var(--a1-t);\n}\n.lwr-review .rv-mark { flex: 0 0 auto; font-family: var(--font-mono, monospace); font-size: 10px; }\n.lwr-review .rv-mark.ok { color: var(--a2); }\n.lwr-review .rv-mark.no { color: var(--a3); }\n.lwr-review .rv-ans { color: var(--fg); }\n.lwr-geo-foot {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px 14px;\n  margin-top: 16px;\n}\n.lwr-geo-linkcard {\n  min-width: 0;\n  padding: 11px 13px;\n  border: 1px solid var(--line);\n  border-radius: 4px;\n  background: color-mix(in srgb, var(--fg) 2%, transparent);\n}\n.lwr-geo-linkcard p {\n  margin: 4px 0 0;\n  font-family: var(--font-song, serif);\n  font-size: 11.5px;\n  line-height: 1.85;\n  color: var(--fg-dim);\n}\n.lwr-geo-linkcard .lwr-link { margin-top: 6px; }\n\n/* ============================================================\n   responsive\n   ============================================================ */\n@media (max-width: 1080px) {\n  .lwr-tb-grid {\n    grid-template-columns: minmax(0, 1fr);\n    grid-template-areas: \"edit\" \"controls\" \"preview\";\n    grid-template-rows: auto auto auto;\n  }\n  .lwr-pipe { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n}\n@media (max-width: 900px) {\n  .lwr-nov-grid { grid-template-columns: minmax(0, 1fr); }\n  .lwr-vol-grid { grid-template-columns: minmax(0, 1fr); }\n  .lwr-pal-aside {\n    padding-top: 16px;\n    padding-left: 0;\n    border-top: 1px solid var(--line);\n    border-left: 0;\n  }\n  .lwr-ai-grid { grid-template-columns: minmax(0, 1fr); }\n  .lwr-toc { display: none; }\n  .lwr-ai-selectwrap { display: block; }\n}\n@media (max-width: 640px) {\n  .lwr-bookcard { padding: 13px 14px 12px; }\n  .lwr-novels .lwr-shelf { grid-template-columns: minmax(0, 1fr); }\n  .lwr-read-card { min-height: 280px; }\n  .lwr-read-text { min-height: 9.5em; }\n  .lwr-spine { width: 43px; height: 158px; }\n  .lwr-spine-title { max-height: 114px; font-size: 11.5px; }\n  .lwr-tb-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n  .lwr-stat span { white-space: normal; }\n  .lwr-pipe { grid-template-columns: minmax(0, 1fr); }\n  .lwr-more-grid { grid-template-columns: minmax(0, 1fr); }\n  .lwr-geo-foot { grid-template-columns: minmax(0, 1fr); }\n  .lwr-geo-scorebox { align-items: flex-start; }\n  .lwr-map { padding: 11px 12px 10px; }\n}\n@media (max-width: 420px) {\n  .lwr-fields { grid-template-columns: minmax(0, 1fr); }\n  .lwr-options { gap: 7px; }\n  .lwr-option { padding: 8px 9px; gap: 7px; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .lwr *,\n  .lwr *::before,\n  .lwr *::after {\n    animation-duration: .001ms !important;\n    animation-iteration-count: 1 !important;\n    scroll-behavior: auto !important;\n    transition-duration: .001ms !important;\n  }\n}\n";

  /* ---------- tiny DOM helpers ---------- */
  function E(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) {
        for (var j = 0; j < c.length; j++) add(parent, c[j]);
        continue;
      }
      parent.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return parent;
  }
  function B(cls, label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    if (cls) b.className = cls;
    if (label != null) b.textContent = label;
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function A(href, cls, label, external) {
    var a = document.createElement('a');
    a.className = cls || 'lwr-link';
    a.href = href;
    if (label != null) a.textContent = label;
    if (external) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    return a;
  }
  function clear(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
    return el;
  }
  /* safe inline formatter: **bold** + `code`; never treats input as raw HTML */
  function setRich(el, text) {
    clear(el);
    var segs = String(text == null ? '' : text).split('`');
    for (var si = 0; si < segs.length; si++) {
      if (si % 2 === 1) {
        if (segs[si]) el.appendChild(E('code', null, segs[si]));
        continue;
      }
      var parts = segs[si].split('**');
      for (var pi = 0; pi < parts.length; pi++) {
        if (!parts[pi]) continue;
        if (pi % 2 === 1) el.appendChild(E('strong', null, parts[pi]));
        else el.appendChild(document.createTextNode(parts[pi]));
      }
    }
    return el;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function reduceMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) { return false; }
  }
  function scrollIntoViewSoft(el, offset) {
    if (!el) return;
    var behavior = reduceMotion() ? 'auto' : 'smooth';
    var y = el.getBoundingClientRect().top + window.pageYOffset - (offset || 96);
    try { window.scrollTo({ top: Math.max(0, y), behavior: behavior }); }
    catch (_) { window.scrollTo(0, Math.max(0, y)); }
  }
  function lifecycle() {
    var stops = [];
    var timers = [];
    return {
      frame: function (fn) {
        var s = Lab.onFrame(fn);
        stops.push(s);
        return s;
      },
      timer: function (fn, ms) {
        var t = window.setTimeout(fn, ms);
        timers.push(t);
        return t;
      },
      stop: function () {
        for (var i = 0; i < stops.length; i++) {
          try { stops[i].stop(); } catch (_) {}
        }
        stops = [];
        for (var j = 0; j < timers.length; j++) window.clearTimeout(timers[j]);
        timers = [];
      }
    };
  }
  function ensureStyle() {
    if (document.getElementById('lwr-style')) return;
    var st = document.createElement('style');
    st.id = 'lwr-style';
    st.textContent = STYLE;
    document.head.appendChild(st);
  }
  ensureStyle();

  var SOURCES = {
    novels: 'https://github.com/lianjingfan4-cloud/writing-and-notes/tree/main/novels',
    palace: 'https://github.com/lianjingfan4-cloud/writing-and-notes/tree/main/palace-novel',
    tool: 'https://github.com/lianjingfan4-cloud/writing-and-notes/tree/main/novel-toolchain',
    ai: 'https://github.com/lianjingfan4-cloud/writing-and-notes/tree/main/ai-philosophy',
    geo: 'https://github.com/lianjingfan4-cloud/writing-and-notes/tree/main/geoguess-handbook'
  };

  /* ============================================================
     27 · 小说作品 — 小说试读台
     ============================================================ */
  Lab.register({
    id: 'novels',
    n: 27,
    name: '小说作品',
    repo: 'Writing & Notes',
    source: SOURCES.novels,
    sourceLabel: '看仓库 →',
    short: '两册书、一处灯塔：选书，点「翻一页」，换个光读。',
    lede: '仓库里躺着《梅利和小熊》原版和三十章续章。这里不搬全文，只搭一个试读台：挑一本，看它真正写到的笼子、雪原和灯塔，再翻三页原文。',
    hint: '先选一本，再选「灯下 / 窗边 / 深夜」，点「翻一页」看一段原文；每册有三小段可翻。最后去写作页找番茄书架。',
    mount: function (root, Lab) {
      ensureStyle();
      var life = lifecycle();
      var state = {
        work: 0,
        atmo: 'lamp',
        page: 0,
        typeOn: !reduceMotion(),
        reduce: reduceMotion(),
        typing: null
      };

      var ATMOS = [
        { key: 'lamp', label: '灯下', desc: '灯下：光聚在一角，纸面亮一点——适合读到一句就停一停。' },
        { key: 'window', label: '窗边', desc: '窗边：天光从侧边斜进来，纸色偏净——适合一口气读下去。' },
        { key: 'night', label: '深夜', desc: '深夜：周围都暗了，只留字在发亮——适合翻到哪页算哪页。' }
      ];

      root.innerHTML = [
        '<div class="lwr lwr-novels">',
          '<div class="lwr-head">',
            '<div>',
              '<p class="lwr-kicker">Reading desk · 试读台</p>',
              '<h3 class="lwr-h3">先挑一本，再翻一页</h3>',
            '</div>',
            '<p class="lwr-side-note">两册原文的短摘录 · 逐字照录 · 不改写</p>',
          '</div>',
          '<div class="lwr-shelf" id="lwr-nov-shelf" role="group" aria-label="选择小说"></div>',
          '<div class="lwr-nov-grid">',
            '<section class="lwr-nov-info" aria-label="书目信息">',
              '<p class="lwr-kicker" id="lwr-nov-edition"></p>',
              '<p class="lwr-nov-syn" id="lwr-nov-syn"></p>',
              '<div class="lwr-tagrow" id="lwr-nov-tags"></div>',
              '<dl class="lwr-kv" id="lwr-nov-kv"></dl>',
              '<p class="lwr-note" id="lwr-nov-note"></p>',
              '<p class="lwr-nov-links"><a class="lwr-link" href="writing.html#writing-projects">去写作页 · 番茄书架 →</a></p>',
            '</section>',
            '<section class="lwr-nov-read" aria-label="原文试读">',
              '<div class="lwr-atmo-row">',
                '<span class="lwr-mini-label">此刻的光</span>',
                '<div class="lwr-atmo-btns" id="lwr-nov-atmos" role="group" aria-label="阅读气氛"></div>',
              '</div>',
              '<p class="lwr-atmo-desc" id="lwr-nov-atmo-desc"></p>',
              '<div class="lwr-read-card is-lamp" id="lwr-nov-card">',
                '<div class="lwr-read-head"><span class="lwr-read-kicker">原文摘录</span><span id="lwr-nov-read-count"></span></div>',
                '<div class="lwr-read-text" aria-hidden="true"><span id="lwr-nov-text"></span><span class="lwr-caret" id="lwr-nov-caret"></span></div>',
                '<p class="lwr-sr" id="lwr-nov-sr-text"></p>',
                '<div class="lwr-read-foot">',
                  '<div class="lwr-dots" id="lwr-nov-dots" role="group" aria-label="试读页"></div>',
                  '<div class="lwr-read-actions">',
                    '<label class="lwr-check"><input type="checkbox" id="lwr-nov-type" /><span>逐字显影</span></label>',
                    '<button type="button" class="lab-btn primary small" id="lwr-nov-flip">翻一页 →</button>',
                  '</div>',
                '</div>',
                '<p class="lwr-read-src" id="lwr-nov-src"></p>',
              '</div>',
              '<p class="lwr-sr" id="lwr-nov-status" role="status" aria-live="polite"></p>',
            '</section>',
          '</div>',
          '<p class="lwr-footnote">关于原文：两册的摘录都取自仓库里的原版 DOCX 与续章 DOCX / TXT，逐字照录（保留原稿的半角逗号、引号与两册用字差异），每册只展示三小段，不是全文。去写作页可看番茄小说书架与两册说明。</p>',
        '</div>'
      ].join('\n');

      var shelfEl = root.querySelector('#lwr-nov-shelf');
      var atmoEl = root.querySelector('#lwr-nov-atmos');
      var atmoDescEl = root.querySelector('#lwr-nov-atmo-desc');
      var cardEl = root.querySelector('#lwr-nov-card');
      var editionEl = root.querySelector('#lwr-nov-edition');
      var synEl = root.querySelector('#lwr-nov-syn');
      var tagsEl = root.querySelector('#lwr-nov-tags');
      var kvEl = root.querySelector('#lwr-nov-kv');
      var noteEl = root.querySelector('#lwr-nov-note');
      var countEl = root.querySelector('#lwr-nov-read-count');
      var textEl = root.querySelector('#lwr-nov-text');
      var caretEl = root.querySelector('#lwr-nov-caret');
      var srTextEl = root.querySelector('#lwr-nov-sr-text');
      var dotsEl = root.querySelector('#lwr-nov-dots');
      var srcEl = root.querySelector('#lwr-nov-src');
      var statusEl = root.querySelector('#lwr-nov-status');
      var flipBtn = root.querySelector('#lwr-nov-flip');
      var typeEl = root.querySelector('#lwr-nov-type');

      var bookBtns = [];
      var bookStates = [];
      var atmoBtns = {};
      var dotBtns = [];

      function currentWork() { return DATA.novels[state.work]; }
      function currentPage() { return currentWork().pages[state.page]; }

      function renderShelf() {
        clear(shelfEl);
        bookBtns = [];
        bookStates = [];
        DATA.novels.forEach(function (w, idx) {
          var st = E('span', 'bc-state', '点开');
          var b = B('lwr-bookcard', null, function () {
            if (idx === state.work) return;
            selectWork(idx, false);
          });
          b.setAttribute('aria-pressed', idx === state.work ? 'true' : 'false');
          add(b,
            add(E('div', 'bc-top'), E('i', null, w.shelf), st),
            E('h4', null, w.title),
            E('p', 'bc-sub', w.sub),
            add(E('div', 'bc-tags'), w.tags.map(function (t) { return E('span', 'lwr-tag', t); })),
            E('p', 'bc-meta', idx === 0 ? 'DOCX · 约 9.16 万汉字' : 'DOCX + TXT · 30 章 · 约 1.72 万汉字')
          );
          bookBtns.push(b);
          bookStates.push(st);
          shelfEl.appendChild(b);
        });
      }

      function renderAtmo() {
        clear(atmoEl);
        atmoBtns = {};
        ATMOS.forEach(function (a) {
          var b = B('lwr-chip', a.label, function () { setAtmo(a.key); });
          b.setAttribute('aria-pressed', a.key === state.atmo ? 'true' : 'false');
          atmoBtns[a.key] = b;
          atmoEl.appendChild(b);
        });
      }

      function setAtmo(key) {
        state.atmo = key;
        var d = ATMOS.filter(function (x) { return x.key === key; })[0] || ATMOS[0];
        cardEl.className = 'lwr-read-card is-' + key;
        atmoDescEl.textContent = d.desc;
        Object.keys(atmoBtns).forEach(function (k) {
          atmoBtns[k].setAttribute('aria-pressed', k === key ? 'true' : 'false');
        });
      }

      function renderInfo() {
        var w = currentWork();
        editionEl.textContent = '这一册 · ' + w.edition;
        synEl.textContent = w.synopsis;
        clear(tagsEl);
        w.tags.forEach(function (t) { tagsEl.appendChild(E('span', 'lwr-tag', t)); });
        clear(kvEl);
        w.meta.forEach(function (row) {
          add(kvEl, E('dt', null, row[0]), E('dd', null, row[1]));
        });
        setRich(noteEl, w.note);
      }

      function renderDots() {
        clear(dotsEl);
        dotBtns = [];
        currentWork().pages.forEach(function (p, i) {
          var b = B('lwr-dot', null, function () {
            if (state.page === i) {
              if (state.typing) finishTyping();
              return;
            }
            state.page = i;
            paintPage(true);
          });
          b.setAttribute('aria-label', '第 ' + (i + 1) + ' 页：' + p.label);
          dotBtns.push(b);
          dotsEl.appendChild(b);
        });
      }

      function updateDots() {
        dotBtns.forEach(function (b, i) {
          b.className = 'lwr-dot' + (i === state.page ? ' on' : '');
          if (i === state.page) b.setAttribute('aria-current', 'true');
          else b.removeAttribute('aria-current');
        });
      }

      function stopTyping() {
        if (state.typing) {
          try { state.typing.stop(); } catch (_) {}
          state.typing = null;
        }
      }

      function updateFlip() {
        var w = currentWork();
        if (state.typing) flipBtn.textContent = '直接看完整页';
        else if (state.page < w.pages.length - 1) flipBtn.textContent = '翻一页 →';
        else flipBtn.textContent = '回到第一页 ↺';
      }

      function finishTyping() {
        var p = currentPage();
        stopTyping();
        textEl.textContent = p.text;
        caretEl.style.display = 'none';
        updateFlip();
      }

      function startTyping() {
        stopTyping();
        var p = currentPage();
        if (!state.typeOn || state.reduce) {
          textEl.textContent = p.text;
          caretEl.style.display = 'none';
          updateFlip();
          return;
        }
        var chars = Array.from(p.text);
        textEl.textContent = '';
        caretEl.style.display = 'inline-block';
        var started = 0;
        var lastN = -1;
        state.typing = life.frame(function (ts) {
          if (!started) started = ts;
          var n = Math.min(chars.length, Math.max(1, Math.floor((ts - started) / 20) + 1));
          if (n !== lastN) {
            lastN = n;
            textEl.textContent = chars.slice(0, n).join('');
            if (n >= chars.length) {
              caretEl.style.display = 'none';
              state.typing = null;
              updateFlip();
              return false;
            }
          }
          updateFlip();
          return true;
        });
        updateFlip();
      }

      function paintPage(announce, prefix) {
        var w = currentWork();
        var p = currentPage();
        countEl.textContent = '第 ' + (state.page + 1) + ' / ' + w.pages.length + ' 页';
        srcEl.textContent = w.pageSource + ' · ' + p.label;
        srTextEl.textContent = p.text;
        updateDots();
        if (announce) {
          statusEl.textContent = '';
          statusEl.textContent = (prefix || '') + '第 ' + (state.page + 1) + ' 页，共 ' + w.pages.length + ' 页：' + p.label;
        }
        startTyping();
      }

      function selectWork(idx, silent) {
        state.work = idx;
        state.page = 0;
        bookBtns.forEach(function (b, i) {
          b.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
          if (bookStates[i]) bookStates[i].textContent = i === idx ? '在读' : '点开';
        });
        renderInfo();
        renderDots();
        paintPage(!silent, silent ? '' : '已选《' + currentWork().title + '》' + currentWork().edition + '。');
      }

      flipBtn.addEventListener('click', function () {
        if (state.typing) { finishTyping(); return; }
        state.page = (state.page + 1) % currentWork().pages.length;
        paintPage(true);
      });
      typeEl.checked = state.typeOn;
      typeEl.addEventListener('change', function () {
        state.typeOn = typeEl.checked;
        if (!state.typeOn) finishTyping();
      });

      renderShelf();
      renderAtmo();
      setAtmo(state.atmo);
      selectWork(0, true);

      return {
        stop: function () {
          stopTyping();
          life.stop();
        }
      };
    }
  });


  /* ============================================================
     28 · 《潘宫的秘密》系列 — 册页时间轴 / 书脊
     ============================================================ */
  Lab.register({
    id: 'palace-novel',
    n: 28,
    name: '《潘宫的秘密》系列',
    repo: 'Writing & Notes',
    source: SOURCES.palace,
    sourceLabel: '看仓库 →',
    short: '二十四册书脊按原作、续写排开，点一册翻一张册页卡。',
    lede: '《潘宫的秘密》在仓库里留下了原作资料档、续写的插图目录和改写工程。这里把 24 册排成一条书脊：先选原作或续写，再点一册，翻看它的册名、主场景与仓库里能找到的线索。',
    hint: '切到「原作」或「续写」，点书脊；也可以用卡片下方的「上一册 / 下一册」。书脊获得焦点时，← → 键可以翻册。',
    mount: function (root, Lab) {
      ensureStyle();
      var state = {
        group: 'seq',
        selected: { orig: 1, seq: 13 }
      };
      var lists = { orig: DATA.palace.orig, seq: DATA.palace.seq };

      root.innerHTML = [
        '<div class="lwr lwr-palace">',
          '<div class="lwr-head">',
            '<div>',
              '<p class="lwr-kicker">Shelf &amp; spines · 册页时间轴</p>',
              '<h3 class="lwr-h3">二十四册，排成一条书脊</h3>',
            '</div>',
            '<div class="lwr-pal-tabs" role="group" aria-label="切换原作与续写">',
              '<button type="button" class="lwr-chip" id="lwr-pal-tab-orig" data-group="orig" aria-pressed="false">原作 <b>01–12</b></button>',
              '<button type="button" class="lwr-chip" id="lwr-pal-tab-seq" data-group="seq" aria-pressed="true">续写 <b>13–24</b></button>',
            '</div>',
          '</div>',
          '<div class="lwr-spines-scroll">',
            '<div class="lwr-spines is-seq" id="lwr-pal-spines" role="group" aria-label="册页书脊"></div>',
          '</div>',
          '<div class="lwr-vol-grid">',
            '<article class="lwr-vol-card is-seq" id="lwr-pal-card" aria-label="当前册页卡"></article>',
            '<aside class="lwr-pal-aside">',
              '<p class="lwr-kicker">About this shelf</p>',
              '<p class="lwr-side-copy">《潘宫的秘密》在这里按「原作 01–12」与「续写 13–24」排成书脊。点一册，翻出它的册页卡。</p>',
              '<dl class="lwr-kv">',
                '<dt>原作</dt><dd>01–12 册，司徒平安 著；仓库有逐册 MinerU 资料档，另存第 1、7、12 册原书参照稿。</dd>',
                '<dt>续写</dt><dd>13–24 册；仓库有 <code>_cq1324.txt</code> 插图提示词总表、<code>潘宫插图/</code> 目录与改写 / 排版工程。</dd>',
                '<dt>插图总表</dt><dd>' + DATA.palace.cqStats + '</dd>',
              '</dl>',
              '<p class="lwr-note">口径说明：仓库 README 只点名了第 13、14 册正文；<code>潘宫插图/</code> 插图目录与 <code>_cq1324.txt</code> 覆盖到第 24 册，站内写作页则提供 1–24 册 DOCX 下载。这里按「写作页册名 + 资料档文件名 + 插图目录」列出 24 册，不补写没有出处的情节。</p>',
              '<p class="lwr-note">第 1–12 册的「约 5.1 万字 / 11 章 / 10 题」是 MinerU 自动抽取字段，未人工核订；第 1 册原书参照稿扉页作《受诅咒的黑暗古宅》，此处从写作页作《被诅咒的黑暗古宅》。原作作者为司徒平安。</p>',
              '<div class="lwr-links">',
                '<a class="lwr-link" href="writing.html#writing-projects">去写作页下载 24 册 DOCX →</a>',
                '<a class="lwr-link" href="' + SOURCES.palace + '" target="_blank" rel="noopener noreferrer">看仓库目录（私有）→</a>',
              '</div>',
            '</aside>',
          '</div>',
          '<p class="lwr-sr" id="lwr-pal-status" role="status" aria-live="polite"></p>',
        '</div>'
      ].join('\n');

      var spinesEl = root.querySelector('#lwr-pal-spines');
      var cardEl = root.querySelector('#lwr-pal-card');
      var statusEl = root.querySelector('#lwr-pal-status');
      var tabOrig = root.querySelector('#lwr-pal-tab-orig');
      var tabSeq = root.querySelector('#lwr-pal-tab-seq');

      function currentList() { return lists[state.group]; }
      function currentVol() {
        var no = state.selected[state.group];
        var list = currentList();
        for (var i = 0; i < list.length; i++) if (list[i].no === no) return list[i];
        return list[0];
      }
      function groupLabel() { return state.group === 'orig' ? '原作' : '续写'; }

      function syncTabs() {
        tabOrig.setAttribute('aria-pressed', state.group === 'orig' ? 'true' : 'false');
        tabSeq.setAttribute('aria-pressed', state.group === 'seq' ? 'true' : 'false');
      }

      function syncSpines() {
        var no = state.selected[state.group];
        var btns = spinesEl.querySelectorAll('.lwr-spine');
        for (var i = 0; i < btns.length; i++) {
          btns[i].setAttribute('aria-pressed', Number(btns[i].getAttribute('data-no')) === no ? 'true' : 'false');
        }
      }

      function renderSpines() {
        spinesEl.className = 'lwr-spines is-' + state.group;
        clear(spinesEl);
        var list = currentList();
        list.forEach(function (v) {
          var b = B('lwr-spine', null, function () { selectSpine(v.no); });
          b.setAttribute('data-no', String(v.no));
          b.setAttribute('aria-pressed', v.no === state.selected[state.group] ? 'true' : 'false');
          b.setAttribute('aria-label', '第 ' + v.no + ' 册，' + v.title + '，' + groupLabel());
          b.title = '第 ' + v.no + ' 册《' + v.title + '》';
          add(b, E('span', 'lwr-spine-no', pad2(v.no)), E('span', 'lwr-spine-title', v.title));
          spinesEl.appendChild(b);
        });
      }

      function addKv(kv, key, value) {
        add(kv, E('dt', null, key));
        var dd = E('dd');
        setRich(dd, value);
        add(kv, dd);
      }

      function renderCard(animate, focusSel) {
        var v = currentVol();
        var list = currentList();
        var idx = 0;
        for (var i = 0; i < list.length; i++) if (list[i].no === v.no) idx = i;
        var isOrig = state.group === 'orig';

        cardEl.className = 'lwr-vol-card is-' + state.group;
        clear(cardEl);

        var top = E('div', 'lwr-vol-top');
        add(top, E('span', 'lwr-vol-no', '第 ' + v.no + ' 册'), E('span', 'lwr-stamp', groupLabel()));

        var title = E('h4', 'lwr-vol-title', '《' + v.title + '》');
        var sub = E('p', 'lwr-vol-sub', (isOrig ? '原作' : '续写') + ' · 第 ' + v.no + ' 册 / 共 24 册');

        var kv = E('dl', 'lwr-kv');
        var noteText;
        if (isOrig) {
          addKv(kv, '署名', '司徒平安');
          addKv(kv, '资料档', '约 ' + (v.words / 10000).toFixed(1) + ' 万字 · ' + v.chapters + ' 章' + (v.puzzles ? ' · ' + v.puzzles + ' 题' : ''));
          if (v.ref) addKv(kv, '参照稿', '`' + v.ref + '`');
          noteText = v.note + ' 资料档：`潘宫的秘密文字加图片版本/_qc/profile_MinerU_docx_*.json`。';
        } else {
          addKv(kv, '主场景', v.scene);
          addKv(kv, '插图提示词', v.prompts + ' 张（`_cq1324.txt`）');
          if (v.body) addKv(kv, '正文', '`' + v.body + '`');
          else addKv(kv, '改写工程', '`' + v.build + '/`');
          addKv(kv, '插图目录', '`潘宫插图/' + v.illustDir + '/`');
          noteText = v.note;
        }
        var note = E('p', 'lwr-vol-note');
        setRich(note, noteText);

        var prev = B('lab-btn small', '← 上一册', function () { step(-1); });
        prev.id = 'lwr-pal-prev';
        var next = B('lab-btn small', '下一册 →', function () { step(1); });
        next.id = 'lwr-pal-next';
        var foot = E('div', 'lwr-vol-foot');
        add(foot, prev, E('span', 'lwr-vol-count', pad2(v.no) + ' / 24'), next);

        add(cardEl, top, title, sub, kv, note, foot);

        if (animate && !reduceMotion()) {
          cardEl.classList.add('is-turn');
        }
        if (focusSel) {
          try {
            var f = root.querySelector(focusSel);
            if (f) f.focus({ preventScroll: true });
          } catch (_) {}
        }
      }

      function updateStatus() {
        var v = currentVol();
        statusEl.textContent = '';
        statusEl.textContent = '第 ' + v.no + ' 册《' + v.title + '》，' + groupLabel() + '，第 ' + v.no + ' / 24 册。';
      }

      function selectSpine(no) {
        if (no === state.selected[state.group]) return;
        state.selected[state.group] = no;
        syncSpines();
        renderCard(true, null);
        updateStatus();
      }

      function step(dir) {
        var list = currentList();
        var cur = currentVol();
        var idx = 0;
        for (var i = 0; i < list.length; i++) if (list[i].no === cur.no) idx = i;
        var ni = (idx + dir + list.length) % list.length;
        state.selected[state.group] = list[ni].no;
        syncSpines();
        renderCard(true, dir < 0 ? '#lwr-pal-prev' : '#lwr-pal-next');
        updateStatus();
      }

      function setGroup(g) {
        if (!lists[g] || g === state.group) return;
        state.group = g;
        syncTabs();
        renderSpines();
        renderCard(true, null);
        updateStatus();
      }

      tabOrig.addEventListener('click', function () { setGroup('orig'); });
      tabSeq.addEventListener('click', function () { setGroup('seq'); });

      spinesEl.addEventListener('keydown', function (e) {
        var key = e.key;
        if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return;
        var btns = Array.prototype.slice.call(spinesEl.querySelectorAll('.lwr-spine'));
        var idx = btns.indexOf(document.activeElement);
        if (idx < 0) return;
        e.preventDefault();
        var ni;
        if (key === 'Home') ni = 0;
        else if (key === 'End') ni = btns.length - 1;
        else ni = (idx + (key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length;
        var nb = btns[ni];
        try { nb.focus({ preventScroll: true }); } catch (_) { nb.focus(); }
        try { nb.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
        selectSpine(Number(nb.getAttribute('data-no')));
      });

      renderSpines();
      syncTabs();
      renderCard(false, null);
      updateStatus();

      return { stop: function () {} };
    }
  });


  /* ============================================================
     29 · 小说排版工具链 — 排版工作台
     ============================================================ */
  Lab.register({
    id: 'novel-toolchain',
    n: 29,
    name: '小说排版工具链',
    repo: 'Writing & Notes',
    source: SOURCES.tool,
    sourceLabel: '看仓库 →',
    short: '改字号、行距、页边距，看一页小说稿当场重新排版。',
    lede: '仓库里的 make_novel_pdf.py 用 fpdf 的 FPDF 把 TXT 分卷排成 A4 PDF：仿宋正文、黑体章题、固定页边距。这里不跑 Python，而是把同一套版式参数搬进浏览器：改正文、拖参数，右边立刻重排一页。',
    hint: '在左边改正文或拖参数，右边会按字符与行距估算分页并重排当前页；点「换个示例」可切到另外两部原稿节选，看它们各自对应的脚本与输出名。',
    mount: function (root, Lab) {
      ensureStyle();
      var life = lifecycle();

      var PAPERS = {
        A4: { w: 210, h: 297, name: 'A4' },
        B5: { w: 176, h: 250, name: 'B5' },
        A5: { w: 148, h: 210, name: 'A5' }
      };
      var FONTS = {
        fangsong: { css: '"FangSong", "STFangsong", "仿宋", var(--font-song, serif)' },
        songti: { css: '"SimSun", "Songti SC", var(--font-song, serif)' },
        heiti: { css: '"SimHei", "Microsoft YaHei", var(--font-sans, sans-serif)' },
        mono: { css: 'var(--font-mono, monospace)' }
      };
      var HEAD_FONT = '"SimHei", "Microsoft YaHei", "Heiti SC", var(--font-sans, sans-serif)';
      var ORDER = ['wutong', 'three', 'snow'];
      var DEFAULTS = { font: 'fangsong', fs: 11.5, lh: 7.2, mx: 25, my: 22, indent: 0, heading: 'center', paper: 'A4' };
      var state = {
        sample: 'wutong', text: '', font: 'fangsong', fs: 11.5, lh: 7.2,
        mx: 25, my: 22, indent: 0, heading: 'center', paper: 'A4', page: 0
      };

      root.innerHTML = [
        '<div class="lwr lwr-tool">',
          '<div class="lwr-tb-top">',
            '<div>',
              '<p class="lwr-kicker">Typesetting bench · 排版工作台</p>',
              '<h3 class="lwr-h3">改一个参数，看这一页重新落版</h3>',
            '</div>',
            '<div class="lwr-tb-actions">',
              '<button type="button" class="lab-btn small" id="lwr-tb-nextsample">换个示例 ↻</button>',
              '<button type="button" class="lab-btn small" id="lwr-tb-reset">重置参数</button>',
            '</div>',
          '</div>',
          '<p class="lwr-side-note" style="margin-top:10px;max-width:70ch">原脚本默认：A4 · 正文仿宋 11.5pt / 行高 7.2mm · 章题黑体 16pt 居中 · 页边距 25 / 22 / 25mm。下面是可拨的浏览器版。</p>',
          '<div class="lwr-tb-samples" id="lwr-tb-samples" role="group" aria-label="选择原稿示例"></div>',
          '<p class="lwr-tb-src" id="lwr-tb-src"></p>',
          '<div class="lwr-tb-grid">',
            '<section class="lwr-tb-edit" aria-label="正文输入">',
              '<label class="lwr-mini-label lwr-tb-label" for="lwr-tb-text">小说正文 · 一行一段，空行忽略（示例为原文节选，可直接改）</label>',
              '<textarea class="lwr-tb-text" id="lwr-tb-text" spellcheck="false"></textarea>',
              '<div class="lwr-tb-stats" id="lwr-tb-stats" aria-live="off"></div>',
            '</section>',
            '<section class="lwr-tb-controls" aria-label="版式参数">',
              '<p class="lwr-mini-label lwr-tb-controls-title">版式参数</p>',
              '<div class="lwr-fields" id="lwr-tb-fields"></div>',
            '</section>',
            '<section class="lwr-tb-preview" aria-label="版式预览">',
              '<div class="lwr-tb-prevhead">',
                '<div>',
                  '<p class="lwr-mini-label">版式预览</p>',
                  '<p class="lwr-tb-pagemeta" id="lwr-tb-pagemeta" aria-live="polite"></p>',
                '</div>',
                '<div class="lwr-tb-nav">',
                  '<button type="button" class="lab-btn small" id="lwr-tb-prev">← 上一页</button>',
                  '<button type="button" class="lab-btn small" id="lwr-tb-next">下一页 →</button>',
                '</div>',
              '</div>',
              '<div class="lwr-tb-scroll">',
                '<div class="lwr-tb-sheet" id="lwr-tb-sheet" aria-hidden="true">',
                  '<div class="lwr-tb-body" id="lwr-tb-body"></div>',
                  '<div class="lwr-tb-foot" id="lwr-tb-foot"></div>',
                '</div>',
              '</div>',
              '<p class="lwr-tb-dim" id="lwr-tb-dim"></p>',
            '</section>',
          '</div>',
          '<div class="lwr-tb-real">',
            '<p class="lwr-kicker">The real scripts · 仓库里的真脚本</p>',
            '<ol class="lwr-pipe">',
              '<li><b>01 · READ</b>读入三份分卷：<code>novel_part1–3.txt</code> 或 <code>novel2_part1–3.txt</code>。</li>',
              '<li><b>02 · PARSE</b>按行判断：<code>第…章</code>、<code>番外</code>、<code>尾声</code>、<code>题记</code> 记为章题；<code>make_novel2_pdf.py</code> 另认「特别篇」。其余非空行都是正文。</li>',
              '<li><b>03 · COUNT</b>统计并打印「总字符（不含空白）」与「纯汉字」——两个数字都把章题行算在内。</li>',
              '<li><b>04 · TYPESET</b>FPDF / A4：仿宋正文 11.5pt、行高 7.2mm；黑体章题 16pt 居中；页边距 25 / 22 / 25mm；页脚「— 页码 —」；封面单独一页。</li>',
              '<li><b>05 · WRITE</b>写出 <code>梧桐道的第十一章_言情小说.pdf</code> 或 <code>凌晨三点的常客_言情小说.pdf</code>。</li>',
            '</ol>',
            '<p class="lwr-note">脚本的章题规则只认这些开头：书名行与其余行都当正文——示例也照此处理（所以《梧桐道的第十一章》的书名行会原样落进正文第一行）。另册 <code>雪原里的五色眼/</code> 走另一条路：<code>build_book.py</code> / <code>rebuild.py</code> 合并成分卷 DOCX，<code>make_pdf.py</code> 再调 Word 转 PDF；这里给雪原示例套用同样的正文 / 标题规则。README 只承诺 PDF，仓库里没有 EPUB 导出。</p>',
            '<p class="lwr-note">这个页面是浏览器内模拟：分页按当前字号、行高与页边距估算，预览只画正文页、不含脚本的封面；不会生成或下载 PDF。原脚本把字体路径写死为 <code>C:/Windows/Fonts/simfang.ttf</code> 与 <code>simhei.ttf</code>。</p>',
          '</div>',
        '</div>'
      ].join('\n');

      var sampleBar = root.querySelector('#lwr-tb-samples');
      var srcEl = root.querySelector('#lwr-tb-src');
      var textarea = root.querySelector('#lwr-tb-text');
      var statsEl = root.querySelector('#lwr-tb-stats');
      var fieldsEl = root.querySelector('#lwr-tb-fields');
      var pageMetaEl = root.querySelector('#lwr-tb-pagemeta');
      var prevBtn = root.querySelector('#lwr-tb-prev');
      var nextBtn = root.querySelector('#lwr-tb-next');
      var sheetEl = root.querySelector('#lwr-tb-sheet');
      var bodyEl = root.querySelector('#lwr-tb-body');
      var footEl = root.querySelector('#lwr-tb-foot');
      var dimEl = root.querySelector('#lwr-tb-dim');
      var resetBtn = root.querySelector('#lwr-tb-reset');
      var nextSampleBtn = root.querySelector('#lwr-tb-nextsample');

      var sampleBtns = [];
      var fieldRefs = [];

      function sampleData() { return DATA.samples[state.sample]; }

      /* ---------- sample tabs ---------- */
      ORDER.forEach(function (k) {
        var s = DATA.samples[k];
        var b = B('lwr-chip', s.tab, function () {
          if (state.sample === k) return;
          loadSample(k);
        });
        b.setAttribute('aria-pressed', k === state.sample ? 'true' : 'false');
        b._key = k;
        sampleBtns.push(b);
        sampleBar.appendChild(b);
      });

      function updateSampleUI() {
        sampleBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b._key === state.sample ? 'true' : 'false');
        });
        var s = sampleData();
        setRich(srcEl, s.title + ' · ' + s.src + ' · 对应脚本 `' + s.script + '` → ' + s.out);
      }

      /* ---------- controls ---------- */
      var FIELDS = [
        { key: 'font', type: 'select', label: '字体（正文）', options: [['fangsong', '仿宋（脚本）'], ['songti', '宋体（试排）'], ['heiti', '黑体（试排）'], ['mono', '等宽（试排）']] },
        { key: 'paper', type: 'select', label: '纸张', options: [['A4', 'A4（脚本）'], ['B5', 'B5（试排）'], ['A5', 'A5（试排）']] },
        { key: 'fs', type: 'range', label: '字号', min: 9, max: 16, step: 0.5, fmt: function (v) { return v.toFixed(1) + ' pt'; } },
        { key: 'lh', type: 'range', label: '行距', min: 5, max: 11, step: 0.1, fmt: function (v) { return v.toFixed(1) + ' mm'; } },
        { key: 'mx', type: 'range', label: '左右页边距', min: 12, max: 40, step: 1, fmt: function (v) { return v.toFixed(0) + ' mm'; } },
        { key: 'my', type: 'range', label: '上下页边距', min: 12, max: 40, step: 1, fmt: function (v) { return v.toFixed(0) + ' mm'; } },
        { key: 'indent', type: 'select', label: '首行缩进', options: [['0', '0 字（脚本）'], ['1', '1 字'], ['2', '2 字（书页式）']] },
        { key: 'heading', type: 'select', label: '标题样式', options: [['center', '居中黑体（脚本）'], ['left', '居左黑体（试排）'], ['plain', '不区分标题（纯正文）']] }
      ];

      function buildFields() {
        clear(fieldsEl);
        fieldRefs = [];
        FIELDS.forEach(function (f) {
          var wrap = E('div', 'lwr-field');
          var head = E('div', 'lwr-field-head');
          var label = E('label', 'lwr-field-label', f.label);
          var val = E('span', 'lwr-field-val');
          var input;
          var fid = 'lwr-tb-f-' + f.key;
          label.htmlFor = fid;
          if (f.type === 'range') {
            val.textContent = f.fmt(state[f.key]);
            input = document.createElement('input');
            input.type = 'range';
            input.min = String(f.min);
            input.max = String(f.max);
            input.step = String(f.step);
            input.value = String(state[f.key]);
            input.addEventListener('input', function () {
              state[f.key] = Number(input.value);
              val.textContent = f.fmt(state[f.key]);
              render();
            });
          } else {
            val.style.display = 'none';
            input = document.createElement('select');
            f.options.forEach(function (o) {
              var op = E('option', null, o[1]);
              op.value = o[0];
              input.appendChild(op);
            });
            input.value = String(state[f.key]);
            input.addEventListener('change', function () {
              state[f.key] = f.key === 'indent' ? Number(input.value) : input.value;
              if (f.key === 'paper') state.page = 0;
              render();
            });
          }
          input.id = fid;
          add(head, label, val);
          add(wrap, head, input);
          fieldsEl.appendChild(wrap);
          fieldRefs.push({ key: f.key, type: f.type, input: input, val: val, fmt: f.fmt });
        });
      }

      function syncControls() {
        fieldRefs.forEach(function (r) {
          r.input.value = String(state[r.key]);
          if (r.type === 'range' && r.fmt) r.val.textContent = r.fmt(state[r.key]);
        });
      }

      /* ---------- parsing & pagination (models the Python script) ---------- */
      function parseDoc(text) {
        var raw = String(text || '').split(/\r?\n/);
        var blocks = [];
        var chars = 0;
        var hanzi = 0;
        var headings = 0;
        for (var i = 0; i < raw.length; i++) {
          var s = raw[i].trim();
          if (!s) continue;
          var t = s.replace(/\s/g, '');
          chars += t.length;
          var m = s.match(/[\u4e00-\u9fff]/g);
          if (m) hanzi += m.length;
          var isH = /^第[一二三四五六七八九十百零〇两0-9]+章/.test(s) || /^(番外|尾声|题记|特别篇)/.test(s);
          if (isH) headings++;
          blocks.push({ type: isH ? 'heading' : 'p', text: s });
        }
        return { blocks: blocks, chars: chars, hanzi: hanzi, headings: headings, paragraphs: blocks.length - headings };
      }

      var CLOSERS = '，。、；：？！）】》」』”’…—,.!?;:%)]}';

      function chWidthMm(ch, charMm) {
        if (ch === ' ') return charMm * 0.33;
        if (ch >= '!' && ch <= '~') {
          return /[A-Za-z0-9]/.test(ch) ? charMm * 0.56 : charMm * 0.44;
        }
        return charMm;
      }

      function wrapText(text, maxW, charMm, indentChars) {
        var avail = maxW - indentChars * charMm;
        var lines = [];
        var cur = '';
        var w = 0;
        var chars = Array.from(text);
        for (var i = 0; i < chars.length; i++) {
          var ch = chars[i];
          var cw = chWidthMm(ch, charMm);
          if (cur && w + cw > avail + 1e-6) {
            /* 避头点：行尾只宽出一个字以内时，允许标点悬在行末 */
            if (CLOSERS.indexOf(ch) >= 0 && w + cw <= avail + charMm * 1.01) {
              cur += ch;
              w += cw;
              continue;
            }
            lines.push(cur);
            cur = '';
            w = 0;
            avail = maxW;
          }
          cur += ch;
          w += cw;
        }
        if (cur) lines.push(cur);
        if (!lines.length) lines.push('');
        return lines;
      }

      function paginate(doc, st) {
        var p = PAPERS[st.paper];
        var contentW = p.w - 2 * st.mx;
        var contentH = p.h - st.my - (st.my + 2);
        var fsMm = st.fs * 0.352778;
        var lh = st.lh;
        var pages = [{ blocks: [], y: 0 }];
        var cur = pages[0];

        function newPage() {
          cur = { blocks: [], y: 0 };
          pages.push(cur);
        }
        function room(need) { return cur.y + need <= contentH + 0.001; }

        doc.blocks.forEach(function (b) {
          var isHead = b.type === 'heading' && st.heading !== 'plain';
          if (isHead) {
            var hlines = wrapText(b.text, contentW, 16 * 0.352778, 0);
            var need = 4 + 9 * hlines.length + 2;
            if (cur.blocks.length && !room(need)) newPage();
            cur.blocks.push({ type: 'heading', lines: hlines, align: st.heading === 'left' ? 'left' : 'center' });
            cur.y += need;
            return;
          }
          var useIndent = (st.heading === 'plain' || b.type === 'p') ? st.indent : 0;
          var lines = wrapText(b.text, contentW, fsMm, useIndent);
          for (var i = 0; i < lines.length; i++) {
            if (cur.blocks.length && !room(lh)) newPage();
            cur.blocks.push({ type: 'line', text: lines[i], indent: i === 0 ? useIndent : 0 });
            cur.y += lh;
          }
          var last = cur.blocks[cur.blocks.length - 1];
          if (last && last.type === 'line') last.parend = true;
          if (room(1.2)) cur.y += 1.2;
        });

        var out = pages.filter(function (pg) { return pg.blocks.length > 0; });
        if (!out.length) out = [{ blocks: [], y: 0 }];
        return out;
      }

      /* ---------- render ---------- */
      function renderStats(doc) {
        clear(statsEl);
        [
          ['总字符', '不含空白', doc.chars],
          ['纯汉字', 'CJK 区间', doc.hanzi],
          ['段落', '非空行 − 章题', doc.paragraphs],
          ['章题', '章节 / 题记 / 尾声', doc.headings]
        ].forEach(function (row) {
          var cell = E('div', 'lwr-stat');
          add(cell, E('b', null, String(row[2])), E('span', null, row[0] + ' · ' + row[1]));
          statsEl.appendChild(cell);
        });
        statsEl.title = '计数口径同脚本：所有非空行；总字符不含空白，纯汉字按文段全部字符计数，章题行也计入。';
      }

      function paintPage(doc, pages) {
        clear(bodyEl);
        if (!doc.blocks.length) {
          bodyEl.appendChild(E('div', 'lwr-tb-empty', '在左边写一点正文，再来看它怎么落在纸上。'));
          footEl.textContent = '';
          return;
        }
        var pg = pages[state.page];
        pg.blocks.forEach(function (b) {
          if (b.type === 'heading') {
            var g = E('div', 'lwr-tb-hgroup');
            g.style.textAlign = b.align;
            b.lines.forEach(function (line) {
              g.appendChild(E('div', 'lwr-tb-hline', line));
            });
            bodyEl.appendChild(g);
          } else {
            var d = E('div', 'lwr-tb-line' + (b.indent ? ' is-indent' : '') + (b.parend ? ' is-parend' : ''));
            d.textContent = b.text;
            bodyEl.appendChild(d);
          }
        });
        footEl.textContent = '— ' + (state.page + 1) + ' —';
      }

      function updatePager(doc, pages) {
        var total = doc.blocks.length ? pages.length : 0;
        if (!total) {
          pageMetaEl.textContent = '还没有正文';
          prevBtn.disabled = true;
          nextBtn.disabled = true;
        } else {
          pageMetaEl.textContent = '第 ' + (state.page + 1) + ' / ' + total + ' 页（估算）';
          prevBtn.disabled = state.page <= 0;
          nextBtn.disabled = state.page >= total - 1;
        }
      }

      function updateDim() {
        var p = PAPERS[state.paper];
        dimEl.textContent = p.name + ' ' + p.w + '×' + p.h + ' mm · 左右 ' + state.mx + ' mm · 上 ' + state.my + ' / 下 ' + (state.my + 2) + ' mm · 正文 ' + state.fs + ' pt / 行距 ' + state.lh + ' mm · 首行缩进 ' + state.indent + ' 字' + (state.heading === 'plain' ? ' · 不区分标题' : state.heading === 'left' ? ' · 标题居左' : ' · 标题居中');
      }

      function layoutScale() {
        var p = PAPERS[state.paper];
        var w = sheetEl.clientWidth || 540;
        var pxmm = w / p.w;
        function set(k, v) { sheetEl.style.setProperty(k, v); }
        set('--lwr-pxmm', String(pxmm));
        set('--lwr-fs-px', (state.fs * 0.352778 * pxmm).toFixed(2) + 'px');
        set('--lwr-lh-px', (state.lh * pxmm).toFixed(2) + 'px');
        set('--lwr-mx-px', (state.mx * pxmm).toFixed(2) + 'px');
        set('--lwr-top-px', (state.my * pxmm).toFixed(2) + 'px');
        set('--lwr-bottom-px', ((state.my + 2) * pxmm).toFixed(2) + 'px');
        set('--lwr-h-top-px', (4 * pxmm).toFixed(2) + 'px');
        set('--lwr-h-bottom-px', (2 * pxmm).toFixed(2) + 'px');
        set('--lwr-gap-px', (1.2 * pxmm).toFixed(2) + 'px');
        set('--lwr-hfs-px', (16 * 0.352778 * pxmm).toFixed(2) + 'px');
        set('--lwr-hlh-px', (9 * pxmm).toFixed(2) + 'px');
        set('--lwr-foot-px', (9 * 0.352778 * pxmm).toFixed(2) + 'px');
        var footMm = Math.max(6, Math.min(15, state.my - 5));
        set('--lwr-foot-bottom-px', (footMm * pxmm).toFixed(2) + 'px');
        set('--lwr-indent-px', (state.indent * state.fs * 0.352778 * pxmm).toFixed(2) + 'px');
        set('--lwr-body-font', FONTS[state.font].css);
        set('--lwr-head-font', HEAD_FONT);
        sheetEl.style.aspectRatio = p.w + ' / ' + p.h;
      }

      function render() {
        var doc = parseDoc(state.text);
        var pages = paginate(doc, state);
        if (state.page > pages.length - 1) state.page = pages.length - 1;
        if (state.page < 0) state.page = 0;
        renderStats(doc);
        updatePager(doc, pages);
        updateDim();
        paintPage(doc, pages);
        layoutScale();
      }

      function loadSample(key) {
        state.sample = key;
        state.text = DATA.samples[key].text;
        state.page = 0;
        textarea.value = state.text;
        updateSampleUI();
        render();
      }

      function resetAll() {
        Object.keys(DEFAULTS).forEach(function (k) { state[k] = DEFAULTS[k]; });
        state.sample = 'wutong';
        state.text = DATA.samples.wutong.text;
        state.page = 0;
        textarea.value = state.text;
        syncControls();
        updateSampleUI();
        render();
      }

      /* ---------- events ---------- */
      textarea.addEventListener('input', function () {
        state.text = textarea.value;
        render();
      });
      prevBtn.addEventListener('click', function () {
        if (state.page <= 0) return;
        state.page -= 1;
        render();
      });
      nextBtn.addEventListener('click', function () {
        state.page += 1;
        render();
      });
      resetBtn.addEventListener('click', function () { resetAll(); });
      nextSampleBtn.addEventListener('click', function () {
        var i = ORDER.indexOf(state.sample);
        loadSample(ORDER[(i + 1) % ORDER.length]);
      });

      var ro = null;
      function onWinResize() { layoutScale(); }
      if (window.ResizeObserver) {
        ro = new ResizeObserver(function () { layoutScale(); });
        ro.observe(sheetEl);
      } else {
        window.addEventListener('resize', onWinResize);
      }

      /* ---------- boot ---------- */
      buildFields();
      state.text = DATA.samples.wutong.text;
      textarea.value = state.text;
      updateSampleUI();
      render();

      return {
        stop: function () {
          life.stop();
          if (ro) { try { ro.disconnect(); } catch (_) {} ro = null; }
          else window.removeEventListener('resize', onWinResize);
        }
      };
    }
  });


  /* ============================================================
     30 · 《共生之后》书稿工程 — 章节探索 / 概念卡
     ============================================================ */
  Lab.register({
    id: 'ai-philosophy',
    n: 30,
    name: '《共生之后》书稿工程',
    repo: 'Writing & Notes',
    source: SOURCES.ai,
    sourceLabel: '看仓库 →',
    short: '十五个写作单元，点开看命题、反方与大纲自标的限度。',
    lede: '《共生之后》是一本还在写作工程里的书：两篇 Markdown 里放着项目圣经和阶段三的详细大纲。这里把 15 个写作单元拆成可点的章节卡——先看作者立论，再看最强反方，最后看大纲自己承认的留白。',
    hint: '从上方「论证脊线」挑一编，或从目录点一章；章节卡里切「论点 / 反方 / 限度」，底下的接口章节可以直接跳转。',
    mount: function (root, Lab) {
      ensureStyle();
      var UNITS = DATA.ai.units;
      var GROUPS = DATA.ai.groups;
      var state = { cur: 'intro', tab: 'claim' };

      root.innerHTML = [
        '<div class="lwr lwr-ai">',
          '<div class="lwr-ai-head">',
            '<div>',
              '<p class="lwr-kicker">Outline explorer · 章节探索</p>',
              '<h3 class="lwr-h3">一本还没写出来的书，先看它的骨架</h3>',
              '<p class="lwr-side-note" style="margin-top:8px;max-width:68ch">《共生之后：AI与人类未来的哲学》· 10–12 万字 · 导论 + 三编 13 章 + 结论；据《项目圣经》v1.1 与《阶段3 · 详细大纲》v1.0。</p>',
            '</div>',
            '<div class="lwr-ai-stats" id="lwr-ai-stats"></div>',
          '</div>',
          '<section class="lwr-map" aria-label="全书论证脊线与四面承重墙">',
            '<p class="lwr-mini-label">全书论证脊线 · 点一个节点跳进那一编</p>',
            '<div class="lwr-map-row" id="lwr-ai-map"></div>',
            '<div class="lwr-walls">',
              '<span class="lwr-mini-label">四面承重墙</span>',
              '<div id="lwr-ai-walls" style="display:flex;flex-wrap:wrap;gap:6px 8px"></div>',
            '</div>',
          '</section>',
          '<div class="lwr-ai-grid">',
            '<aside class="lwr-toc" aria-label="章节目录">',
              '<p class="lwr-mini-label">目录 · 15 个写作单元</p>',
              '<div id="lwr-ai-toc"></div>',
            '</aside>',
            '<section class="lwr-detail" aria-label="章节卡">',
              '<label class="lwr-ai-selectwrap" for="lwr-ai-select">',
                '<span class="lwr-mini-label">选择写作单元</span>',
                '<select id="lwr-ai-select" class="lwr-ai-select"></select>',
              '</label>',
              '<div class="lwr-detail-card" id="lwr-ai-card"></div>',
              '<div class="lwr-dnav">',
                '<button type="button" class="lab-btn small" id="lwr-ai-prev">← 上一单元</button>',
                '<span class="lwr-dnav-count" id="lwr-ai-count"></span>',
                '<button type="button" class="lab-btn small" id="lwr-ai-next">下一单元 →</button>',
              '</div>',
            '</section>',
          '</div>',
          '<details class="lwr-ai-more">',
            '<summary>附 · 两个原创思想实验</summary>',
            '<div class="lwr-more-body">',
              '<div class="lwr-more-grid">',
                '<article class="lwr-more-card">',
                  '<h5>《最后一面镜子》</h5>',
                  '<p>人类灭绝后，AI 系统仍运行，保存全部人类文本、艺术与对话记录，可生成任何风格的人类论述。问：此刻还有没有“承认”发生？若没有他者，AI 对自身的理解就是镜子照镜子——无限映照，但没有被看见。</p>',
                '</article>',
                '<article class="lwr-more-card">',
                  '<h5>《两个世界》</h5>',
                  '<p>甲世界：AI 普及，每日生成十亿件互不相同的作品与生活方式建议，表面多样性远超人类历史总和；但全部生成都出自同一个优化目标。乙世界：AI 未普及，八亿人在各自有限条件下创造，产出少，风格重复多。问：哪个世界更丰富？</p>',
                '</article>',
              '</div>',
              '<p class="lwr-note">两则均出自《项目圣经》第九节。《最后一面镜子》同时压测 C（镜像是否需要观者）与 E（新主体是否需要他者）；《两个世界》把丰富性从“输出的多样性”移到“生成来源的异质性”，也是全大纲自认最弱的一环（第 6 章）的入口。</p>',
            '</div>',
          '</details>',
          '<details class="lwr-ai-more">',
            '<summary>附 · 文献地图（10 人，两梯队）</summary>',
            '<div class="lwr-more-body">',
              '<div class="lwr-lit-group"><p class="lwr-mini-label">第一梯队 · 骨架级，建议读原著</p><ul class="lwr-lit-list" id="lwr-ai-lit1"></ul></div>',
              '<div class="lwr-lit-group"><p class="lwr-mini-label">第二梯队 · 局部必需，可优先读高质量二手</p><ul class="lwr-lit-list" id="lwr-ai-lit2"></ul></div>',
              '<p class="lwr-note">《项目圣经》原话：所有页码、版本、精确归属待核，出版前逐条核实。布鲁诺·拉图尔由盟友降级为第 8 章的批判对象；雷·库兹韦尔与德日进被排除。</p>',
            '</div>',
          '</details>',
          '<p class="lwr-sr" id="lwr-ai-status" role="status" aria-live="polite"></p>',
          '<p class="lwr-footnote">来源与边界：《项目圣经》v1.1、《阶段3 · 详细大纲》v1.0（2026-09-30）。《项目圣经》「已写章节 / 字数」记的是「0 章 / 0 字」——所以这里呈现的是章节骨架与论证地图，不是成稿；核心命题、论证链、最强反方与回应、接口均为大纲原文（只去掉 Markdown 星号），没有补写引文。<a class="lwr-link" href="writing.html#writing-projects">去写作页看这份工程 →</a></p>',
        '</div>'
      ].join('\n');

      var statsEl = root.querySelector('#lwr-ai-stats');
      var mapEl = root.querySelector('#lwr-ai-map');
      var wallsEl = root.querySelector('#lwr-ai-walls');
      var tocEl = root.querySelector('#lwr-ai-toc');
      var selectEl = root.querySelector('#lwr-ai-select');
      var cardEl = root.querySelector('#lwr-ai-card');
      var prevBtn = root.querySelector('#lwr-ai-prev');
      var nextBtn = root.querySelector('#lwr-ai-next');
      var countEl = root.querySelector('#lwr-ai-count');
      var statusEl = root.querySelector('#lwr-ai-status');
      var lit1 = root.querySelector('#lwr-ai-lit1');
      var lit2 = root.querySelector('#lwr-ai-lit2');

      var mapBtns = {};
      var tocBtns = {};
      var wallBtns = [];
      var activeTabBtns = {};
      var activePanel = null;

      function unitByKey(k) {
        for (var i = 0; i < UNITS.length; i++) if (UNITS[i].key === k) return UNITS[i];
        return UNITS[0];
      }
      function unitIndex(k) {
        for (var i = 0; i < UNITS.length; i++) if (UNITS[i].key === k) return i;
        return 0;
      }
      function groupByKey(k) {
        for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].key === k) return GROUPS[i];
        return GROUPS[0];
      }
      function unitLabel(u) {
        if (u.kind === 'chapter') return '第 ' + u.num + ' 章';
        return u.kind === 'intro' ? '导论' : '结论';
      }
      function fullUnitLabel(u) {
        if (u.kind === 'chapter') return '第 ' + u.num + ' 章 ' + u.title;
        return unitLabel(u) + ' · ' + u.title;
      }

      /* ---------- stats ---------- */
      clear(statsEl);
      [
        [String(UNITS.length), '写作单元'],
        ['13', '章 + 导论 + 结论'],
        ['4', '面承重墙']
      ].forEach(function (x) {
        add(statsEl, E('b', null, x[0]), document.createTextNode(x[1] + '\u2002'));
      });

      /* ---------- argument map ---------- */
      var groupFirst = {};
      UNITS.forEach(function (u, i) { if (!(u.group in groupFirst)) groupFirst[u.group] = i; });
      GROUPS.forEach(function (g, gi) {
        var target = UNITS[groupFirst[g.key]].key;
        var b = B('lwr-map-node', null, function () { selectUnit(target, { scroll: true }); });
        b.setAttribute('data-group', g.key);
        b.title = g.kicker + ' · ' + g.title + '（' + g.meta + '）';
        b.setAttribute('aria-label', b.title);
        add(b, E('span', 'mn-k', g.kicker), E('span', 'mn-t', g.title), E('span', 'mn-m', g.meta));
        mapBtns[g.key] = b;
        mapEl.appendChild(b);
        if (gi < GROUPS.length - 1) mapEl.appendChild(E('span', 'lwr-map-arrow', '→'));
      });

      var WALLS = [
        { n: '01', label: '不可退出性', where: '第 5 章', key: '5' },
        { n: '02', label: '恶 = 目的自身的缩减', where: '第 9 章', key: '9' },
        { n: '03', label: '可逆性原则', where: '第 9 章', key: '9' },
        { n: '04', label: '划界依能力而非血缘', where: '第 4 章 → 第 12 章', key: '4' }
      ];
      WALLS.forEach(function (w) {
        var b = B('lwr-wall', null, function () { selectUnit(w.key, { scroll: true }); });
        b.setAttribute('data-key', w.key);
        add(b, E('b', null, w.n), document.createTextNode(w.label), E('span', null, ' · ' + w.where));
        b.title = '承重墙 ' + w.n + '：' + w.label + '（' + w.where + '）';
        b.setAttribute('aria-label', b.title);
        wallBtns.push(b);
        wallsEl.appendChild(b);
      });

      /* ---------- TOC ---------- */
      GROUPS.forEach(function (g) {
        var block = E('div', 'lwr-toc-group');
        var head = E('p', 'lwr-toc-gtitle');
        add(head, E('b', null, g.kicker), E('span', null, g.meta));
        block.appendChild(head);
        UNITS.forEach(function (u) {
          if (u.group !== g.key) return;
          var b = B('lwr-toc-btn', null, function () { selectUnit(u.key, { scroll: false }); });
          var num = u.kind === 'intro' ? '导' : u.kind === 'conclusion' ? '结' : pad2(u.num);
          add(b, E('span', 'lwr-toc-num', num));
          var lab = E('span', 'lwr-toc-label', u.short);
          if (u.limits.length) lab.appendChild(E('span', 'lwr-toc-dot'));
          b.appendChild(lab);
          var text = fullUnitLabel(u) + (u.limits.length ? '（大纲自标限度）' : '');
          b.title = text;
          b.setAttribute('aria-label', text);
          tocBtns[u.key] = b;
          block.appendChild(b);
        });
        tocEl.appendChild(block);
      });

      /* ---------- mobile select ---------- */
      GROUPS.forEach(function (g) {
        var og = document.createElement('optgroup');
        og.label = g.kicker + ' · ' + g.title + '（' + g.meta + '）';
        UNITS.forEach(function (u) {
          if (u.group !== g.key) return;
          var op = E('option', null, fullUnitLabel(u));
          op.value = u.key;
          og.appendChild(op);
        });
        selectEl.appendChild(og);
      });

      /* ---------- literature lists ---------- */
      DATA.ai.lit.tier1.forEach(function (t) { lit1.appendChild(E('li', null, t)); });
      DATA.ai.lit.tier2.forEach(function (t) { lit2.appendChild(E('li', null, t)); });

      function setTab(k) {
        state.tab = k;
        Object.keys(activeTabBtns).forEach(function (x) {
          activeTabBtns[x].setAttribute('aria-selected', x === k ? 'true' : 'false');
          activeTabBtns[x].tabIndex = x === k ? 0 : -1;
        });
        paintPanel();
      }

      function appendIface(p, text) {
        var re = /第(\d+)(?:\s*[-–—~至]\s*(\d+))?章|导论|结论/g;
        var last = 0;
        var m;
        while ((m = re.exec(text))) {
          if (m.index > last) p.appendChild(document.createTextNode(text.slice(last, m.index)));
          var label = m[0];
          var target = label === '导论' ? 'intro' : label === '结论' ? 'end' : m[1];
          (function (t, lab) {
            var b = B('lwr-reflink', lab, function () { selectUnit(t, { scroll: false }); });
            b.title = '跳到 ' + lab;
            p.appendChild(b);
          })(target, label);
          last = re.lastIndex;
        }
        if (last < text.length) p.appendChild(document.createTextNode(text.slice(last)));
      }

      function paintPanel() {
        if (!activePanel) return;
        var u = unitByKey(state.cur);
        clear(activePanel);
        activePanel.setAttribute('aria-labelledby', 'lwr-ai-tab-' + state.tab);

        if (state.tab === 'claim') {
          var ol = E('ol', 'lwr-chain');
          u.chain.forEach(function (item) {
            var li = E('li');
            var lead = E('span');
            setRich(lead, item.lead);
            li.appendChild(lead);
            (item.subs || []).forEach(function (sub) {
              var s = sub.replace(/^-\s*/, '');
              var d = E('div', 'lwr-sub');
              setRich(d, s);
              li.appendChild(d);
            });
            ol.appendChild(li);
          });
          activePanel.appendChild(ol);
          return;
        }

        if (state.tab === 'counter') {
          if (u.against.length || u.reply.length) {
            if (u.against.length) {
              var ab = E('div', 'lwr-counter-block');
              ab.appendChild(E('span', 'lwr-counter-label', '最强反方'));
              u.against.forEach(function (t) {
                var p = E('p'); setRich(p, t); ab.appendChild(p);
              });
              activePanel.appendChild(ab);
            }
            if (u.reply.length) {
              var rb = E('div', 'lwr-counter-block');
              rb.appendChild(E('span', 'lwr-counter-label', '回应'));
              u.reply.forEach(function (t) {
                var p2 = E('p'); setRich(p2, t); rb.appendChild(p2);
              });
              activePanel.appendChild(rb);
            }
          } else {
            activePanel.appendChild(E('p', 'lwr-empty-p', '这一单元在《阶段3 · 详细大纲》里没有设「最强反方与回应」栏——结论章负责收束论证、交代限度。可以切到「限度」看它自己列出的三处缺口。'));
          }
          return;
        }

        if (u.limits.length) {
          if (u.kind === 'conclusion') {
            var tag = E('p', 'lwr-mini-label', '全书三处限度（结论章交代）');
            tag.style.marginBottom = '8px';
            activePanel.appendChild(tag);
          }
          var ul = E('ul', 'lwr-limits');
          u.limits.forEach(function (t) {
            var li2 = E('li'); setRich(li2, t); ul.appendChild(li2);
          });
          activePanel.appendChild(ul);
        } else {
          activePanel.appendChild(E('p', 'lwr-empty-p', '这一单元的大纲没有单列「限度」；它自己标注的风险写在「反方」与下方的「接口」里。'));
        }
      }

      function renderDetail() {
        var u = unitByKey(state.cur);
        var g = groupByKey(u.group);
        clear(cardEl);

        var top = E('div', 'lwr-d-top');
        var kicker = u.kind === 'chapter' ? g.kicker + ' · 第 ' + u.num + ' 章'
          : u.kind === 'intro' ? '导论 · 入口' : '结论 · 收束';
        add(top, E('span', 'lwr-d-kicker', kicker), E('span', 'lwr-d-budget', u.budget));
        cardEl.appendChild(top);

        cardEl.appendChild(E('h4', 'lwr-d-title', u.title));

        if (u.tag || u.limits.length) {
          var tr = E('div', 'lwr-d-tags');
          if (u.tag) tr.appendChild(E('span', 'lwr-tag', u.tag));
          if (u.limits.length) tr.appendChild(E('span', 'lwr-tag', '大纲自标限度 ' + u.limits.length));
          cardEl.appendChild(tr);
        }

        var core = E('div', 'lwr-core');
        core.appendChild(E('span', 'lwr-core-label', '核心命题 · 大纲原文'));
        var cp = E('p');
        setRich(cp, u.core);
        core.appendChild(cp);
        cardEl.appendChild(core);

        var tabs = E('div', 'lwr-tabs');
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', '章节视角');
        activeTabBtns = {};
        var defs = [
          { k: 'claim', label: '论点' },
          { k: 'counter', label: '反方' },
          { k: 'limit', label: '限度', n: u.limits.length }
        ];
        defs.forEach(function (d) {
          var b = B('lwr-tab', null, function () { setTab(d.k); });
          b.setAttribute('role', 'tab');
          b.id = 'lwr-ai-tab-' + d.k;
          b.setAttribute('aria-controls', 'lwr-ai-panel');
          b.setAttribute('data-tab', d.k);
          b.setAttribute('aria-selected', d.k === state.tab ? 'true' : 'false');
          b.tabIndex = d.k === state.tab ? 0 : -1;
          b.appendChild(document.createTextNode(d.label));
          if (d.n != null) b.appendChild(E('span', 'lwr-tab-n', String(d.n)));
          activeTabBtns[d.k] = b;
          tabs.appendChild(b);
        });
        tabs.addEventListener('keydown', function (e) {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
          var keys = ['claim', 'counter', 'limit'];
          var i = keys.indexOf(state.tab);
          if (i < 0) i = 0;
          if (e.key === 'ArrowLeft') i = (i + keys.length - 1) % keys.length;
          else if (e.key === 'ArrowRight') i = (i + 1) % keys.length;
          else if (e.key === 'Home') i = 0;
          else i = keys.length - 1;
          e.preventDefault();
          setTab(keys[i]);
          if (activeTabBtns[keys[i]]) activeTabBtns[keys[i]].focus();
        });
        cardEl.appendChild(tabs);

        activePanel = E('div', 'lwr-tabpanel');
        activePanel.id = 'lwr-ai-panel';
        activePanel.setAttribute('role', 'tabpanel');
        activePanel.setAttribute('aria-labelledby', 'lwr-ai-tab-' + state.tab);
        cardEl.appendChild(activePanel);
        paintPanel();

        var iface = E('div', 'lwr-iface');
        iface.appendChild(E('span', 'lwr-iface-label', '接口 · 咬合'));
        if (u.iface) {
          var ip = E('p', 'lwr-iface-p');
          appendIface(ip, u.iface);
          iface.appendChild(ip);
        } else {
          iface.appendChild(E('p', 'lwr-empty-p', '《阶段3 · 详细大纲》没有为这一单元单列接口。'));
        }
        cardEl.appendChild(iface);
      }

      function syncChrome() {
        var u = unitByKey(state.cur);
        Object.keys(tocBtns).forEach(function (k) {
          if (k === state.cur) tocBtns[k].setAttribute('aria-current', 'true');
          else tocBtns[k].removeAttribute('aria-current');
        });
        Object.keys(mapBtns).forEach(function (g) {
          var on = g === u.group;
          mapBtns[g].classList.toggle('is-on', on);
          if (on) mapBtns[g].setAttribute('aria-current', 'true');
          else mapBtns[g].removeAttribute('aria-current');
        });
        wallBtns.forEach(function (b) {
          var on = b.getAttribute('data-key') === state.cur;
          b.classList.toggle('is-on', on);
          if (on) b.setAttribute('aria-current', 'true');
          else b.removeAttribute('aria-current');
        });
        selectEl.value = state.cur;
        var idx = unitIndex(state.cur);
        prevBtn.disabled = idx <= 0;
        nextBtn.disabled = idx >= UNITS.length - 1;
        countEl.textContent = pad2(idx + 1) + ' / ' + pad2(UNITS.length);
      }

      function updateNav() {
        var idx = unitIndex(state.cur);
        prevBtn.disabled = idx <= 0;
        nextBtn.disabled = idx >= UNITS.length - 1;
        countEl.textContent = pad2(idx + 1) + ' / ' + pad2(UNITS.length);
      }

      function selectUnit(key, opts) {
        opts = opts || {};
        var u = unitByKey(key);
        if (!u) return;
        if (state.cur !== u.key) state.tab = 'claim';
        state.cur = u.key;
        syncChrome();
        updateNav();
        renderDetail();
        statusEl.textContent = '';
        statusEl.textContent = '第 ' + (unitIndex(u.key) + 1) + ' / ' + UNITS.length + ' 个单元：' + fullUnitLabel(u) + '。';
        if (opts.scroll) {
          try {
            if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) {
              scrollIntoViewSoft(root.querySelector('.lwr-detail'), 100);
            }
          } catch (_) {}
        }
      }

      prevBtn.addEventListener('click', function () {
        var i = unitIndex(state.cur);
        if (i > 0) selectUnit(UNITS[i - 1].key, { scroll: false });
      });
      nextBtn.addEventListener('click', function () {
        var i = unitIndex(state.cur);
        if (i < UNITS.length - 1) selectUnit(UNITS[i + 1].key, { scroll: false });
      });
      selectEl.addEventListener('change', function () {
        selectUnit(selectEl.value, { scroll: true });
      });

      selectUnit('intro', { scroll: false });

      return { stop: function () {} };
    }
  });


  /* ============================================================
     31 · GeoGuessr 全球辨识手册 — 手册线索小测
     ============================================================ */
  Lab.register({
    id: 'geoguess-handbook',
    n: 31,
    name: 'GeoGuessr 全球辨识手册',
    repo: 'Writing & Notes',
    source: SOURCES.geo,
    sourceLabel: '看仓库 →',
    short: '五道手册线索题：靠左靠右、路牌与车牌，猜猜是哪儿。',
    lede: '《GeoGuessr 全球辨识手册》按大洲总结了「快速判断」与各国特征。这里把它压成五道文字线索题：没有街景截图，只有手册里写下的路、牌、车与地貌——看你能不能一步步把国家缩小。',
    hint: '每题四条线索、四个选项；点选即判，答对答错都有依据；五题做完看分数与逐题回顾，可以再测一次。',
    mount: function (root, Lab) {
      ensureStyle();
      var QS = DATA.geo;
      var state = { i: 0, picks: [], answered: false, done: false };

      root.innerHTML = [
        '<div class="lwr lwr-geo">',
          '<div class="lwr-geo-head">',
            '<div>',
              '<p class="lwr-kicker">Field notes quiz · 手册线索小测</p>',
              '<h3 class="lwr-h3">没有街景，只有手册里的线索</h3>',
              '<p class="lwr-side-note" style="margin-top:8px;max-width:68ch">五道题，各 4 条文字线索；点选即判。答案全部能在手册的「快速判断」与「特色」条目里找到依据。不是 Street View 截图，也不是实时地图。</p>',
            '</div>',
            '<div class="lwr-geo-scorebox">',
              '<div class="lwr-progress" id="lwr-geo-dots" aria-hidden="true"></div>',
              '<p class="lwr-geo-score" id="lwr-geo-score" aria-live="polite">第 1 / 5 题 · 答对 0</p>',
            '</div>',
          '</div>',
          '<div class="lwr-quiz-card" id="lwr-geo-quiz" tabindex="-1"></div>',
          '<p class="lwr-sr" id="lwr-geo-status" role="status" aria-live="polite"></p>',
          '<div class="lwr-geo-foot">',
            '<div class="lwr-geo-linkcard">',
              '<p class="lwr-mini-label">继续玩 · 照片版</p>',
              '<a class="lwr-link" href="guess.html">去图寻（城市照片游戏）→</a>',
              '<p>图寻用站内自有照片库（<code>js/geo-bank.js</code>），和这本手册的示例图不是同一套素材。</p>',
            '</div>',
            '<div class="lwr-geo-linkcard">',
              '<p class="lwr-mini-label">读原稿</p>',
              '<a class="lwr-link" href="' + SOURCES.geo + '" target="_blank" rel="noopener noreferrer">GeoGuessr 全球辨识手册 · GitHub →</a>',
              '<p>仓库目前私有，需有权限的 GitHub 账号；README 与 8 个 DOCX 分册在根目录。</p>',
            '</div>',
          '</div>',
          '<p class="lwr-footnote">线索全部取自或改写自手册各册的「快速判断」与「特色」条目；手册的示例图来自互联网检索、仅供对照辨认，本页不使用图片，也不把它们说成实景截图。五题覆盖亚洲、欧洲、北美洲、南美洲、非洲；大洋洲与更多国家线索在手册第 6 册及其余分册里。</p>',
        '</div>'
      ].join('\n');

      var quizEl = root.querySelector('#lwr-geo-quiz');
      var dotsEl = root.querySelector('#lwr-geo-dots');
      var scoreEl = root.querySelector('#lwr-geo-score');
      var statusEl = root.querySelector('#lwr-geo-status');

      function correctCount() {
        var n = 0;
        for (var i = 0; i < QS.length; i++) {
          if (state.picks[i] != null && state.picks[i] === QS[i].answer) n++;
        }
        return n;
      }
      function doneCount() {
        var n = 0;
        for (var i = 0; i < QS.length; i++) if (state.picks[i] != null) n++;
        return n;
      }

      function updateHeader() {
        clear(dotsEl);
        QS.forEach(function (q, i) {
          var d = E('span', 'lwr-pdot');
          if (!state.done && i === state.i) d.classList.add('is-cur');
          if (state.picks[i] != null) d.classList.add(state.picks[i] === q.answer ? 'is-ok' : 'is-no');
          dotsEl.appendChild(d);
        });
        var shown = state.done ? QS.length : state.i + 1;
        scoreEl.textContent = '第 ' + shown + ' / ' + QS.length + ' 题 · 答对 ' + correctCount();
        scoreEl.setAttribute('aria-label', '第 ' + shown + ' 题，共 ' + QS.length + ' 题，已答对 ' + correctCount() + ' 题');
      }

      function renderQ(focusFirst) {
        var q = QS[state.i];
        state.answered = state.picks[state.i] != null;
        clear(quizEl);
        quizEl.removeAttribute('aria-label');

        var head = E('div', 'lwr-q-head');
        var left = E('div');
        add(left,
          E('p', 'lwr-q-no', pad2(state.i + 1)),
          E('p', 'lwr-q-kicker', 'QUESTION ' + pad2(state.i + 1) + ' / ' + pad2(QS.length) + ' · 手册线索')
        );
        add(head, left, E('span', 'lwr-stamp lwr-q-stamp', '线索题'));
        quizEl.appendChild(head);

        quizEl.appendChild(E('h4', 'lwr-q-ask', q.ask));

        var ol = E('ol', 'lwr-q-clues');
        ol.setAttribute('aria-label', '线索');
        q.clues.forEach(function (c, ci) {
          var li = E('li', 'lwr-clue');
          add(li, E('span', 'lwr-clue-i', pad2(ci + 1)), E('span', null, c));
          ol.appendChild(li);
        });
        quizEl.appendChild(ol);

        var opts = E('div', 'lwr-options');
        opts.setAttribute('role', 'group');
        opts.setAttribute('aria-label', '选项');
        q.options.forEach(function (o, oi) {
          var b = B('lwr-option', null, function () { answer(oi); });
          b.setAttribute('data-i', String(oi));
          b.setAttribute('aria-label', String.fromCharCode(65 + oi) + ' · ' + o);
          add(b, E('span', 'lwr-opt-k', String.fromCharCode(65 + oi)), E('span', null, o));
          opts.appendChild(b);
        });
        quizEl.appendChild(opts);
        updateHeader();

        if (focusFirst) {
          scrollIntoViewSoft(quizEl, 100);
          try {
            var f = quizEl.querySelector('.lwr-option');
            if (f) f.focus({ preventScroll: true });
          } catch (_) {}
        }
      }

      function answer(pick) {
        if (state.answered || state.done) return;
        var q = QS[state.i];
        state.picks[state.i] = pick;
        state.answered = true;
        var ok = pick === q.answer;

        var btns = quizEl.querySelectorAll('.lwr-option');
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          var bi = Number(b.getAttribute('data-i'));
          b.disabled = true;
          if (bi === q.answer) b.classList.add('is-correct');
          else if (bi === pick) b.classList.add('is-wrong');
          else b.classList.add('is-dim');
        }

        var fb = E('div', 'lwr-feedback');
        fb.id = 'lwr-geo-fb';
        fb.tabIndex = -1;
        fb.setAttribute('aria-live', 'polite');
        add(fb, E('p', 'lwr-verdict ' + (ok ? 'is-ok' : 'is-no'), ok ? '答对了 · ' + q.options[q.answer] : '差一点 · 正确答案是 ' + q.options[q.answer]));
        add(fb, E('p', 'lwr-why', q.why));
        var ref = E('span', 'lwr-ref', '手册对照：' + q.ref);
        ref.title = q.refKey;
        fb.appendChild(ref);

        var actions = E('div', 'lwr-fb-actions');
        var nb = B('lab-btn primary small', state.i < QS.length - 1 ? '下一题 →' : '看结果 →', function () { next(); });
        nb.id = 'lwr-geo-next';
        actions.appendChild(nb);
        fb.appendChild(actions);
        quizEl.appendChild(fb);

        updateHeader();
        statusEl.textContent = '';
        try { nb.focus({ preventScroll: true }); } catch (_) {}
        try { fb.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); } catch (_) {}
      }

      function metaFor(score) {
        if (score === 5) {
          return ['五题全中，手册没白读。', '靠左靠右、标线、路牌、车牌、地貌——五条「快速判断」你都接上了。想玩照片版，图寻在下面。'];
        }
        if (score === 4) {
          return ['只差一条线索。', '四道题都读对了信号；错的那道，回到手册的「特色」条目对一对，就能补上。'];
        }
        if (score === 3) {
          return ['大洲和阵营已经有数。', '三题答对，说明你会先分左右、再看标线；剩下两题多半输在把相似国家放在一起比。'];
        }
        if (score === 2) {
          return ['还在地图前热身。', '先记第 0 册的信号顺序：行驶方向 → 标线 → 标志牌 → 植被……再回来。'];
        }
        return ['先回第 0 册把信号顺序过一遍。', '五道题的完整依据都在各册「快速判断」里；点开错题回顾，对着手册再走一遍。'];
      }

      function renderResult() {
        state.done = true;
        state.answered = false;
        var good = correctCount();
        var m = metaFor(good);
        clear(quizEl);

        var wrap = E('div', 'lwr-result');
        var top = E('div', 'lwr-result-top');
        var left = E('div');
        add(left,
          E('p', 'lwr-mini-label', 'QUIZ COMPLETE · 五题做完'),
          E('h4', null, m[0]),
          E('p', 'lwr-result-note', m[1])
        );
        var scoreBox = E('div', 'lwr-result-score');
        add(scoreBox, E('span', 'lwr-result-big', String(good)), E('span', 'lwr-result-of', '/ 5'));
        add(top, left, scoreBox);
        wrap.appendChild(top);

        var list = E('ul', 'lwr-review');
        list.setAttribute('aria-label', '逐题回顾');
        QS.forEach(function (q, i) {
          var pick = state.picks[i];
          var ok = pick === q.answer;
          var li = E('li');
          add(li,
            E('span', 'rv-i', 'Q' + (i + 1)),
            E('span', 'rv-mark ' + (ok ? 'ok' : 'no'), ok ? '✓' : '✗'),
            E('span', 'rv-ans', ok ? ('答对 · ' + q.options[q.answer]) : ('答错 · 你选「' + (q.options[pick] == null ? '—' : q.options[pick]) + '」，应为「' + q.options[q.answer] + '」'))
          );
          list.appendChild(li);
        });
        wrap.appendChild(list);

        var actions = E('div', 'lwr-fb-actions');
        var again = B('lab-btn primary small', '再测一次 ↺', function () { restart(); });
        again.id = 'lwr-geo-again';
        actions.appendChild(again);
        actions.appendChild(A('guess.html', 'lwr-link', '去图寻玩照片版 →'));
        wrap.appendChild(actions);
        quizEl.appendChild(wrap);

        updateHeader();
        statusEl.textContent = '';
        statusEl.textContent = '五题做完，答对 ' + good + ' 题。' + m[0];
        scrollIntoViewSoft(quizEl, 100);
        try {
          quizEl.setAttribute('aria-label', '测验结果：答对 ' + good + ' 题，共 ' + QS.length + ' 题。');
          quizEl.focus({ preventScroll: true });
        } catch (_) {}
      }

      function next() {
        if (state.i < QS.length - 1) {
          state.i += 1;
          state.answered = false;
          renderQ(true);
        } else {
          renderResult();
        }
      }

      function restart() {
        state.i = 0;
        state.picks = [];
        state.answered = false;
        state.done = false;
        renderQ(true);
      }

      quizEl.addEventListener('keydown', function (e) {
        if (state.answered || state.done) return;
        var map = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
        var k = String(e.key || '').toLowerCase();
        if (!(k in map)) return;
        var q = QS[state.i];
        if (map[k] < q.options.length) {
          e.preventDefault();
          answer(map[k]);
        }
      });

      renderQ(false);

      return { stop: function () {} };
    }
  });


})();
