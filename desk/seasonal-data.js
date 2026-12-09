// 时令 · In season. An editorial selection of harvests and outings, each tied to a place and a typical window.
// Not a nationwide calendar and not advertising: no merchants, no prices, no shops.
// Every item links the source its season claim was checked against (`source`, with `nameZh` for the Chinese face).
// Windows are typical and conservative; what moves from year to year is stated in `caveat`.
// Lunar-dated items use the next occurrence (2027).
//
// v2 (CONTRACT.md, ROUND 4 §4). Each item reads in three beats: 意境 `mood` → 知识 (English `lead/story/facts/caveat`,
// Chinese `zhText`, written natively, not translated) → 去处 `links`.
//   mood:   { en, zh } — one image, ≤ 14 English words / ≤ 22 Chinese characters.
//   zhText: { lead, story: [≤ 3], facts: [{ label, value }], caveat } — same facts as the English, one level deeper.
//   links:  { china: Door | null, abroad: Door | null }, Door = { label: { en, zh }, url, disclosure: { en, zh }, partner: false }.
// A Door is only ever an official or institutional page that was opened and found on-topic: never a shop, a price or a
// partner link. Most items have none. Fresh food never has an `abroad` door.
// Sources opened and checked 2026-12-08 (`checked`). Doors opened and checked 2026-12-09 (`doorsChecked`).
window.CC_SEASONAL = {
  checked: '2026-12-08',
  doorsChecked: '2026-12-09',
  items: [
    {
      id: 'dongguan-strawberry', kind: 'food',
      zh: '冬草莓', pinyin: 'dōng cǎoméi', en: 'Winter strawberries',
      regionZh: '广东 · 东莞樟木头', regionEn: 'Zhangmutou, Dongguan, Guangdong',
      province: 'Guangdong', lat: 22.91, lon: 114.08,
      window: { from: '11-25', to: '04-15' },
      lead: 'In the far south, strawberries are a winter fruit, picked while the north is frozen.',
      story: [
        'Strawberries in Guangdong ripen in the cool, dry months. On a farm beside Guanyin Mountain in Zhangmutou, the first cream strawberries went on sale around 20 November 2026, about ten days ahead of a normal year because the autumn stayed warm.',
        'The farm grows five varieties, including white and "chocolate" strawberries, and they colour one after another, so the picking season stretches into April.',
        'This is what 不时不食 means in practice: a season belongs to a place. The same fruit that is a winter treat here is an early-summer one in open fields further north.'
      ],
      facts: [
        { label: 'Season', value: 'Late November to April' },
        { label: 'This season', value: 'On sale from about 20 November 2026' },
        { label: 'Where', value: 'Pick-your-own farms around Zhangmutou, Dongguan' }
      ],
      caveat: 'One farm\'s report, not a regional calendar. Start dates shift with autumn temperatures; ripeness depends on variety and farm.',
      mood: { en: 'Red fruit under glass while the north is white.', zh: '北国飞雪时，岭南的草莓红了。' },
      zhText: {
        lead: '在岭南，草莓是冬天的水果。',
        story: [
          '广东的草莓熟在凉爽干燥的那几个月。樟木头观音山脚下的一家农场，2026年的奶油草莓在11月20日前后上市，比常年早了十天左右，因为这个秋天一直偏暖。',
          '农场种了五个品种，其中有白草莓和「巧克力」草莓，一茬接一茬地转色，采摘季能一直拉到四月。',
          '「不时不食」落到实处就是这样：时令是跟着地方走的。同一种水果，在这里是冬天的口福，到了北方的露地，要等初夏。'
        ],
        facts: [
          { label: '产季', value: '11月下旬至次年4月' },
          { label: '本季', value: '2026年11月20日前后上市' },
          { label: '去处', value: '东莞樟木头一带的采摘农场' }
        ],
        caveat: '这是一家农场的情况，不是整个产区的日历。上市早晚随秋季气温而变，熟不熟还要看品种和农场。'
      },
      source: { name: 'Dongguan Municipal Government · Zhangmutou harvest report, 3 Dec 2026', url: 'https://www.dg.gov.cn/zmt/ywdt/zcxw/content/post_4613074.html', nameZh: '东莞市人民政府 · 樟木头镇草莓上市报道，2026年12月3日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'hubei-crayfish', kind: 'food',
      zh: '小龙虾', pinyin: 'xiǎo lóngxiā', en: 'Crayfish',
      regionZh: '湖北 · 潜江、武汉', regionEn: 'Qianjiang and Wuhan, Hubei',
      province: 'Hubei', lat: 30.40, lon: 112.90,
      window: { from: '05-01', to: '07-31' },
      peak: { from: '05-15', to: '06-15' },
      lead: 'Early summer in Hubei smells of chilli and garlic: the crayfish are in.',
      story: [
        'Hubei supplies much of the country\'s crayfish, and Qianjiang is its trading hub. Many are raised in flooded rice paddies and harvested before the rice needs the field.',
        'Wuhan\'s agriculture bureau puts the yearly supply peak between mid-May and mid-June, when the crayfish are plentiful and well filled. The paddy harvest is largely over by early June; pond-raised crayfish then keep the tables going into summer.',
        'They are eaten by the basin, with gloves, late into the evening. In Wuhan it is less a dish than a way of spending a summer night.'
      ],
      facts: [
        { label: 'Peak', value: 'Mid-May to mid-June' },
        { label: 'Where', value: 'Qianjiang, Wuhan (Caidian) and the Jianghan Plain' },
        { label: 'How', value: 'Rice-paddy and pond farming' }
      ],
      caveat: 'Farmed crayfish are sold well beyond these months; this window marks the main fresh season. Timing shifts with spring temperatures.',
      mood: { en: 'A red basin, a pile of shells, a summer night that will not end.', zh: '一盆红亮，满桌虾壳，夏夜才刚开始。' },
      zhText: {
        lead: '小龙虾一年到头都有，最肥的只有初夏那一个月。',
        story: [
          '全国的小龙虾有很大一部分出自湖北，潜江是集散中心。不少虾养在灌了水的稻田里，要赶在水稻用田之前起捕，这就是「稻虾」这一茬的由来。',
          '武汉市农业农村局给出的全年上市高峰是5月中旬到6月中旬，这时候虾多，肉也满。稻田虾到6月初大体收完，之后由池塘虾接上，一直供到盛夏。',
          '吃法不必多说：论盆上，戴手套，一直吃到深夜。在武汉，它与其说是一道菜，不如说是过夏夜的一种方式。'
        ],
        facts: [
          { label: '旺季', value: '5月中旬至6月中旬' },
          { label: '产地', value: '潜江、武汉蔡甸及江汉平原' },
          { label: '养法', value: '稻田养殖与池塘养殖' }
        ],
        caveat: '养殖小龙虾的销售期远不止这几个月，这里标的是鲜虾的主季。具体早晚随春季气温而变。'
      },
      source: { name: 'Wuhan Agriculture and Rural Affairs Bureau · market report, 6 Jun 2025', url: 'https://nyncj.wuhan.gov.cn/xwzx_25/whsn/202506/t20250606_2592089.html', nameZh: '武汉市农业农村局 · 市场行情，2025年6月6日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'yangcheng-hairy-crab', kind: 'food',
      zh: '阳澄湖大闸蟹', pinyin: 'Yángchéng Hú dàzháxiè', en: 'Yangcheng Lake hairy crab',
      regionZh: '江苏 · 苏州阳澄湖', regionEn: 'Yangcheng Lake, Suzhou, Jiangsu',
      province: 'Jiangsu', lat: 31.43, lon: 120.77,
      window: { from: '09-25', to: '12-15' },
      lead: 'The crab season has an opening day, and Suzhou announces it every autumn.',
      story: [
        'Hairy crab is the taste of autumn in the lower Yangtze. Around Yangcheng Lake the harvest does not simply begin; it is opened on a date announced each year. In 2026 that was 28 September, at a ceremony in Bacheng, Kunshan.',
        'A saying sets the order of eating: 九雌十雄, females in the ninth lunar month for their roe, males in the tenth for their milt. The crab is steamed plain and eaten with vinegar and ginger, often with warm yellow wine.',
        'Suzhou\'s agriculture bureau expected about 10,100 tonnes in 2026 from the lake\'s net enclosures and the ponds along its shore.'
      ],
      facts: [
        { label: '2026 opening', value: '28 September' },
        { label: 'Season', value: 'Late September into December' },
        { label: 'Expected 2026 output', value: 'About 10,100 tonnes' }
      ],
      caveat: 'The opening date is announced annually and moves with water temperature. The end of the season is gradual, not a fixed date. Crabs sold under the lake\'s name far exceed what the lake produces, so origin matters.',
      mood: { en: 'Steam lifts off the lake\'s crabs; vinegar, ginger and warm wine wait.', zh: '秋风起，蟹脚痒，一壶黄酒正温着。' },
      zhText: {
        lead: '阳澄湖的蟹季有一个「开捕日」，每年秋天由苏州公布。',
        story: [
          '阳澄湖的蟹不是到了秋天就随便捞，而是每年定一个日子开捕。2026年是9月28日，开捕仪式在昆山巴城举行。',
          '「九雌十雄」讲的是农历：九月吃雌蟹的黄，十月吃雄蟹的膏。做法越简单越好，清蒸，蘸姜醋，配一杯温过的黄酒。',
          '苏州市农业农村局预计，2026年湖区围网和沿湖池塘的产量合计约1.01万吨。'
        ],
        facts: [
          { label: '2026年开捕', value: '9月28日' },
          { label: '时节', value: '9月下旬至12月' },
          { label: '2026年预计产量', value: '约1.01万吨' }
        ],
        caveat: '开捕日每年公布，随水温前后移动；收尾是渐渐淡下去的，没有固定的结束日。市面上打着阳澄湖名号的蟹远多于湖里的产量，产地要看清。'
      },
      source: { name: 'Suzhou Agriculture and Rural Affairs Bureau · harvest opening, 28 Sep 2026', url: 'https://nyncj.suzhou.gov.cn/nlj/tpxw/202609/91d9aa276cae4925a9a2971a8a8f8c37.shtml', nameZh: '苏州市农业农村局 · 阳澄湖大闸蟹开捕，2026年9月28日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'harbin-ice-snow-world', kind: 'place',
      zh: '哈尔滨冰雪大世界', pinyin: 'Hā\'ěrbīn Bīngxuě Dà Shìjiè', en: 'Harbin Ice and Snow World',
      regionZh: '黑龙江 · 哈尔滨', regionEn: 'Harbin, Heilongjiang',
      province: 'Heilongjiang', lat: 45.78, lon: 126.57,
      window: { from: '12-17', to: '02-20' },
      lead: 'A city of ice is built every December and given back to the thaw by late February.',
      story: [
        'Each winter Harbin builds a park of ice and snow buildings, lit from inside after dark. It exists only as long as the cold holds.',
        'The dates are never fixed. The 27th edition opened on 17 December 2025 and closed on 21 February 2026, earlier than usual, when rising temperatures began to melt the structures. For winter 2026–27 the organisers have announced a larger site of 1.25 million square metres.',
        'Go dressed for it. Harbin in January is a different order of cold from anything further south, and the park is at its most striking at night.'
      ],
      facts: [
        { label: 'Last season', value: 'Opened 17 Dec 2025, closed 21 Feb 2026' },
        { label: 'Typical season', value: 'Mid/late December to mid/late February' },
        { label: 'Where', value: 'North bank of the Songhua River, Harbin' }
      ],
      caveat: 'Opening and closing dates vary every year with the weather and are announced by the organiser. Confirm before booking travel.',
      mood: { en: 'A city of ice, lit from within, on loan from the cold.', zh: '借来一冬的严寒，砌一座会发光的城。' },
      zhText: {
        lead: '每年十二月建起来，二月底前还给春天。',
        story: [
          '冰雪大世界每年冬天都要重新建一遍：冰和雪砌成的建筑，天黑以后从里面亮起来。它能存在多久，全看冷能撑多久。',
          '所以日期从来不固定。第27届于2025年12月17日开园，2026年2月21日闭园，比往年早，因为气温回升，冰建开始融化。2026至2027年这个冬天，主办方公布的园区面积扩大到125万平方米。',
          '去之前把衣服备足。一月的哈尔滨，和南方人理解的「冷」不是一个量级；园子最好看的时候在夜里。'
        ],
        facts: [
          { label: '上一季', value: '2025年12月17日开园，2026年2月21日闭园' },
          { label: '常年', value: '12月中下旬至次年2月中下旬' },
          { label: '位置', value: '哈尔滨松花江北岸' }
        ],
        caveat: '开园和闭园日期每年随天气而变，以主办方公布为准。订行程之前请先确认。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · opening report, 15 Dec 2025', url: 'https://en.people.cn/n3/2025/1215/c90000-20402181.html', nameZh: '新华社（人民网英文版转载）· 开园报道，2025年12月15日' },
      links: {
        china: {
          label: { en: 'Harbin Ice and Snow World — operator\'s official site (in Chinese)', zh: '哈尔滨冰雪大世界官方网站' },
          url: 'https://www.hrbicesnow.com/',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        },
        abroad: null
      }
    },
    {
      id: 'west-lake-longjing', kind: 'food',
      zh: '明前龙井', pinyin: 'míngqián Lóngjǐng', en: 'Pre-Qingming Longjing tea',
      regionZh: '浙江 · 杭州西湖', regionEn: 'West Lake, Hangzhou, Zhejiang',
      province: 'Zhejiang', lat: 30.22, lon: 120.11,
      window: { from: '03-15', to: '04-20' },
      peak: { from: '03-20', to: '04-04' },
      lead: 'The year\'s first Longjing is picked in the few weeks before Qingming.',
      story: [
        'West Lake Longjing is a pan-fired green tea from the hills west of Hangzhou. The first picking of 2026 took place on 17 March in the Wengjiashan protected area, to the standard of one bud and one leaf.',
        'Tea picked before Qingming, in early April, is called 明前 (míngqián). The buds are small, the yield is low and the flavour is at its most delicate. Tea picked after Qingming and before Grain Rain is 雨前 (yǔqián): fuller, and easier to come by.',
        'In late March the terraces above the villages fill with pickers, and the lanes smell of leaves being pressed flat in hot woks.'
      ],
      facts: [
        { label: '2026 first picking', value: '17 March, Wengjiashan' },
        { label: 'Mingqian', value: 'Picked before Qingming (4–5 April)' },
        { label: 'Where', value: 'Xihu district villages such as Wengjiashan and Meijiawu' }
      ],
      caveat: 'The first picking moves by a week or more with late-winter temperatures and differs by cultivar and slope.',
      mood: { en: 'One bud, one leaf, and a hot wok before the Qingming rain.', zh: '一芽一叶，赶在清明的雨之前。' },
      zhText: {
        lead: '「明前」两个字，说的是清明之前那两三个星期。',
        story: [
          '2026年西湖龙井的第一批鲜叶，3月17日在翁家山保护区开采，标准是一芽一叶。',
          '清明前采的叫明前茶：芽头小，产量低，味道最清最嫩。清明后、谷雨前采的叫雨前茶，滋味更足，也更容易买到。两者说不上谁一定更好，只是一个尝鲜，一个耐泡。',
          '三月下旬，村子上面的茶坡站满了采茶人，巷子里是热锅压扁青叶的气味。龙井是炒出来的，那股香就是锅气。'
        ],
        facts: [
          { label: '2026年开采', value: '3月17日，翁家山' },
          { label: '明前', value: '清明（4月4日或5日）之前采摘' },
          { label: '产地', value: '西湖区翁家山、梅家坞等茶村' }
        ],
        caveat: '开采日随冬末春初的气温前后移动一周以上，不同品种、不同坡向也不一样。'
      },
      source: { name: 'Hangzhou Municipal Government (ehangzhou.gov.cn) · first harvest, 19 Mar 2026', url: 'https://www.ehangzhou.gov.cn/2026-03/19/c_297070.htm', nameZh: '杭州市人民政府英文网（ehangzhou.gov.cn）· 西湖龙井开采，2026年3月19日' },
      links: {
        china: {
          label: { en: 'China Intangible Cultural Heritage Network — traditional tea processing (in Chinese)', zh: '中国非物质文化遗产网 · 中国传统制茶技艺及其相关习俗' },
          url: 'https://www.ihchina.cn/directory_details/26238',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        },
        abroad: {
          label: { en: 'UNESCO — Traditional tea processing techniques and associated social practices in China', zh: '联合国教科文组织 · 中国传统制茶技艺及其相关习俗（英文）' },
          url: 'https://ich.unesco.org/en/RL/traditional-tea-processing-techniques-and-associated-social-practices-in-china-01884',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        }
      }
    },
    {
      id: 'yangshan-honey-peach', kind: 'food',
      zh: '阳山水蜜桃', pinyin: 'Yángshān shuǐmìtáo', en: 'Yangshan honey peaches',
      regionZh: '江苏 · 无锡阳山', regionEn: 'Yangshan, Wuxi, Jiangsu',
      province: 'Jiangsu', lat: 31.59, lon: 120.10,
      window: { from: '06-15', to: '08-05' },
      peak: { from: '07-10', to: '07-31' },
      lead: 'A peach so soft it is said you can drink it through a straw.',
      story: [
        'Yangshan, near Lake Tai, grows honey peaches on the slopes of an ancient volcano. The soft, white-fleshed fruit bruises at a touch, which is why it is a thing to eat close to where it grows.',
        'The season comes in waves. Small early peaches appear in mid-June; Baifeng (白凤) follows in early to mid-July; Hujing (湖景), the local favourite, arrives in mid to late July, and late Hujing types carry on after about 25 July.',
        'A ripe one is peeled by hand, the skin slipping off in strips.'
      ],
      facts: [
        { label: 'Season', value: 'Mid-June to early August' },
        { label: 'Hujing variety', value: 'Mid to late July' },
        { label: 'Where', value: 'Yangshan town, Huishan district, Wuxi' }
      ],
      caveat: 'Each variety has a window of only a week or two, and dates shift by about a week with spring weather and summer rain.',
      mood: { en: 'Skin slips off in strips; the juice runs to your wrist.', zh: '皮一撕就下来，汁水顺着手腕流。' },
      zhText: {
        lead: '软到据说可以插根吸管喝的桃子，最好在产地吃。',
        story: [
          '阳山在太湖边，桃树种在一座古火山的山坡上。水蜜桃白肉、极软，一碰就伤，所以它天生是一种要凑到树跟前去吃的水果。',
          '桃季是一波一波来的：6月中旬先上早熟的小桃；7月上中旬是白凤；7月中下旬轮到当地人最认的湖景；7月25日前后起，还有晚熟的湖景接着。',
          '熟透的桃子用手剥，皮一条一条地滑下来。'
        ],
        facts: [
          { label: '产季', value: '6月中旬至8月初' },
          { label: '湖景蜜露', value: '7月中下旬' },
          { label: '产地', value: '无锡惠山区阳山镇' }
        ],
        caveat: '每个品种只有一两个星期，日期还会随春天的天气和夏天的雨水前后挪动一周左右。'
      },
      source: { name: 'Yangtse Evening Post (Ziniu News) · Yangshan orchard report, 13 Jul 2026', url: 'https://www.yzwb.net/news/wl/202607/t20260713_371591.html', nameZh: '扬子晚报（紫牛新闻）· 阳山桃园报道，2026年7月13日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'maoming-lychee', kind: 'food',
      zh: '岭南荔枝', pinyin: 'Lǐngnán lìzhī', en: 'Lingnan lychees',
      regionZh: '广东 · 茂名高州根子镇', regionEn: 'Genzi, Gaozhou, Maoming, Guangdong',
      province: 'Guangdong', lat: 21.86, lon: 111.08,
      window: { from: '05-20', to: '07-10' },
      peak: { from: '06-05', to: '06-30' },
      lead: 'The fruit an emperor sent horses for is still at its finest within a day of the tree.',
      story: [
        'Maoming, in western Guangdong, has grown lychees for more than 2,300 years and has over 1.4 million mu of orchards. In Genzi town an old tribute orchard still bears fruit.',
        'The peak comes in June. Lychee does not keep: an old line says the colour changes on the first day off the branch, the fragrance on the second and the taste on the third.',
        'That is why the Tang poet Du Mu wrote of a rider raising red dust to bring lychees to the imperial consort, and why people in Guangdong still drive out to the orchards in June.'
      ],
      facts: [
        { label: 'Peak', value: 'June' },
        { label: 'Orchards', value: 'More than 1.4 million mu in Maoming' },
        { label: 'History', value: 'Over 2,300 years of cultivation' }
      ],
      caveat: 'Early and late varieties spread the season from May into July. Lychee alternates heavy and light years, and timing differs across Guangdong.',
      mood: { en: 'Red shells still warm from the tree, eaten in the orchard\'s shade.', zh: '刚离枝的一颗红，趁颜色还没有变。' },
      zhText: {
        lead: '荔枝最好的时候，仍然是离枝的头一天。',
        story: [
          '粤西的茂名种荔枝已有两千三百多年，如今果园超过140万亩。高州根子镇的一座古贡园，老树至今还在挂果。',
          '盛期在六月。荔枝不耐放，白居易在《荔枝图序》里写得最清楚：「若离本枝，一日而色变，二日而香变，三日而味变。」',
          '杜牧那句「一骑红尘妃子笑，无人知是荔枝来」，说的也是这件事：要快。今天的广东人不必用驿马，六月开车进果园就是了。'
        ],
        facts: [
          { label: '盛期', value: '6月' },
          { label: '果园', value: '茂名全市超过140万亩' },
          { label: '历史', value: '栽培两千三百多年' }
        ],
        caveat: '早熟和晚熟品种把荔枝季从五月拉到七月。荔枝有大小年，广东各地的时间也不一样。'
      },
      source: { name: 'People\'s Daily Online / Ecns · Maoming harvest, 20 Jun 2025', url: 'https://en.people.cn/n3/2025/0620/c90000-20330716.html', nameZh: '人民网英文版 / 中新网英文版 · 茂名荔枝采收，2025年6月20日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'turpan-grapes', kind: 'food',
      zh: '吐鲁番葡萄', pinyin: 'Tǔlǔfān pútáo', en: 'Turpan grapes',
      regionZh: '新疆 · 吐鲁番', regionEn: 'Turpan, Xinjiang',
      province: 'Xinjiang', lat: 42.95, lon: 89.19,
      window: { from: '07-15', to: '09-30' },
      lead: 'In one of the hottest basins in China, grapes ripen sweet and dry into raisins in the wind.',
      story: [
        'The Turpan Basin has about 42,000 hectares of vineyards, watered from the mountains and ripened by fierce summer heat and long days.',
        'The harvest runs through high summer and was still under way in late August 2026. Much of the crop is not eaten fresh: bunches are hung in open-brick drying houses, where hot dry wind turns them into raisins in about 38 days.',
        'Fresh grapes under a trellis in summer, raisins by early autumn. Both are seasonal here.'
      ],
      facts: [
        { label: 'Fresh grapes', value: 'High summer; harvest under way in late August 2026' },
        { label: 'Raisins', value: 'About 38 days in the drying houses' },
        { label: 'Vineyards', value: 'About 42,000 hectares' }
      ],
      caveat: 'Hundreds of varieties ripen at different times, and a hot July brings the harvest forward. Midday summer temperatures can pass 40°C.',
      mood: { en: 'Green bunches hang in brick houses built to let the hot wind through.', zh: '热风穿过晾房，一串串绿慢慢变甜。' },
      zhText: {
        lead: '全国最热的盆地之一，葡萄在风里自己变成葡萄干。',
        story: [
          '吐鲁番盆地约有4.2万公顷葡萄园，水从山上引来，糖分靠夏天的酷热和漫长的日照。',
          '采收贯穿整个盛夏，2026年8月下旬仍在进行。相当一部分葡萄并不鲜吃，而是一串串挂进四面透风的砖砌晾房，让干热的风吹上38天左右，变成葡萄干。晾房不见直晒，所以绿葡萄干还是绿的。',
          '夏天在葡萄架下吃鲜的，入秋吃干的。在这里，两样都算时令。'
        ],
        facts: [
          { label: '鲜葡萄', value: '盛夏；2026年8月下旬仍在采收' },
          { label: '葡萄干', value: '晾房里约38天' },
          { label: '葡萄园', value: '约4.2万公顷' }
        ],
        caveat: '品种有几百个，成熟时间各不相同，七月热得厉害采收就会提前。夏天正午气温可超过40°C。'
      },
      source: { name: 'CGTN · Turpan harvest and raisin drying, 28 Aug 2026', url: 'https://news.cgtn.com/news/2026-08-28/From-vine-to-value-Turpan-s-38-day-raisin-magic-1PYEnbLgkcU/p.html', nameZh: '中国国际电视台（CGTN）· 吐鲁番葡萄采收与晾制，2026年8月28日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'gannan-navel-orange', kind: 'food',
      zh: '赣南脐橙', pinyin: 'Gànnán qíchéng', en: 'Gannan navel oranges',
      regionZh: '江西 · 赣州寻乌', regionEn: 'Xunwu, Ganzhou, Jiangxi',
      province: 'Jiangxi', lat: 24.96, lon: 115.65,
      window: { from: '11-06', to: '01-10' },
      peak: { from: '11-20', to: '12-15' },
      lead: 'Late November turns the red-soil hills of southern Jiangxi orange.',
      story: [
        'Gannan, the south of Jiangxi, is one of China\'s largest navel orange regions. Ganzhou began planting the Newhall navel on a large scale in the 1970s and now harvests about 2.1 million tonnes a year.',
        'Picking was under way in Xunwu county by early November 2026 and at its peak in late November. In steep orchards, drones now lift the crates that used to go downhill on a shoulder pole.',
        'It is a winter fruit: sweet, low in acid, and on fruit stalls across the country through the cold months.'
      ],
      facts: [
        { label: 'Peak', value: 'Late November' },
        { label: 'Ganzhou output', value: 'About 2.1 million tonnes a year' },
        { label: 'Where', value: 'Xunwu and neighbouring counties of Ganzhou' }
      ],
      caveat: 'Start dates depend on autumn weather and sugar levels; stored fruit is sold long after picking ends.',
      mood: { en: 'Orange lamps hung all over the red-soil hills as winter comes.', zh: '红土坡上，挂满一树一树的小灯笼。' },
      zhText: {
        lead: '十一月下旬，赣南的红土丘陵变成橙色。',
        story: [
          '赣南是全国最大的脐橙产区之一。赣州从上世纪70年代开始大规模种植纽荷尔脐橙，如今年产约210万吨。',
          '2026年，寻乌县11月初已经开采，11月下旬进入高峰。陡坡上的果园里，从前靠肩挑下山的果筐，现在有无人机来吊。',
          '它是冬天的水果：甜，酸度低，整个冷天都摆在全国各地的水果摊上。'
        ],
        facts: [
          { label: '高峰', value: '11月下旬' },
          { label: '赣州产量', value: '每年约210万吨' },
          { label: '产地', value: '寻乌及赣州周边各县' }
        ],
        caveat: '开采早晚要看秋天的天气和糖度；采收结束后很久，市面上还有贮藏的果子在卖。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · Gannan harvest, 1 Dec 2026', url: 'https://en.people.cn/n3/2026/1201/c90000-20524776.html', nameZh: '新华社（人民网英文版转载）· 赣南脐橙采收，2026年12月1日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'yunnan-wild-mushrooms', kind: 'food',
      zh: '云南野生菌', pinyin: 'Yúnnán yěshēng jūn', en: 'Yunnan wild mushrooms',
      regionZh: '云南 · 楚雄南华', regionEn: 'Nanhua, Chuxiong, Yunnan',
      province: 'Yunnan', lat: 25.19, lon: 101.27,
      window: { from: '06-01', to: '09-30' },
      peak: { from: '06-15', to: '08-31' },
      lead: 'When the rains come, Yunnan goes to market for mushrooms, and the health alerts go out.',
      story: [
        'The summer rains bring wild mushrooms to Yunnan\'s pine and oak forests: porcini, matsutake, morels, bamboo fungus and the blue-bruising boletes known as 见手青 (jiànshǒuqīng). County markets such as Nanhua\'s fill with them.',
        'The season carries a real risk. Every year people in Yunnan are poisoned, some fatally, and residents receive official alerts not to pick, sell or eat unfamiliar mushrooms. Some toxins survive boiling, so cooking is not a safeguard for the wrong species.',
        'Eat wild mushrooms only where they have been identified by people who know them and cooked thoroughly, and do not forage for the table yourself.'
      ],
      facts: [
        { label: 'Season', value: 'June to September' },
        { label: 'Safety', value: 'Never eat unidentified wild mushrooms; cook thoroughly' },
        { label: 'Where', value: 'Markets across Yunnan, including Nanhua county' }
      ],
      caveat: 'Rain decides the start and the abundance; growth can run from May to October. Poisonings occur every season. Seek medical care at once if symptoms follow a meal.',
      mood: { en: 'After rain, the pine forest floor gives up what it grew overnight.', zh: '一场雨过，松林底下冒出一地的鲜。' },
      zhText: {
        lead: '雨水一到，云南人赶菌子集，防中毒的提醒也跟着发出来。',
        story: [
          '夏天的雨把野生菌带到云南的松林和栎林里：牛肝菌、松茸、羊肚菌、竹荪，还有一碰就发青的见手青。南华这样的县城菌市，这时候最热闹。',
          '这个季节是真有风险的。云南每年都有人中毒，其中有人因此丧命，居民会收到官方提醒：不认识的菌子不采、不卖、不吃。有些毒素煮不掉，所以吃错了种类，「煮熟」也不是保险。',
          '野生菌只在有懂行的人辨认过、并且彻底做熟的地方吃；不要自己上山采来下锅。'
        ],
        facts: [
          { label: '菌季', value: '6月至9月' },
          { label: '安全', value: '不认识的野生菌绝不入口；务必彻底做熟' },
          { label: '去处', value: '云南各地菌市，如楚雄南华' }
        ],
        caveat: '什么时候出、出多少，全看雨水，出菇可以从五月延续到十月。每个菌季都有中毒发生，餐后一旦出现症状，请立即就医。'
      },
      source: { name: 'Global Times · wild mushroom season and safety, 28 Aug 2025', url: 'https://www.globaltimes.cn/page/202508/1341981.shtml', nameZh: '环球时报英文版 · 野生菌季与食用安全，2025年8月28日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'luoyang-peony', kind: 'place',
      zh: '洛阳牡丹', pinyin: 'Luòyáng mǔdān', en: 'Luoyang peonies',
      regionZh: '河南 · 洛阳', regionEn: 'Luoyang, Henan',
      province: 'Henan', lat: 34.62, lon: 112.45,
      window: { from: '04-01', to: '04-30' },
      lead: 'For one month the old capital belongs to a flower.',
      story: [
        'Luoyang has been known for peonies since it was a Tang capital, and April is when its gardens open in full. The city has held a peony festival for more than four decades; the 43rd ran from 1 to 30 April 2026.',
        'Visitors walk the gardens by day, many in hanfu, and stay for lanterns and performances in the evening.',
        'The peony stands for prosperity and honour in Chinese painting and poetry, which is why it is called 国色天香: the colour of the nation, a fragrance from heaven.'
      ],
      facts: [
        { label: '2026 festival', value: '1–30 April (43rd edition)' },
        { label: 'Where', value: 'Peony gardens across Luoyang' }
      ],
      caveat: 'Bloom follows the weather: early, mid and late varieties open in turn, and a warm spring can bring the main flush forward. Weekends are crowded.',
      mood: { en: 'An old capital, a whole April, given over to one flower.', zh: '一座旧都，把整个四月让给一朵花。' },
      zhText: {
        lead: '四月的洛阳，是属于牡丹的。',
        story: [
          '洛阳的牡丹从唐代做都城的时候起就有名，四月是各处园子全开的时候。牡丹文化节已经办了四十多年，第43届是2026年4月1日至30日。',
          '白天逛园子，不少人穿着汉服；晚上留下来看灯会和演出。',
          '在中国的诗和画里，牡丹代表富贵与荣华，「国色天香」四个字说的就是它。'
        ],
        facts: [
          { label: '2026年文化节', value: '4月1日至30日（第43届）' },
          { label: '去处', value: '洛阳各牡丹园' }
        ],
        caveat: '花期跟着天气走：早、中、晚品种依次开放，春天一暖，盛花期就会提前。周末人很多。'
      },
      source: { name: 'Henan Provincial Government (from China Daily) · festival report, 8 Apr 2026', url: 'https://english.henan.gov.cn/2026/04-08/3341139.html', nameZh: '河南省人民政府英文网（转自中国日报）· 牡丹文化节报道，2026年4月8日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'wuyuan-rapeseed', kind: 'place',
      zh: '婺源油菜花', pinyin: 'Wùyuán yóucàihuā', en: 'Wuyuan rapeseed blossom',
      regionZh: '江西 · 婺源篁岭、江岭', regionEn: 'Huangling and Jiangling, Wuyuan, Jiangxi',
      province: 'Jiangxi', lat: 29.33, lon: 118.13,
      window: { from: '03-10', to: '04-05' },
      lead: 'In March the terraces of Wuyuan turn yellow from valley floor to ridge.',
      story: [
        'Wuyuan is a county of old villages in the hills of north-east Jiangxi. Rapeseed, grown for cooking oil, is planted on the terraces after the rice, and in early spring it flowers all at once.',
        'In 2026 the terraced fields at Huangling and Jiangling were in bloom in the last week of March. White walls, black roof tiles and yellow slopes are the picture people come for.',
        'It is a working crop. By mid-April the petals have dropped and the fields are green again, on their way to becoming oil.'
      ],
      facts: [
        { label: 'Bloom', value: 'Around mid-March to early April' },
        { label: '2026', value: 'In flower at Huangling and Jiangling on 24 March' },
        { label: 'Where', value: 'Huangling and Jiangling terraces' }
      ],
      caveat: 'Bloom dates move by one to two weeks with the weather and differ with altitude. The source is a dated photo report, not a forecast.',
      mood: { en: 'White walls, black tiles, and yellow all the way up the ridge.', zh: '白墙黑瓦，被一层层金黄托到山脊。' },
      zhText: {
        lead: '三月，婺源的梯田从谷底黄到山脊。',
        story: [
          '婺源在赣东北的山里，是一个古村落成片的县。油菜是榨油用的，稻子收完之后种上梯田，早春一齐开花。',
          '2026年，篁岭和江岭的梯田在三月最后一周正当花期。白墙、黑瓦、黄色的山坡，人们来看的就是这幅画面。',
          '它终究是庄稼。到四月中旬花瓣落尽，田里重新变绿，接下来要去变成菜籽油了。'
        ],
        facts: [
          { label: '花期', value: '约3月中旬至4月初' },
          { label: '2026年', value: '3月24日，篁岭、江岭正在开花' },
          { label: '去处', value: '篁岭、江岭梯田' }
        ],
        caveat: '花期随天气前后移动一到两周，海拔不同也有先后。出处是一则注明日期的图片报道，不是花期预报。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · Wuyuan in bloom, 26 Mar 2026', url: 'https://en.people.cn/n3/2026/0326/c90000-20440107.html', nameZh: '新华社（人民网英文版转载）· 婺源油菜花开，2026年3月26日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'nyingchi-peach-blossom', kind: 'place',
      zh: '林芝桃花', pinyin: 'Línzhī táohuā', en: 'Nyingchi peach blossom',
      regionZh: '西藏 · 林芝', regionEn: 'Nyingchi, Xizang (Tibet)',
      province: 'Tibet', lat: 29.65, lon: 94.36,
      window: { from: '03-20', to: '04-25' },
      lead: 'Spring reaches the Tibetan plateau as pink peach trees under snow peaks.',
      story: [
        'Nyingchi lies in the lower, wetter south-east of Tibet. From late March through April its valleys fill with peach blossom, with snow still on the mountains above.',
        'The city has held a peach blossom festival for more than twenty years. In recent years it has opened in the first days of April and run for about a month, with singing, dancing and horse racing in places such as Bomi.',
        'It is one of the few times of year when the plateau looks gentle.'
      ],
      facts: [
        { label: 'Season', value: 'Late March through April' },
        { label: 'Festival', value: 'Opened 3 April in 2025; about a month' },
        { label: 'Where', value: 'Villages around Nyingchi and Bomi' }
      ],
      caveat: 'Bloom moves up the valleys with altitude and varies with the year. Travel to Tibet has its own permit rules for foreign visitors; check current requirements.',
      mood: { en: 'Pink trees in the valley, snow still sitting on the peaks above.', zh: '雪山还白着，山谷里的桃花先开了。' },
      zhText: {
        lead: '春天到高原，是雪峰底下一树一树的粉。',
        story: [
          '林芝在西藏东南部，海拔低一些，也湿润一些。三月下旬到四月，河谷里开满桃花，头顶的山上还积着雪。',
          '桃花节已经办了二十多年。近几年都在四月头几天开幕，持续一个月左右，波密等地有歌舞和赛马。',
          '一年里，高原难得有这样看上去很温柔的时候。'
        ],
        facts: [
          { label: '花期', value: '3月下旬至4月' },
          { label: '桃花节', value: '2025年4月3日开幕，为期约一个月' },
          { label: '去处', value: '林芝、波密一带的村庄' }
        ],
        caveat: '花随海拔沿河谷一路往上开，每年也有早晚。外国游客进藏另有许可规定，请查询当前要求。'
      },
      source: { name: 'China Daily · Nyingchi peach blossom season, 22 Apr 2025', url: 'https://www.chinadaily.com.cn/a/202504/22/WS68079050a3104d9fd3820e31.html', nameZh: '中国日报 · 林芝桃花季，2025年4月22日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'baili-azalea', kind: 'place',
      zh: '百里杜鹃', pinyin: 'Bǎilǐ Dùjuān', en: 'Baili azalea forest',
      regionZh: '贵州 · 毕节', regionEn: 'Bijie, Guizhou',
      province: 'Guizhou', lat: 27.23, lon: 105.87,
      window: { from: '03-20', to: '04-30' },
      lead: 'A hundred li of wild azalea flowers across the Guizhou hills each spring.',
      story: [
        'Baili Dujuan means "a hundred li of azaleas". The name is close to literal: about 125.8 square kilometres of old azalea forest in the hills of Bijie.',
        'More than 40 kinds flower one after another, so the bloom lasts a little over two months, with the hills at their fullest from late March into April. One tree, known locally as the king of azaleas, is said to be over 1,200 years old.',
        'In the last week of March 2026 the forest received more than 180,000 visitors.'
      ],
      facts: [
        { label: 'Bloom', value: 'Just over two months in spring' },
        { label: 'Extent', value: 'About 125.8 sq km' },
        { label: 'Varieties', value: 'More than 40' }
      ],
      caveat: 'Different species peak at different times and the whole season shifts with the weather. Fire risk is high in dry spring weather; follow the rangers\' rules.',
      mood: { en: 'A hundred li of hillside, in flower from one end to the other.', zh: '一百里山路，一路都是花。' },
      zhText: {
        lead: '「百里杜鹃」这个名字，差不多是照实说的。',
        story: [
          '毕节的山里有一片约125.8平方公里的原生杜鹃林，「百里」并不算夸张。',
          '四十多个种类先后开放，所以花期能有两个多月，山头最满的时候是三月下旬到四月。其中一棵被当地人叫作「杜鹃花王」，据说树龄超过1200年。',
          '2026年3月的最后一周，这里接待了18万多名游客。'
        ],
        facts: [
          { label: '花期', value: '春季，两个月出头' },
          { label: '面积', value: '约125.8平方公里' },
          { label: '种类', value: '40多种' }
        ],
        caveat: '不同种类盛开的时间不同，整个花季也随天气移动。春天干燥，火险等级高，请遵守护林人员的规定。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · Baili azalea season, 28 Apr 2026', url: 'https://en.people.cn/n3/2026/0428/c90000-20450927.html', nameZh: '新华社（人民网英文版转载）· 百里杜鹃花季，2026年4月28日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'huzhou-spring-bamboo-shoots', kind: 'food',
      zh: '春笋', pinyin: 'chūnsǔn', en: 'Spring bamboo shoots',
      regionZh: '浙江 · 湖州', regionEn: 'Huzhou, Zhejiang',
      province: 'Zhejiang', lat: 30.80, lon: 119.98,
      window: { from: '03-05', to: '04-15' },
      lead: 'After the first warm rain, bamboo shoots push through the soil and dinner changes.',
      story: [
        'In the bamboo hills of northern Zhejiang, spring shoots are dug as soon as they break the ground. In mid-March 2026, villagers in Miaoxi, Huzhou, were digging them from the groves behind their houses, and the markets of Shanghai had them on the stalls.',
        'They do not wait. A shoot left a few days becomes bamboo, so it is cooked the day it is dug: braised in soy and oil as 油焖春笋, or simmered with salt pork and fresh pork as 腌笃鲜.',
        'With shepherd\'s purse, toon shoots and Indian aster, they make up the short list of things Jiangnan cooks call the taste of spring.'
      ],
      facts: [
        { label: 'Season', value: 'March to mid-April' },
        { label: 'Dishes', value: '油焖春笋, 腌笃鲜' },
        { label: 'Where', value: 'Bamboo hills of Huzhou; markets across Jiangnan' }
      ],
      caveat: 'Timing follows rain and temperature and differs by bamboo species; early shoots are grown under mulch. The window here is a typical one, not an official date.',
      mood: { en: 'After warm rain the hillside pushes up dinner overnight.', zh: '一夜春雨，竹林里拱出今天的晚饭。' },
      zhText: {
        lead: '春笋不等人，头一场暖雨之后，餐桌就换了内容。',
        story: [
          '浙北的竹山上，春笋一冒头就要挖。2026年3月中旬，湖州妙西的村民在屋后的竹林里挖笋，上海的菜场里也已经摆上了。',
          '放几天，笋就成了竹子，所以要当天挖当天吃：做成油焖春笋，或者和咸肉、鲜肉一起炖成腌笃鲜。',
          '春笋加上荠菜、香椿、马兰头，就是江南人嘴里那张很短的「春天的味道」清单。'
        ],
        facts: [
          { label: '时节', value: '3月至4月中旬' },
          { label: '吃法', value: '油焖春笋、腌笃鲜' },
          { label: '产地', value: '湖州竹山；江南各地菜场都有' }
        ],
        caveat: '早晚随雨水和气温而变，竹种不同也不一样；最早的一批是覆盖保温催出来的。这里给的是常年的大致时段，不是官方日期。'
      },
      source: { name: 'Xinhua (from CCTV News) · spring vegetables reach market, 16 Mar 2026', url: 'https://www.news.cn/food/20260316/7b9b958d9f254e299cedceebe1b44705/c.html', nameZh: '新华网（转自央视新闻）· 春菜上市，2026年3月16日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'qingtuan-qingming', kind: 'custom',
      zh: '青团', pinyin: 'qīngtuán', en: 'Qingtuan, green rice dumplings',
      regionZh: '上海 · 江南', regionEn: 'Shanghai and the Jiangnan region',
      province: 'Shanghai', lat: 31.23, lon: 121.47,
      window: { from: '03-15', to: '04-06' },
      lead: 'A soft green dumpling that appears for a few weeks before Qingming and then is gone.',
      story: [
        'Qingtuan are made of glutinous rice flour coloured and scented with the juice of spring herbs such as mugwort, usually around a filling of sweet red bean paste.',
        'They belong to Qingming in the Jiangnan region. The custom goes back to the Cold Food Festival, when fires were not lit and food was eaten cold; herb-coloured rice cakes are recorded from the Southern Dynasties.',
        'Shanghai\'s old shops now sell savoury ones too, such as salted egg yolk with pork floss, and the queues are part of the season.'
      ],
      facts: [
        { label: 'When', value: 'A few weeks before Qingming (5 April 2027)' },
        { label: 'Made of', value: 'Glutinous rice flour, mugwort juice, bean paste' },
        { label: 'Where', value: 'Shanghai, Suzhou, Hangzhou and around' }
      ],
      caveat: 'Qingming falls on 4 or 5 April. Shops decide their own selling dates, and fillings change every year.',
      mood: { en: 'A soft green dumpling that smells of mugwort and wet spring grass.', zh: '咬开一口艾草香，是江南的清明。' },
      zhText: {
        lead: '清明前只卖几个星期，过了就没有。',
        story: [
          '青团是糯米粉做的，用艾草这类春天野菜的汁染出颜色和香气，最常见的馅是甜豆沙。',
          '它是江南清明的吃食。这个习惯可以追到寒食节：那几天不生火，吃冷食；用草汁染色的米糕，南朝时已有记载。青团蒸好放凉了吃，正是冷食的路数。',
          '上海的老字号如今也卖咸的，比如蛋黄肉松；排队本身，也成了这个时节的一部分。'
        ],
        facts: [
          { label: '时间', value: '清明前的几个星期（2027年清明为4月5日）' },
          { label: '用料', value: '糯米粉、艾草汁、豆沙' },
          { label: '地区', value: '上海、苏州、杭州一带' }
        ],
        caveat: '清明在4月4日或5日。各家店自己定开卖和停卖的日子，馅料年年有新花样。'
      },
      source: { name: 'Shanghai Municipal Government (english.shanghai.gov.cn) · qingtuan, 2 Apr 2026', url: 'https://english.shanghai.gov.cn/en-GlobalTasteinShanghai2026-LocalFlavors/20260402/aa840c4f9bc742478a5e00f6e8203588.html', nameZh: '上海市人民政府英文网（english.shanghai.gov.cn）· 青团，2026年4月2日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'xiapu-kelp', kind: 'food',
      zh: '霞浦海带', pinyin: 'Xiápǔ hǎidài', en: 'Xiapu kelp harvest',
      regionZh: '福建 · 宁德霞浦', regionEn: 'Xiapu, Ningde, Fujian',
      province: 'Fujian', lat: 26.80, lon: 119.97,
      window: { from: '04-15', to: '05-31' },
      lead: 'In late spring the Fujian coast is hung with kelp drying in the sun.',
      story: [
        'Xiapu county farms the sea. Kelp grows on ropes in its bays over the winter, and by late April the harvest is at its height: in 2025 the county had about 6,613 hectares under kelp and brought in about 169,000 tonnes.',
        'The cut kelp is hung on sun-facing hillsides or strung between rows of bamboo poles standing in the water, in towns such as Xiahu and Shajiang.',
        'The poles, nets and tidal flats are what photographers come to Xiapu for. The pattern they are looking at is a harvest.'
      ],
      facts: [
        { label: 'Peak', value: 'Late April' },
        { label: '2025 crop', value: 'About 169,000 tonnes from 6,613 hectares' },
        { label: 'Where', value: 'Xiahu and Shajiang towns, Xiapu' }
      ],
      caveat: 'The harvest follows the tides and weather, and its length varies by year. Drying grounds are workplaces; keep out of the way.',
      mood: { en: 'Bamboo poles stand in the tide, hung with the sea\'s brown harvest.', zh: '竹竿立在潮水里，挂满刚收的海带。' },
      zhText: {
        lead: '摄影人来霞浦拍的那些线条，其实是一场收成。',
        story: [
          '霞浦是一个「种海」的县。海带挂在海湾里的绳子上长过一冬，到四月下旬收获进入高峰：2025年全县养殖海带约6613公顷，收了约16.9万吨。',
          '割下来的海带，有的晾在朝阳的山坡上，有的挂在立于水中的一排排竹竿之间，在下浒、沙江这些镇上都能见到。',
          '竹竿、网和滩涂，是摄影人到霞浦要找的东西。他们镜头里的图案，是渔民在干活。'
        ],
        facts: [
          { label: '高峰', value: '4月下旬' },
          { label: '2025年产量', value: '约16.9万吨，养殖面积约6613公顷' },
          { label: '去处', value: '霞浦下浒镇、沙江镇' }
        ],
        caveat: '收获跟着潮水和天气走，每年长短不一。晒场是干活的地方，请不要碍事。'
      },
      source: { name: 'Xinhua via China Daily · Xiapu kelp harvest, 29 Apr 2026', url: 'https://global.chinadaily.com.cn/a/202604/29/WS69f16b42a310d6866eb46258.html', nameZh: '新华社（中国日报转载）· 霞浦海带收获，2026年4月29日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'wuyi-rock-tea', kind: 'food',
      zh: '武夷岩茶', pinyin: 'Wǔyí yánchá', en: 'Wuyi rock tea picking',
      regionZh: '福建 · 武夷山', regionEn: 'Wuyishan, Fujian',
      province: 'Fujian', lat: 27.76, lon: 118.03,
      window: { from: '04-20', to: '05-25' },
      lead: 'Wuyi\'s oolong is picked late, when the green-tea season elsewhere is already over.',
      story: [
        'Wuyi rock tea is an oolong grown among the cliffs and gullies of northern Fujian. Unlike early green teas, it is picked as more mature leaves, so its season starts weeks later.',
        'From early May the mountain is in its key stretch of picking and first processing. Leaves are withered, shaken to bruise the edges, fired and roasted, often through the night. In the core gardens, drones now carry baskets of fresh leaf down to the workshops.',
        'The same hills, at Tongmu, are the home of lapsang souchong black tea, made in the same weeks.'
      ],
      facts: [
        { label: 'Picking', value: 'Late April through May' },
        { label: 'Key period', value: 'From early May' },
        { label: 'Where', value: 'Wuyishan: rock tea core area, Xingcun, Tongmu' }
      ],
      caveat: 'Each cultivar and each slope has its own picking days, decided by the weather. Finished rock tea is roasted and rested, so the new tea reaches shops months later.',
      mood: { en: 'Leaves carried down from the cliffs, shaken and fired through the night.', zh: '岩缝里采下的青叶，通宵地摇，通宵地焙。' },
      zhText: {
        lead: '别处的绿茶季已经收尾，武夷山才开始采。',
        story: [
          '武夷岩茶是乌龙茶，长在闽北的岩壁和坑涧之间。它不像早春绿茶那样采嫩芽，而是等叶子长开一些再采，所以茶季要晚上几个星期。',
          '从五月初起，山里进入采摘和初制最要紧的一段。鲜叶要萎凋、摇青（让叶缘碰伤发酵）、杀青、烘焙，常常一做就是通宵。核心产区的茶园里，现在有无人机把一筐筐鲜叶运下山，送到作坊。',
          '同一片山里的桐木，是正山小种红茶的老家，也在这几个星期里做茶。'
        ],
        facts: [
          { label: '采摘', value: '4月下旬至5月' },
          { label: '关键期', value: '5月初起' },
          { label: '产地', value: '武夷山：岩茶核心产区、星村、桐木' }
        ],
        caveat: '每个品种、每片山场都有自己的采摘日，由天气决定。岩茶做成后还要焙火、退火，所以新茶要过几个月才上市。'
      },
      source: { name: 'Xinhua · Wuyishan spring tea picking, 10 May 2026', url: 'https://www.news.cn/photo/20260510/c2497455646c4caea1aa0ab50336f17d/c.html', nameZh: '新华网 · 武夷山春茶采摘，2026年5月10日' },
      links: {
        china: {
          label: { en: 'China Intangible Cultural Heritage Network — traditional tea processing (in Chinese)', zh: '中国非物质文化遗产网 · 中国传统制茶技艺及其相关习俗' },
          url: 'https://www.ihchina.cn/directory_details/26238',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        },
        abroad: {
          label: { en: 'UNESCO — Traditional tea processing techniques and associated social practices in China', zh: '联合国教科文组织 · 中国传统制茶技艺及其相关习俗（英文）' },
          url: 'https://ich.unesco.org/en/RL/traditional-tea-processing-techniques-and-associated-social-practices-in-china-01884',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        }
      }
    },
    {
      id: 'hainan-mango', kind: 'food',
      zh: '海南芒果', pinyin: 'Hǎinán mángguǒ', en: 'Hainan mangoes',
      regionZh: '海南 · 昌江、三亚', regionEn: 'Changjiang and Sanya, Hainan',
      province: 'Hainan', lat: 19.30, lon: 109.06,
      window: { from: '04-20', to: '06-30' },
      lead: 'The mainland\'s mango year begins on Hainan, weeks ahead of anywhere else.',
      story: [
        'Hainan is tropical, and its mangoes ripen while the rest of the country is still in spring. The island harvests about 900,000 tonnes a year, from Sanya, Ledong, Lingshui, Dongfang and Changjiang.',
        'In Changjiang, on the dry west coast, the main picking runs from late April through June.',
        'As the Hainan season ends, the harvest moves north and inland to Guangxi and the river valleys of Yunnan and Sichuan, so the same fruit follows the calendar across the south.'
      ],
      facts: [
        { label: 'Peak picking', value: 'Late April through June (Changjiang)' },
        { label: 'Island output', value: 'About 900,000 tonnes a year' },
        { label: 'Where', value: 'Changjiang, Sanya, Ledong, Lingshui, Dongfang' }
      ],
      caveat: 'Timing differs by county and variety; the south of the island is earlier than the west. Typhoons and dry spells change the crop.',
      mood: { en: 'Summer fruit on the island while the mainland is still in spring.', zh: '大陆还在春天里，岛上的芒果先黄了。' },
      zhText: {
        lead: '全国的芒果季从海南开始，比哪里都早几个星期。',
        story: [
          '海南是热带，别处还在春天，岛上的芒果已经熟了。全岛每年收约90万吨，产自三亚、乐东、陵水、东方和昌江。',
          '在西海岸偏干的昌江，采摘主要集中在4月下旬到6月。',
          '海南收尾的时候，产季往北、往内陆走，轮到广西和云南、四川的河谷。同一种水果，就这样跟着日历在南方一路挪过去。'
        ],
        facts: [
          { label: '采摘旺季', value: '4月下旬至6月（昌江）' },
          { label: '全岛产量', value: '每年约90万吨' },
          { label: '产地', value: '昌江、三亚、乐东、陵水、东方' }
        ],
        caveat: '各市县、各品种时间不同，岛南比岛西早。台风和干旱都会影响收成。'
      },
      source: { name: 'China Daily · Hainan mango harvest, 23 May 2024', url: 'https://www.chinadaily.com.cn/a/202405/23/WS664ed6c3a31082fc043c8ba9.html', nameZh: '中国日报 · 海南芒果采收，2024年5月23日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'baise-mango', kind: 'food',
      zh: '百色芒果', pinyin: 'Bǎisè mángguǒ', en: 'Baise mangoes',
      regionZh: '广西 · 百色', regionEn: 'Baise, Guangxi',
      province: 'Guangxi', lat: 23.90, lon: 106.62,
      window: { from: '06-15', to: '08-25' },
      lead: 'When Hainan\'s mangoes finish, the hills of western Guangxi take over.',
      story: [
        'Baise sits among mountains in western Guangxi, with a warm subtropical climate that suits tropical fruit. By the end of 2023 it had about 1.37 million mu of mango orchards producing 1.25 million tonnes a year.',
        'Picking and selling fill the summer. The hillsides that once made the area hard to reach now carry harvesting tracks, and fruit that used to be sold cheaply or thrown away is frozen, dried or made into sauce.',
        'For many mountain villages, the mango is the crop that pays for everything else.'
      ],
      facts: [
        { label: 'Season', value: 'Summer, about mid-June to August' },
        { label: 'Orchards', value: 'About 1.37 million mu' },
        { label: 'Output', value: 'About 1.25 million tonnes a year' }
      ],
      caveat: 'Varieties ripen in sequence and higher orchards are later. The source describes a summer harvest; the dates here are a typical window, not an official calendar.',
      mood: { en: 'Mango trees on steep hills, heavy and yellow in midsummer heat.', zh: '盛夏的山坡上，芒果压弯了枝头。' },
      zhText: {
        lead: '海南的芒果下市，桂西的山接着上。',
        story: [
          '百色在桂西的群山之间，亚热带气候温暖，适合种热带水果。到2023年底，全市芒果种植约137万亩，年产125万吨。',
          '整个夏天都在采和卖。从前让这里交通不便的山坡，如今修了采收用的轨道；过去只能贱卖或扔掉的果子，现在拿去速冻、烘干或做成果酱。',
          '对不少山里的村子来说，芒果是养活其他一切的那一样作物。'
        ],
        facts: [
          { label: '产季', value: '夏季，约6月中旬至8月' },
          { label: '种植面积', value: '约137万亩' },
          { label: '产量', value: '每年约125万吨' }
        ],
        caveat: '各品种依次成熟，海拔高的果园更晚。出处讲的是夏季采收，这里的日期是常年的大致时段，不是官方日历。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · Baise mango industry, 8 Aug 2024', url: 'https://en.people.cn/n3/2024/0808/c90000-20203787.html', nameZh: '新华社（人民网英文版转载）· 百色芒果产业，2024年8月8日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'hulunbuir-grassland', kind: 'place',
      zh: '呼伦贝尔草原', pinyin: 'Hūlúnbèi\'ěr cǎoyuán', en: 'Hulunbuir grassland in summer',
      regionZh: '内蒙古 · 呼伦贝尔', regionEn: 'Hulunbuir, Inner Mongolia',
      province: 'Inner Mongolia', lat: 49.21, lon: 119.77,
      window: { from: '06-15', to: '08-31' },
      lead: 'While the rest of China swelters, the far north-east is green and about 21°C.',
      story: [
        'Hulunbuir, in the north-east corner of Inner Mongolia, is grassland, forest, wetland and winding rivers. Its summer is short: the grass is green for only a few months of the year.',
        'In midsummer the average temperature is about 21°C, which is much of the appeal for visitors from the hot cities to the south. Horses, cattle and sheep graze under a very large sky.',
        'By September the grass is turning yellow, the nights are cold and the forests further north begin to colour.'
      ],
      facts: [
        { label: 'Season', value: 'Mid-June to late August' },
        { label: 'Midsummer average', value: 'About 21°C' },
        { label: 'Landscape', value: 'Grassland, forest, wetland, rivers and lakes' }
      ],
      caveat: 'The green season depends on rainfall and is short. Distances are long, nights are cool even in July, and July–August is the busy period.',
      mood: { en: 'Green to the edge of the sky, and a river taking its time.', zh: '草绿到天边，河水弯弯地慢慢流。' },
      zhText: {
        lead: '南方热得发闷的时候，这里是绿的，气温在21°C上下。',
        story: [
          '呼伦贝尔在内蒙古的东北角，有草原，也有森林、湿地和弯弯曲曲的河。它的夏天很短，一年里草绿着的只有那么几个月。',
          '盛夏的平均气温约21°C，这对从南方热城市来的人就是最大的吸引力。马、牛、羊散在一片非常大的天空底下。',
          '到了九月，草开始发黄，夜里转冷，再往北的森林也要上颜色了。'
        ],
        facts: [
          { label: '时节', value: '6月中旬至8月底' },
          { label: '盛夏均温', value: '约21°C' },
          { label: '地貌', value: '草原、森林、湿地、河流与湖泊' }
        ],
        caveat: '草绿的时间要看雨水，而且很短。路程都很长，七月的夜里也凉；七八月是旺季。'
      },
      source: { name: 'CGTN · Hulunbuir in summer, 23 Jul 2026', url: 'https://news.cgtn.com/news/2026-07-23/Discover-Hulunbuir-A-summer-paradise-in-Inner-Mongolia-1P0LcAuXOOk/p.html', nameZh: '中国国际电视台（CGTN）· 夏日呼伦贝尔，2026年7月23日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'menyuan-rapeseed', kind: 'place',
      zh: '门源油菜花', pinyin: 'Ményuán yóucàihuā', en: 'Menyuan rapeseed blossom',
      regionZh: '青海 · 海北门源', regionEn: 'Menyuan, Haibei, Qinghai',
      province: 'Qinghai', lat: 37.38, lon: 101.62,
      window: { from: '07-05', to: '07-31' },
      peak: { from: '07-15', to: '07-25' },
      lead: 'On the plateau, rapeseed flowers four months after it does in the south.',
      story: [
        'Rapeseed blooms in Wuyuan in March. In Menyuan, on the Qinghai plateau, the same flower waits until July.',
        'The fields run for more than a hundred li along a broad valley, with the Qilian Mountains to the north and the Daban Mountains to the south. The county holds a rapeseed flower festival in the second half of July.',
        'Following one crop from south to north is one way to see how much country the calendar has to cover.'
      ],
      facts: [
        { label: 'Bloom', value: 'July' },
        { label: 'Festival', value: 'Usually 18–25 July' },
        { label: 'Where', value: 'Menyuan valley, between the Qilian and Daban mountains' }
      ],
      caveat: 'A cool or dry year shifts the bloom by a week or more. The altitude is high; allow time to adjust, and expect strong sun and cold rain on the same day.',
      mood: { en: 'A valley of yellow under snow mountains, in the middle of July.', zh: '七月，雪山底下铺开一整条黄色的河谷。' },
      zhText: {
        lead: '同一种花，高原上比江南晚开四个月。',
        story: [
          '婺源的油菜三月就开了。到了青海高原上的门源，同一种花要等到七月。',
          '花田沿着一条开阔的河谷铺出去一百多里，北边是祁连山，南边是达坂山。县里在七月下半月办油菜花节。',
          '跟着一种庄稼从南看到北，就能明白一本日历要管多大一片地方。'
        ],
        facts: [
          { label: '花期', value: '7月' },
          { label: '油菜花节', value: '通常在7月18日至25日' },
          { label: '位置', value: '门源盆地，祁连山与达坂山之间' }
        ],
        caveat: '偏冷或偏旱的年份，花期会移动一周以上。这里海拔高，要留出适应的时间；同一天里可能既有烈日，也有冷雨。'
      },
      source: { name: 'China Daily (govt.chinadaily.com.cn) · Menyuan rapeseed fields, 30 Mar 2022', url: 'https://govt.chinadaily.com.cn/s/202203/30/WS6243c10e498e6a12c1228950/menyuan-hui-autonomous-county-qinghai-province.html', nameZh: '中国日报（govt.chinadaily.com.cn）· 门源油菜花海，2022年3月30日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'zhoushan-swimming-crab', kind: 'food',
      zh: '舟山梭子蟹', pinyin: 'Zhōushān suōzixiè', en: 'Zhoushan swimming crab',
      regionZh: '浙江 · 舟山沈家门', regionEn: 'Shenjiamen, Zhoushan, Zhejiang',
      province: 'Zhejiang', lat: 29.95, lon: 122.30,
      window: { from: '08-10', to: '10-15' },
      lead: 'After months of empty harbours, the first boats back to Zhoushan are full of crab.',
      story: [
        'Every summer the East China Sea is closed to fishing so that stocks can recover, and the fish markets of Zhoushan go quiet. The swimming crab is what breaks the silence.',
        'Boats with special permits go out first, in August. In mid-August 2025 about 2,000 tonnes of crab a day were landing at Zhoushan, sorted and bound on the quay and trucked out the same night.',
        'The rest of the fleet follows in September, and the autumn seafood season begins. The crab is steamed, or cut up raw and salted the Ningbo way.'
      ],
      facts: [
        { label: 'First landings', value: 'August, by special-permit boats' },
        { label: 'August 2025', value: 'About 2,000 tonnes a day at Zhoushan' },
        { label: 'Where', value: 'Shenjiamen fishing port and Zhoushan markets' }
      ],
      caveat: 'Moratorium dates are set by national regulation and the permit opening can be delayed by typhoons. In 2026 the full East China Sea moratorium ended at noon on 16 September.',
      mood: { en: 'The first boats come home low in the water, holds full of crab.', zh: '休渔过后，头一批回港的船满舱是蟹。' },
      zhText: {
        lead: '空了几个月的渔港，最先回来的是一船船梭子蟹。',
        story: [
          '东海每年夏天休渔，让鱼群恢复，舟山的水产市场跟着冷清下来。打破这份安静的是梭子蟹。',
          '持专项许可的渔船八月先出海。2025年8月中旬，舟山每天上岸的蟹约有2000吨，在码头上分拣、捆扎，当晚装车运走。',
          '其余的船九月跟上，秋天的海鲜季这才算开始。梭子蟹清蒸最常见，也可以照宁波人的办法，生切了用盐腌成呛蟹。'
        ],
        facts: [
          { label: '头一批', value: '8月，专项许可渔船' },
          { label: '2025年8月', value: '舟山每天上岸约2000吨' },
          { label: '去处', value: '沈家门渔港及舟山各水产市场' }
        ],
        caveat: '休渔日期由国家统一规定，专项捕捞的开捕时间可能因台风推迟。2026年东海全面开渔是9月16日中午12时。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · Zhoushan crab landings, 14 Aug 2025', url: 'https://en.people.cn/n3/2025/0814/c90000-20352816.html', nameZh: '新华社（人民网英文版转载）· 舟山梭子蟹上市，2025年8月14日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'huili-pomegranate', kind: 'food',
      zh: '会理石榴', pinyin: 'Huìlǐ shíliu', en: 'Huili pomegranates',
      regionZh: '四川 · 凉山会理', regionEn: 'Huili, Liangshan, Sichuan',
      province: 'Sichuan', lat: 26.66, lon: 102.25,
      window: { from: '08-25', to: '10-31' },
      lead: 'A fruit that came along the Silk Road now ripens each autumn in southern Sichuan.',
      story: [
        'Huili, in the far south of Sichuan, has about 27,000 hectares of pomegranates, including what China Daily described as the country\'s largest contiguous planting.',
        'The first fruit is picked in late August, and further batches follow through September and October. After that there is no fresh local pomegranate until the next year.',
        'The pomegranate is said to have reached China more than 2,000 years ago with the Han envoy Zhang Qian. Because it is full of seeds, it became a wish for many children, and it is a common gift around the Mid-Autumn Festival.'
      ],
      facts: [
        { label: 'Season', value: 'Late August to October' },
        { label: 'Orchards', value: 'About 27,000 hectares in Huili' },
        { label: 'History', value: 'Brought to China in the Han dynasty' }
      ],
      caveat: 'Start dates move by a couple of weeks between years, and hail can cut a season short. Area and output figures are from 2018.',
      mood: { en: 'Split one open: a room full of red seeds, each holding light.', zh: '掰开一只，满满一屋子红亮的籽。' },
      zhText: {
        lead: '沿丝绸之路来的水果，如今每年秋天熟在川南。',
        story: [
          '会理在四川最南端，石榴种了约2.7万公顷，其中有中国日报所说的全国最大连片种植区。',
          '头一批果子八月下旬开摘，之后一批接一批，摘到九月、十月。再往后，本地的鲜石榴就要等来年了。',
          '相传石榴是两千多年前由汉使张骞带回中原的。因为籽多，它成了「多子」的口彩，中秋前后也常被拿来送人。'
        ],
        facts: [
          { label: '产季', value: '8月下旬至10月' },
          { label: '种植面积', value: '会理约2.7万公顷' },
          { label: '来历', value: '相传汉代传入中国' }
        ],
        caveat: '开摘日期年与年之间会差上两个星期，一场冰雹就可能让一季提前结束。面积和产量数字来自2018年。'
      },
      source: { name: 'China Daily · Huili pomegranate harvest, 7 Sep 2018', url: 'https://www.chinadaily.com.cn/a/201809/07/WS5b91bc9da31033b4f4654b2f.html', nameZh: '中国日报 · 会理石榴采收，2018年9月7日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'mid-autumn-mooncakes', kind: 'custom',
      zh: '中秋月饼', pinyin: 'Zhōngqiū yuèbǐng', en: 'Mid-Autumn mooncakes',
      regionZh: '全国 · 广式、苏式、滇式', regionEn: 'Nationwide: Cantonese, Suzhou and Yunnan styles',
      province: 'Nationwide', lat: 23.13, lon: 113.26,
      window: { from: '09-05', to: '09-16' },
      lead: 'One festival, one round cake, and a different recipe in every region.',
      story: [
        'The Mid-Autumn Festival falls on the 15th day of the eighth lunar month, at the full moon. Mooncakes, once offerings to the moon, are shared in slices. Round means reunion.',
        'What is inside depends on where you are. Cantonese mooncakes have a thin embossed crust around lotus seed paste and salted egg yolk. Suzhou\'s are small and flaky, with a sprinkle of black sesame. Yunnan\'s are filled with diced Xuanwei ham, honey and sugar.',
        'Families argue, kindly, about which is the real one.'
      ],
      facts: [
        { label: 'When', value: '15th day of the 8th lunar month (15 September 2027)' },
        { label: 'Styles', value: 'Cantonese, Suzhou, Yunnan and others' },
        { label: 'Meaning', value: 'Roundness for reunion' }
      ],
      caveat: 'The date follows the lunar calendar and falls between early September and early October. The window here is for 2027. Map position marks Guangzhou, for the Cantonese style.',
      mood: { en: 'One round cake, cut in slices, under one round moon.', zh: '一轮月，一块饼，切开来分给一家人。' },
      zhText: {
        lead: '同一个节，同一块圆饼，各地包进去的东西不一样。',
        story: [
          '中秋在农历八月十五，正逢月圆。月饼原本是祭月的供品，供过之后切成小块分着吃。圆，就是团圆。',
          '里面是什么，要看你在哪里。广式皮薄，面上压着花纹，包莲蓉和咸蛋黄；苏式个头小，酥皮一层层，面上撒一点黑芝麻；滇式用宣威火腿切丁，拌上蜂蜜和糖。',
          '哪一种才算「正宗」，每家人都要客客气气地争上一回。'
        ],
        facts: [
          { label: '时间', value: '农历八月十五（2027年为9月15日）' },
          { label: '流派', value: '广式、苏式、滇式等' },
          { label: '寓意', value: '圆，取团圆之意' }
        ],
        caveat: '日期按农历算，落在公历九月上旬到十月上旬之间，这里的时段按2027年标注。地图上的位置是广州，代表广式。'
      },
      source: { name: 'CGTN · mooncakes across China, 29 Sep 2023', url: 'https://news.cgtn.com/news/2023-09-29/From-northern-to-southern-provinces-Mooncakes-across-China-1nuu21HsHh6/index.html', nameZh: '中国国际电视台（CGTN）· 各地月饼，2023年9月29日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'qiantang-tidal-bore', kind: 'place',
      zh: '钱塘江大潮', pinyin: 'Qiántáng Jiāng dàcháo', en: 'Qiantang River tidal bore',
      regionZh: '浙江 · 海宁盐官', regionEn: 'Yanguan, Haining, Zhejiang',
      province: 'Zhejiang', lat: 30.40, lon: 120.54,
      window: { from: '09-15', to: '09-21' },
      lead: 'Three days after the harvest moon, the sea walks up the river in a single line.',
      story: [
        'Where the Qiantang River meets the funnel of Hangzhou Bay, the incoming tide piles up into a wave that travels upstream. It happens all year, but it is strongest in the eighth lunar month, when sun, moon and earth line up.',
        'The traditional day to watch is the 18th of that month, just after the Mid-Autumn Festival. Watching the tide has been a festival custom for centuries. At Yanguan in Haining the bore arrives as one straight white line across the river.',
        'Stay behind the barriers. The wave moves at about 20 km/h and is stronger than it looks; local authorities ask watchers to mind the weather and their own safety.'
      ],
      facts: [
        { label: 'Traditional day', value: '18th day of the 8th lunar month (18 September 2027)' },
        { label: 'Where', value: 'Yanguan, Haining' },
        { label: 'Safety', value: 'Watch only from designated areas' }
      ],
      caveat: 'The date follows the lunar calendar; the window here is for 2027. Height and timing depend on wind, typhoons and river flow, and arrival times are published locally for each day.',
      mood: { en: 'A single white line crosses the river, and the sound arrives first.', zh: '一条白线横江而来，人没看清，声先到了。' },
      zhText: {
        lead: '中秋过后三天，海水排成一条线，逆着江走上来。',
        story: [
          '钱塘江在杭州湾入海，湾口像一只喇叭，涨潮的水越挤越高，堆成一道潮头往上游推。潮一年到头都有，但农历八月最大，那时日、月、地球连成一线。',
          '传统的观潮日是八月十八，紧挨着中秋，观潮作为节令风俗已经有很多个世纪了。苏轼写过：「八月十八潮，壮观天下无。」在海宁盐官，潮来的时候是横贯江面的一条笔直白线，所以叫「一线潮」。',
          '请站在护栏后面。潮头的速度约每小时20公里，力量比看上去大得多；当地每年都提醒观潮的人留意天气和自身安全。'
        ],
        facts: [
          { label: '传统观潮日', value: '农历八月十八（2027年为9月18日）' },
          { label: '去处', value: '海宁盐官' },
          { label: '安全', value: '只在指定区域内观潮' }
        ],
        caveat: '日期按农历算，这里的时段按2027年标注。潮的高度和到达时间受风、台风和江水流量影响，每天的潮时由当地发布。'
      },
      source: { name: 'Hangzhou Municipal Government (ehangzhou.gov.cn, from CGTN) · tidal bore, 20 Sep 2024', url: 'https://www.ehangzhou.gov.cn/2024-09/20/c_290958.htm', nameZh: '杭州市人民政府英文网（ehangzhou.gov.cn，转自CGTN）· 钱塘江大潮，2024年9月20日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'ejina-populus', kind: 'place',
      zh: '额济纳胡杨林', pinyin: 'Éjìnà húyánglín', en: 'Ejina desert poplars',
      regionZh: '内蒙古 · 阿拉善额济纳旗', regionEn: 'Ejina Banner, Alxa, Inner Mongolia',
      province: 'Inner Mongolia', lat: 41.96, lon: 101.07,
      window: { from: '09-28', to: '10-20' },
      lead: 'For about three weeks in October, a forest in the Gobi turns entirely gold.',
      story: [
        'The desert poplar, 胡杨 (húyáng), is one of the few trees that can live in the Gobi, along the last reaches of rivers that end in the sand. Ejina Banner, in the far west of Inner Mongolia, has a forest of them.',
        'As autumn reaches its height the leaves go from green to gold in a short span, against blue sky and pale desert. In 2025 the forest was at its viewing peak around the second week of October.',
        'It is a long way from anywhere, and nearly everyone who goes, goes in the same few weeks.'
      ],
      facts: [
        { label: 'Colour', value: 'About early to mid-October' },
        { label: 'Where', value: 'Ejina Banner, Alxa League' }
      ],
      caveat: 'The colour lasts only two to three weeks and its timing depends on the first cold nights; wind can strip the leaves early. The National Day holiday (1–7 October) is very crowded.',
      mood: { en: 'Gold leaves, blue sky, pale sand: three colours for three weeks.', zh: '戈壁尽头，一林子的金黄只留三个星期。' },
      zhText: {
        lead: '十月里有三个星期左右，戈壁上的一片林子整个变成金色。',
        story: [
          '胡杨是少数能在戈壁上活下来的树，长在那些最后消失于沙漠的河流的尾闾。内蒙古最西头的额济纳旗，有成片的胡杨林。',
          '秋意最浓的时候，叶子在很短的时间里由绿转金，背后是蓝天和浅色的沙。2025年，最佳观赏期在十月的第二个星期前后。',
          '这里离哪儿都很远，而几乎所有去的人，都挑同样那几个星期去。'
        ],
        facts: [
          { label: '叶色', value: '约10月上旬至中旬' },
          { label: '位置', value: '阿拉善盟额济纳旗' }
        ],
        caveat: '金色只有两三个星期，早晚要看头几个冷夜，一场大风就可能提前把叶子吹光。国庆假期（10月1日至7日）人非常多。'
      },
      source: { name: 'China Daily (govt.chinadaily.com.cn) · Ejina poplar forest, 11 Oct 2025', url: 'https://govt.chinadaily.com.cn/s/202510/11/WS68e9fdf0498e36855033621f/populus-euphratica-forest-in-inner-mongolia-mesmerizes-visitors-in-golden-autumn.html', nameZh: '中国日报（govt.chinadaily.com.cn）· 额济纳胡杨林，2025年10月11日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'luochuan-apple', kind: 'food',
      zh: '洛川苹果', pinyin: 'Luòchuān píngguǒ', en: 'Luochuan apples',
      regionZh: '陕西 · 延安洛川', regionEn: 'Luochuan, Yan\'an, Shaanxi',
      province: 'Shaanxi', lat: 35.76, lon: 109.43,
      window: { from: '10-05', to: '11-05' },
      lead: 'The yellow earth of the Loess Plateau grows some of China\'s most familiar apples.',
      story: [
        'Yan\'an is known in China as the revolutionary base of the 1930s and 1940s. Today its name is as likely to appear on a box of apples: the city harvests about 4 million tonnes a year, and Luochuan county is the centre of the trade.',
        'October is harvest time. In the last weeks of the month the villages are picking, sorting and packing.',
        'More than 800,000 farmers in Yan\'an work with apples, and the fruit provides over a quarter of rural incomes there.'
      ],
      facts: [
        { label: 'Harvest', value: 'October' },
        { label: 'Yan\'an output', value: 'About 4 million tonnes a year' },
        { label: 'Where', value: 'Luochuan county and the plateau around Yan\'an' }
      ],
      caveat: 'Early varieties are picked from September and cold storage keeps apples on sale all year; this window is for the main fresh harvest. Figures are from 2022.',
      mood: { en: 'Red apples against yellow earth, picked into crates on the plateau.', zh: '黄土塬上，苹果红得正好。' },
      zhText: {
        lead: '黄土高原的黄土，种出了全国人最熟悉的一种苹果。',
        story: [
          '说起延安，人们先想到的是上世纪三四十年代的革命根据地。如今这个名字同样常常印在苹果箱上：全市每年收约400万吨，洛川县是这门生意的中心。',
          '十月是收获的月份。到下旬那几个星期，村村都在摘果、分拣、装箱。',
          '延安有80多万农民靠苹果吃饭，苹果给当地农村带来了四分之一以上的收入。'
        ],
        facts: [
          { label: '采收', value: '10月' },
          { label: '延安产量', value: '每年约400万吨' },
          { label: '产地', value: '洛川县及延安周边的塬区' }
        ],
        caveat: '早熟品种九月就开摘，冷库又让苹果全年有售；这里标的是鲜果集中采收的时段。数字来自2022年。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · Yan\'an apple harvest, 29 Oct 2022', url: 'https://en.people.cn/n3/2022/1029/c90000-10165062.html', nameZh: '新华社（人民网英文版转载）· 延安苹果丰收，2022年10月29日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'xiangshan-red-leaves', kind: 'place',
      zh: '香山红叶', pinyin: 'Xiāngshān hóngyè', en: 'Red leaves at Fragrant Hills',
      regionZh: '北京 · 香山公园', regionEn: 'Fragrant Hills (Xiangshan) Park, Beijing',
      province: 'Beijing', lat: 39.99, lon: 116.19,
      window: { from: '10-16', to: '11-15' },
      lead: 'Beijing measures its autumn by what percentage of one hillside has turned red.',
      story: [
        'Fragrant Hills, on Beijing\'s western edge, is where the city goes to see autumn. The red comes mostly from the smoke tree, 黄栌 (huánglú), with maples and ash around it.',
        'The park publishes a colour-change rate through the season. In 2026 it stood at about 10% when the red leaf festival opened on 16 October, 20% a week later and 60% on 3 November. Higher, sunnier slopes turn first, so the hill reddens from the top down.',
        'Weekends in late October and early November are the park\'s busiest days of the year. A weekday morning is a different experience.'
      ],
      facts: [
        { label: '2026', value: 'Festival opened 16 October; 60% colour on 3 November' },
        { label: 'Season', value: 'Mid-October to mid-November' },
        { label: 'Main tree', value: 'Smoke tree (黄栌)' }
      ],
      caveat: 'Colour follows the first cold nights and differs by slope and altitude; the park reports the rate as the season goes. Expect traffic controls and heavy crowds at weekends.',
      mood: { en: 'The hill reddens from the top down, a little more each cold night.', zh: '山从顶上红下来，一夜冷似一夜。' },
      zhText: {
        lead: '北京的秋天，是用一面山坡「红了百分之几」来计量的。',
        story: [
          '香山在北京西郊，是全城看秋天的地方。那片红主要来自黄栌，四周还有枫树和白蜡。',
          '公园在整个红叶季都会公布「变色率」。2026年，10月16日红叶节开幕时约为10%，一周后20%，11月3日到了60%。地势高、日照足的坡面先变色，所以山是从上往下红的。',
          '10月下旬到11月上旬的周末，是公园一年里人最多的几天。换一个工作日的早晨去，完全是另一回事。'
        ],
        facts: [
          { label: '2026年', value: '10月16日红叶节开幕；11月3日变色率60%' },
          { label: '时节', value: '10月中旬至11月中旬' },
          { label: '主要树种', value: '黄栌' }
        ],
        caveat: '叶色跟着头几个冷夜走，坡向和海拔不同，红得也有先后；公园会随季节通报变色率。周末有交通管制，人很多。'
      },
      source: { name: 'People\'s Daily · why Xiangshan reddens unevenly, 4 Nov 2026', url: 'https://www.peopleapp.com/column/30053484587-500007770796', nameZh: '人民日报客户端 · 香山红叶为何红得不均匀，2026年11月4日' },
      links: {
        china: null,
        abroad: {
          label: { en: 'Fragrant Hills Park — Beijing Municipal Government visitor guide (official, in English)', zh: '北京市人民政府国际版 · 香山公园游览指南（英文）' },
          url: 'https://english.beijing.gov.cn/specials/parktours/guidevisitors/fragranthillspark/',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        }
      }
    },
    {
      id: 'rongcheng-whooper-swans', kind: 'place',
      zh: '荣成大天鹅', pinyin: 'Róngchéng dà tiān\'é', en: 'Whooper swans at Rongcheng',
      regionZh: '山东 · 威海荣成', regionEn: 'Rongcheng, Weihai, Shandong',
      province: 'Shandong', lat: 37.35, lon: 122.57,
      window: { from: '11-01', to: '03-15' },
      peak: { from: '12-01', to: '02-15' },
      lead: 'Thousands of wild swans spend the winter on a lagoon at the tip of Shandong.',
      story: [
        'Rongcheng sits at the eastern end of the Shandong peninsula, where sheltered lagoons stay open in winter. Whooper swans begin to arrive in mid-October and stay for about five months.',
        'It is one of the largest wintering grounds for the species. In early January 2026 more than 6,000 swans were counted there.',
        'They are wild and protected. Watch from the shore, keep your distance, and leave the feeding to the reserve.'
      ],
      facts: [
        { label: 'Season', value: 'Arrive from mid-October; stay about five months' },
        { label: 'January 2026', value: 'More than 6,000 swans' },
        { label: 'Where', value: 'Coastal lagoons and the nature reserve at Rongcheng' }
      ],
      caveat: 'Arrival and departure follow the weather to the north, and numbers vary by year. The whooper swan is a protected species: do not approach, chase or feed the birds.',
      mood: { en: 'White birds on grey winter water, calling to each other across the lagoon.', zh: '冬天的海湾里，落着几千只白天鹅。' },
      zhText: {
        lead: '山东半岛的尖上，有几千只野生大天鹅在一片潟湖里过冬。',
        story: [
          '荣成在山东半岛的最东端，背风的潟湖冬天不封冻。大天鹅十月中旬开始飞来，一住就是五个月左右。',
          '这里是这个物种最大的越冬地之一。2026年1月初，数到的大天鹅超过6000只。',
          '它们是野生的，也是受保护的。在岸上看，保持距离，喂食的事交给保护区。'
        ],
        facts: [
          { label: '时节', value: '10月中旬起陆续飞抵，停留约五个月' },
          { label: '2026年1月', value: '超过6000只' },
          { label: '去处', value: '荣成沿海潟湖及自然保护区' }
        ],
        caveat: '来去的早晚取决于北方的天气，数量每年不同。大天鹅是保护动物，请勿靠近、追赶或投喂。'
      },
      source: { name: 'China Daily · swans arrive in Rongcheng, 17 Oct 2023', url: 'https://www.chinadaily.com.cn/a/202310/17/WS652e4bc6a31090682a5e906f.html', nameZh: '中国日报 · 大天鹅飞抵荣成，2023年10月17日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'changbai-snow', kind: 'place',
      zh: '长白山雪季', pinyin: 'Chángbái Shān xuějì', en: 'Changbai Mountain snow season',
      regionZh: '吉林 · 白山', regionEn: 'Changbai Mountain, Baishan, Jilin',
      province: 'Jilin', lat: 42.06, lon: 127.50,
      window: { from: '11-15', to: '02-28' },
      lead: 'Winter comes early to the mountain on the Korean border: ski runs open in mid-November.',
      story: [
        'Changbai Mountain, on the border of Jilin province, is among the first places in China where the ski season starts. In 2025 newly opened slopes there took their first skiers on 15 November, with other resorts around Baishan opening in the same days.',
        'A high-speed line from Shenyang now reaches the foot of the mountain, which has brought the snow within a few hours of the big north-eastern cities.',
        'Beyond the resorts there are forests under deep snow and hot springs that steam in the cold.'
      ],
      facts: [
        { label: '2025 opening', value: 'Slopes open from 15 November' },
        { label: 'Where', value: 'Resorts around Changbai Mountain, Baishan' }
      ],
      caveat: 'Opening dates are set by each resort and depend on cold and snowfall; many stay open well beyond February. Temperatures are far below freezing.',
      mood: { en: 'Snow to the eaves, pines bent white, and a hot spring steaming.', zh: '林海压着厚雪，温泉在冷里冒着白气。' },
      zhText: {
        lead: '冬天先到这座边境上的山：十一月中旬，雪道就开了。',
        story: [
          '长白山在吉林省的边境上，是全国最早开始雪季的地方之一。2025年，这里新建的雪道在11月15日迎来第一批滑雪的人，白山周边的其他雪场也在同几天里开板。',
          '从沈阳开来的高铁如今通到了山脚，东北几座大城市到雪场只要几个小时。',
          '雪场之外，还有压着厚雪的森林，和在严寒里冒着热气的温泉。'
        ],
        facts: [
          { label: '2025年开板', value: '11月15日起' },
          { label: '去处', value: '白山市长白山周边各雪场' }
        ],
        caveat: '开板日期由各雪场自己定，要看气温和降雪；不少雪场会开到二月以后。气温远在零度以下。'
      },
      source: { name: 'CGTN · Baishan ski resorts open, 16 Nov 2025', url: 'https://news.cgtn.com/news/2025-11-16/Jilin-s-Baishan-ski-resorts-open-for-winter-season-1Im0vZJKwpO/p.html', nameZh: '中国国际电视台（CGTN）· 白山各滑雪场开板，2025年11月16日' },
      links: {
        china: {
          label: { en: 'Changbai Mountain tourism — administrative committee\'s official site (in Chinese)', zh: '长白山保护开发区管委会官网 · 长白山旅游' },
          url: 'https://www.changbaishan.gov.cn/zbsly/',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        },
        abroad: null
      }
    },
    {
      id: 'yuanyang-rice-terraces', kind: 'place',
      zh: '元阳梯田', pinyin: 'Yuányáng tītián', en: 'Yuanyang rice terraces in water',
      regionZh: '云南 · 红河元阳', regionEn: 'Yuanyang, Honghe, Yunnan',
      province: 'Yunnan', lat: 23.10, lon: 102.78,
      window: { from: '12-01', to: '04-10' },
      lead: 'In winter the Hani terraces hold only water, and the mountain becomes a wall of mirrors.',
      story: [
        'The Hani people have cut rice terraces into the mountains of southern Yunnan for many centuries. After the autumn harvest the fields are kept flooded through the winter, and that is when visitors come.',
        'In early December 2025 the terraces in Yuanyang were reported to have entered their viewing period: thousands of water-filled fields catching the light at sunrise and sunset, often above a sea of cloud.',
        'The mirrors last until the seedlings go in. Transplanting in Yuanyang starts in late April and runs into May, depending on altitude, and the hillsides turn green.'
      ],
      facts: [
        { label: 'Water season', value: 'December to early April' },
        { label: 'Then', value: 'Rice transplanting from late April' },
        { label: 'Where', value: 'Yuanyang county, Honghe prefecture' }
      ],
      caveat: 'Fog can hide the terraces for days, and water levels depend on the year\'s rain. The window is a typical one; the cited report gives the December start, not an end date.',
      mood: { en: 'A mountainside of mirrors, each one holding a piece of dawn.', zh: '一山的水田，每一块都盛着一片天。' },
      zhText: {
        lead: '冬天的哈尼梯田里只有水，整座山成了一面镜子墙。',
        story: [
          '哈尼人在滇南的山上开梯田，已经开了许多个世纪。秋收以后，田里一冬都蓄着水，不让它干，这正是人们来看的时候。',
          '2025年12月初，元阳的梯田据报道进入了观赏期：成千上万块灌满水的田，在日出和日落时接住光，脚下常常是一片云海。',
          '镜子能留到插秧。元阳的插秧从四月下旬开始，按海拔高低陆续插到五月，山坡随之转绿。'
        ],
        facts: [
          { label: '灌水期', value: '12月至次年4月初' },
          { label: '之后', value: '4月下旬起插秧' },
          { label: '位置', value: '红河州元阳县' }
        ],
        caveat: '大雾可能把梯田一遮好几天，水位也要看当年的雨水。这里给的是常年的大致时段；所引报道只说明了十二月进入观赏期，没有给出结束日期。'
      },
      source: { name: 'China Daily · Hani terraces enter viewing period, 4 Dec 2025', url: 'https://www.chinadaily.com.cn/a/202512/04/WS69311f76a310d6866eb2ce05.html', nameZh: '中国日报 · 哈尼梯田进入观赏期，2025年12月4日' },
      links: {
        china: null,
        abroad: {
          label: { en: 'FAO — Hani Rice Terraces, a Globally Important Agricultural Heritage System', zh: '联合国粮农组织 · 全球重要农业文化遗产：哈尼稻作梯田（英文）' },
          url: 'https://www.fao.org/giahs/giahs-around-the-world/china-hani-rice-terraces/en',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        }
      }
    },
    {
      id: 'cantonese-lap-mei', kind: 'food',
      zh: '广式腊味', pinyin: 'Guǎngshì làwèi', en: 'Cantonese cured meats',
      regionZh: '广东 · 中山黄圃', regionEn: 'Huangpu, Zhongshan, Guangdong',
      province: 'Guangdong', lat: 22.72, lon: 113.35,
      window: { from: '12-01', to: '02-05' },
      lead: 'When the dry north wind arrives, Guangdong hangs its sausages out.',
      story: [
        'Lap mei (腊味) are the cured meats of Guangdong: sweet-savoury pork sausage, liver sausage, cured belly and duck. Huangpu town in Zhongshan has made them for nearly 140 years and now produces more than 200,000 tonnes a year.',
        'The busiest weeks are those before the Spring Festival, when workshops run long hours and cured meats are packed as New Year gifts.',
        'The Cantonese say 秋风起，食腊味: when the autumn wind rises, eat cured meat. The classic use is clay-pot rice, the sausage steamed on top so its fat runs into the grains.'
      ],
      facts: [
        { label: 'Busiest', value: 'The weeks before Spring Festival (6 February 2027)' },
        { label: 'Huangpu', value: 'Nearly 140 years of curing; over 200,000 tonnes a year' },
        { label: 'Eat it as', value: 'Clay-pot rice (煲仔饭)' }
      ],
      caveat: 'Factory-made cured meat is sold all year; the season is a matter of cool, dry weather and New Year demand. Spring Festival moves each year.',
      mood: { en: 'Sausages strung in the dry north wind, reddening day by day.', zh: '北风一干，竹竿上挂起一排排腊肠。' },
      zhText: {
        lead: '干爽的北风一到，广东就把腊肠挂出来了。',
        story: [
          '广式腊味有咸甜口的腊肠、膶肠、腊肉和腊鸭。中山黄圃镇做腊味已近140年，如今年产超过20万吨。',
          '最忙的是春节前那几个星期：作坊加班加点，腊味装盒，当作年货送人。',
          '广东人说「秋风起，食腊味」。最经典的吃法是煲仔饭，腊肠铺在饭面上蒸，油一点点渗进米里。'
        ],
        facts: [
          { label: '最忙', value: '春节前的几个星期（2027年春节为2月6日）' },
          { label: '黄圃', value: '近140年历史；年产超过20万吨' },
          { label: '吃法', value: '煲仔饭' }
        ],
        caveat: '工厂生产的腊味全年有售；所谓时令，一半是天气凉爽干燥，一半是过年的需求。春节每年日期不同。'
      },
      source: { name: 'Zhongshan Daily (en.zsnews.cn) · Huangpu cured meat, 17 Jan 2025', url: 'https://en.zsnews.cn/News/content/376/42585.html', nameZh: '中山日报英文网（en.zsnews.cn）· 黄圃腊味，2025年1月17日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'dongzhi-dumplings-tangyuan', kind: 'custom',
      zh: '冬至 · 饺子与汤圆', pinyin: 'Dōngzhì · jiǎozi yǔ tāngyuán', en: 'Winter Solstice: dumplings or tangyuan',
      regionZh: '全国 · 北方饺子，南方汤圆', regionEn: 'Nationwide: dumplings in the north, tangyuan in the south',
      province: 'Nationwide', lat: 34.26, lon: 108.94,
      window: { from: '12-18', to: '12-23' },
      lead: 'On the shortest day, what is in your bowl says which half of China you are from.',
      story: [
        'Dongzhi, the Winter Solstice, is the shortest day of the year. In farming life it marked the start of deep winter and a rest from the fields, and for many families it is still a day to eat together.',
        'North of the country\'s middle, the meal is dumplings. In the south it is tangyuan: round glutinous rice balls in sweet soup, whose name sounds like the word for reunion.',
        'Schools and neighbourhoods often spend the days before it wrapping dumplings together.'
      ],
      facts: [
        { label: 'When', value: '21–23 December (22 December in 2026)' },
        { label: 'North', value: 'Dumplings (饺子)' },
        { label: 'South', value: 'Tangyuan (汤圆)' }
      ],
      caveat: 'Customs differ by region and family, and the north–south line is a generalisation. Dongzhi is not a public holiday on the mainland. Map position is nominal.',
      mood: { en: 'The longest night; a pot on the boil and everyone at the table.', zh: '一年里最长的夜，锅里的水开了。' },
      zhText: {
        lead: '白昼最短的这一天，碗里是什么，大致说明你是哪一半中国的人。',
        story: [
          '冬至是一年里白昼最短的一天，「数九」也从这天数起。在农事里，它意味着进入深冬、田里歇工；对很多人家来说，至今仍是要坐到一起吃顿饭的日子，所以有「冬至大如年」的说法。',
          '往北，这顿饭是饺子。往南是汤圆：糯米搓的圆子煮在甜汤里，「圆」字连着「团圆」。',
          '冬至前几天，学校和社区常常凑在一起包饺子。'
        ],
        facts: [
          { label: '时间', value: '12月21日至23日之间（2026年为12月22日）' },
          { label: '北方', value: '饺子' },
          { label: '南方', value: '汤圆' }
        ],
        caveat: '各地各家的习惯不同，「北饺子、南汤圆」只是一个大概的说法。冬至在大陆不是法定假日。地图上的位置仅为示意。'
      },
      source: { name: 'Xinhua via People\'s Daily Online · Winter Solstice customs, 19 Dec 2025', url: 'https://en.people.cn/n3/2025/1219/c90000-20404317.html', nameZh: '新华社（人民网英文版转载）· 冬至习俗，2025年12月19日' },
      links: {
        china: {
          label: { en: 'China Intangible Cultural Heritage Network — the Twenty-Four Solar Terms (in Chinese)', zh: '中国非物质文化遗产网 · 二十四节气' },
          url: 'https://www.ihchina.cn/directory_details/12084',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        },
        abroad: {
          label: { en: 'UNESCO — The Twenty-Four Solar Terms, inscribed 2016', zh: '联合国教科文组织 · 二十四节气（英文）' },
          url: 'https://ich.unesco.org/en/RL/the-twenty-four-solar-terms-knowledge-in-china-of-time-and-practices-developed-through-observation-of-the-suns-annual-motion-00647',
          disclosure: { en: 'Official site. Not a partner link — we earn nothing from it.', zh: '官方页面，非合作链接，我们不从中获利。' },
          partner: false
        }
      }
    },
    {
      id: 'chagan-lake-winter-fishing', kind: 'place',
      zh: '查干湖冬捕', pinyin: 'Chágān Hú dōngbǔ', en: 'Chagan Lake winter fishing',
      regionZh: '吉林 · 松原查干湖', regionEn: 'Chagan Lake, Songyuan, Jilin',
      province: 'Jilin', lat: 45.25, lon: 124.28,
      window: { from: '12-28', to: '03-05' },
      lead: 'On a frozen lake in Jilin, a net is hauled from under the ice as it has been for generations.',
      story: [
        'Chagan Lake freezes hard enough in winter to carry horses and trucks. Fishermen cut holes in the ice, pass a very long net beneath it and haul it out full of fish.',
        'The season opens with a ceremony: lamas dance, the head fisherman chants, and the first fish is auctioned. The 24th winter fishing festival opened on 8 January 2026 and ran until early March; the year before it opened on 28 December.',
        'It is as cold as it sounds, and people come by the tens of thousands to stand on the ice and watch.'
      ],
      facts: [
        { label: 'Last season', value: 'Festival opened 8 January 2026, to early March' },
        { label: 'Typical opening', value: 'Late December or early January' },
        { label: 'Where', value: 'Chagan Lake, Songyuan' }
      ],
      caveat: 'The opening date is announced each year and depends on ice thickness. Dress for extreme cold and stay within marked areas on the ice.',
      mood: { en: 'A net rises through a hole in the ice, alive with silver.', zh: '冰面凿开，一网银亮的鱼腾出水来。' },
      zhText: {
        lead: '在吉林一片封冻的湖上，网从冰下拉出来，一代代人都是这么捕的。',
        story: [
          '查干湖冬天冻得足够结实，冰面上走得了马，也开得了卡车。渔工在冰上凿出一个个冰眼，把一张很长的大网从冰下穿过去，再满满地拉上来。',
          '冬捕以一场仪式开场：喇嘛跳舞，鱼把头诵祭词，头鱼当场拍卖。第24届冬捕节于2026年1月8日开幕，持续到3月初；再前一年的开幕日是12月28日。',
          '冷是真的冷，可每年还是有几万人站到冰面上来看。'
        ],
        facts: [
          { label: '上一季', value: '2026年1月8日开幕，至3月初' },
          { label: '常年开幕', value: '12月下旬或1月上旬' },
          { label: '位置', value: '松原查干湖' }
        ],
        caveat: '开幕日期每年公布，取决于冰层厚度。请按极寒天气着装，在冰面上不要走出划定的区域。'
      },
      source: { name: 'China Daily · Chagan Lake winter fishing festival, 8 Jan 2026', url: 'https://www.chinadaily.com.cn/a/202601/08/WS695fb3fda310d6866eb32bd6.html', nameZh: '中国日报 · 查干湖冬捕节，2026年1月8日' },
      links: { china: null, abroad: null }
    },
    {
      id: 'laba-congee', kind: 'custom',
      zh: '腊八粥', pinyin: 'Làbā zhōu', en: 'Laba congee',
      regionZh: '北京 · 雍和宫', regionEn: 'Yonghegong (Lama Temple), Beijing',
      province: 'Beijing', lat: 39.95, lon: 116.42,
      window: { from: '01-10', to: '01-16' },
      lead: 'A bowl of porridge with eight things in it starts the countdown to New Year.',
      story: [
        'Laba is the eighth day of the twelfth lunar month, and the first sign that the year is ending. The food of the day is a thick porridge of at least eight ingredients: glutinous rice, red beans, millet, dates, chestnuts, nuts.',
        'In Beijing, temples give it away. The queue at Yonghegong, the Lama Temple, forms early; the Qing court made the temple\'s porridge ceremony an imperial ritual under the Yongzheng emperor.',
        'The recipe changes as you travel: thick and hearty in the north, served with vinegar-pickled Laba garlic; lighter and sweeter in Jiangnan; with lamb in the north-west.'
      ],
      facts: [
        { label: 'When', value: '8th day of the 12th lunar month (15 January 2027)' },
        { label: 'In the bowl', value: 'Eight or more grains, beans, nuts and dried fruit' },
        { label: 'Where', value: 'Homes everywhere; temples such as Yonghegong' }
      ],
      caveat: 'The date follows the lunar calendar and falls in January or late December; the window here is for 2027. Temple distributions are announced each year and may need a booking.',
      mood: { en: 'Eight things in one pot, simmering while the year runs out.', zh: '一锅八样，慢慢熬，年就近了。' },
      zhText: {
        lead: '一碗放了八样东西的粥，从这天起开始数着日子过年。',
        story: [
          '腊八是农历十二月初八，是一年将尽的头一个信号。这天吃的是一锅稠粥，至少八样料：糯米、红豆、小米、红枣、栗子、各种果仁。',
          '在北京，寺庙会舍粥。雍和宫门前的队一早就排起来；清代雍正年间，朝廷把这里的熬粥定为一项皇家仪式。',
          '粥的做法一路走一路变：北方熬得稠而实在，配醋泡的腊八蒜；江南的清淡些、甜些；到了西北，粥里会放羊肉。'
        ],
        facts: [
          { label: '时间', value: '农历十二月初八（2027年为1月15日）' },
          { label: '碗里', value: '八样以上的米、豆、果仁和干果' },
          { label: '去处', value: '家家户户；雍和宫等寺庙' }
        ],
        caveat: '日期按农历算，落在公历一月或十二月下旬，这里的时段按2027年标注。寺庙舍粥每年另行公告，可能需要预约。'
      },
      source: { name: 'China Daily · Laba porridge, 26 Jan 2026', url: 'https://www.chinadaily.com.cn/a/202601/26/WS69769f1ca310d6866eb35a07.html', nameZh: '中国日报 · 腊八粥，2026年1月26日' },
      links: { china: null, abroad: null }
    }
  ]
};
