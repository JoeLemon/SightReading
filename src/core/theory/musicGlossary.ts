/**
 * 面向零基础用户的音乐知识词条。
 *
 * 每个词条都用大白话解释「这是什么、为什么练、怎么练」，配合界面上的
 * 「i」图标弹出。内容只描述通用乐理常识与应用用法，不含业务状态，
 * 因此保持纯数据、可被任意组件与测试复用。
 */

/** 一个知识词条。 */
export interface GlossaryTopic {
  /** 稳定 id，同时也是 `MusicInfo` 的 topic 参数。 */
  id: string;
  /** 弹层标题。 */
  title: string;
  /** 一句话副标题，说明这个知识点练的是什么。 */
  subtitle?: string;
  /** 首段：这是什么。 */
  summary: string;
  /** 要点列表，每条一句话。 */
  bullets: string[];
  /** 举例，可选。 */
  example?: string;
  /** 给你的小建议，可选。 */
  tip?: string;
}

const TOPICS: readonly GlossaryTopic[] = [
  {
    id: 'sight-reading',
    title: '什么是视奏（认谱）？',
    subtitle: '看到音符，立刻知道它是哪个音、弹在哪里',
    summary:
      '视奏就是「眼睛看到谱子，手马上弹出正确的音」。它不靠背曲子，而是把五线谱上的位置和琴键上的位置建立条件反射。',
    bullets: [
      '先认音高：音符在五线谱上越高，琴键越靠右。',
      '再认节奏：符干、符尾、符头决定这个音弹多久。',
      '最后练反应速度：看到就弹，不回头数格子。',
      '每天 10 分钟，比一次练 1 小时有效得多。',
    ],
    tip: '新手先只做「单音」模块，认准 C 到 G 五个音，稳了再加范围。',
  },
  {
    id: 'staff',
    title: '五线谱怎么看？',
    subtitle: '五条线、四个间，位置越高音越高',
    summary:
      '五线谱由 5 条平行线组成，线与线之间叫「间」。音符画得越高，音就越高；画在线上还是间里，代表不同的音。',
    bullets: [
      '高音谱号（𝄞）多用于右手、较高的音。',
      '低音谱号（𝄢）多用于左手、较低的音。',
      '谱号后面那串升降记号是调号，告诉你哪些音要升或降。',
      '音符左边的小圆点是加线，用来记录超出五线的音。',
    ],
    example: '高音谱号下，下加一线是中央 C（C4），第一间是 F4。',
    tip: '不用一次背全谱，先记住自己常练的那几个位置。',
  },
  {
    id: 'note-names',
    title: '音名与唱名',
    subtitle: 'C D E F G A B = do re mi fa sol la si',
    summary:
      '音乐里只有 7 个基本音名：C、D、E、F、G、A、B。它们循环重复，加上数字表示高低，比如 C4 比 C5 低一个八度。',
    bullets: [
      '音名：C D E F G A B（固定不变，写谱用）。',
      '唱名：do re mi fa sol la si（唱的时候用）。',
      '数字是八度编号，数字越大音越高。',
      '# 是升号（升半音），b 是降号（降半音）。',
    ],
    example: 'C4 就是钢琴中间的「中央 C」，往右一个八度是 C5。',
  },
  {
    id: 'note-values',
    title: '音符时值',
    subtitle: '这个音要弹多久',
    summary:
      '符头是空心还是实心、有没有符干、符尾有几条，决定这个音持续多久。',
    bullets: [
      '全音符：一个空心符头，四拍。',
      '二分音符：空心符头加符干，两拍。',
      '四分音符：实心符头加符干，一拍。',
      '八分音符：带一条符尾，半拍。',
      '附点表示延长一半，比如附点四分音符 = 一拍半。',
    ],
    tip: '练习时先用脚打拍子，把「拍」稳住，比弹对音更重要。',
  },
  {
    id: 'interval',
    title: '什么是音程？',
    subtitle: '两个音之间的距离',
    summary:
      '音程就是两个音之间的「距离」。数度数看两个音跨了几条线几个间，性质（大、小、纯、增、减）看中间隔了几个半音。',
    bullets: [
      '度数：从第一个音数到第二个音，共几个音就是几度。',
      '大三度听起来明亮，小三度听起来柔和。',
      '纯一度到纯八度是最和谐的一类。',
      '增、减音程会带来紧张、想解决的听感。',
    ],
    example: 'C 到 E 是大三度（隔 4 个半音），C 到 Eb 是小三度（隔 3 个半音）。',
    tip: '先听「大/小」的区别，再听具体度数，比一上来就背数字容易。',
  },
  {
    id: 'chord',
    title: '什么是和弦？',
    subtitle: '三个或更多音一起响',
    summary:
      '和弦是几个音同时发声。最常见的是三和弦：根音 + 三音 + 五音，按三度关系叠起来。',
    bullets: [
      '大三和弦：根音 + 大三度 + 纯五度，听感明亮。',
      '小三和弦：根音 + 小三度 + 纯五度，听感柔和偏暗。',
      '七和弦在三和弦上再加一个七音，色彩更丰富。',
      '转位是把最低音换成别的和弦音，和弦本身不变。',
    ],
    example: 'C 大三和弦 = C + E + G；C 小三和弦 = C + Eb + G。',
    tip: '先记住大三和弦和小三和弦的「明暗」差别，四个音的和弦可以晚点再练。',
  },
  {
    id: 'progression',
    title: '和声进行与罗马数字',
    subtitle: '和弦按什么顺序走',
    summary:
      '把和弦按一定顺序连起来就是和声进行。罗马数字表示「第几级和弦」，大写是 major，小写是 minor。',
    bullets: [
      'I 是主和弦，最稳定。',
      'V 是属和弦，最想回到 I。',
      'IV 是下属和弦，起过渡作用。',
      'I–IV–V–I 是流行歌里最常见的走法之一。',
    ],
    example: 'C 大调里，I = C 和弦，IV = F 和弦，V = G 和弦。',
  },
  {
    id: 'playback',
    title: '旋律回放怎么练？',
    subtitle: '先听，再弹回去',
    summary:
      '系统先播一段旋律，你听完在琴键上重复出来。练的是「听到音高 → 找到琴键」的反应链条。',
    bullets: [
      '第一遍只听，别急着弹。',
      '先定位第一个音，再顺着方向找后面几个。',
      '可以先跟着哼，哼对了再上手。',
      '错的音会标红，回头听一遍找差别。',
    ],
    tip: '听不清就先练「单音」模块，把每个音的位置记住。',
  },
  {
    id: 'symbols',
    title: '音乐表情记号',
    subtitle: '力度、速度与演奏法',
    summary:
      '谱子上的字母和符号大多是在说「弹多响、怎么弹」，而不是音高。',
    bullets: [
      'p（piano）= 弱，f（forte）= 强，m 开头是中等。',
      'cresc.（渐强）声音慢慢变大，dim.（渐弱）慢慢变小。',
      'sfz / fz 表示这个音要特别强调。',
      '装饰音记号让音更快地「绕」一下。',
    ],
    example: 'pp 很弱、p 弱、mp 中弱、mf 中强、f 强、ff 很强。',
  },
  {
    id: 'input-modes',
    title: '两种答题方式',
    subtitle: '键盘弹奏 / 点选项',
    summary:
      '同一个练习可以用两种方式作答，随时在页面顶部切换。',
    bullets: [
      '「键盘」模式：直接弹钢琴或连 MIDI 键盘，最接近真实视奏。',
      '「选项」模式：从几个答案里点，适合还没练熟键盘的新手。',
      '两个模式共用同一套题库，成绩会一起统计。',
    ],
    tip: '刚开始用选项模式认音，认准了再切回键盘模式练手速。',
  },
  {
    id: 'keyboard-map',
    title: '琴键与音高对照',
    subtitle: '黑白键怎么对应音名',
    summary:
      '白键是 C D E F G A B 循环排列，黑键是两个一组、三个一组夹在白键之间。',
    bullets: [
      '每组两个黑键左边的白键是 C。',
      'C 到下一个 C 之间距离叫一个八度。',
      '黑键音名带 # 或 b，比如 C# 就是 C 右边那个黑键。',
      '钢琴最中间的那个 C，就是「中央 C」。',
    ],
  },
  {
    id: 'practice-plan',
    title: '零基础怎么安排练习',
    subtitle: '一条能走通的路线',
    summary:
      '先认音，再认记号，然后音程、和弦，最后跟旋律。每一步都别求快，求「不用想就能答对」。',
    bullets: [
      '第 1 周：单音，只练 C–G，用选项模式。',
      '第 2 周：加 A、B 和低音区，切键盘模式。',
      '第 3 周：音乐表情记号（p / f / 渐强渐弱）。',
      '第 4 周：音程（先只在 C 大调内）。',
      '之后：和弦、和声进行、旋律回放。',
    ],
    tip: '每天练一点，正确率稳定在 80% 以上再加新内容。',
  },
];

/** id → 词条。 */
export const GLOSSARY: ReadonlyMap<string, GlossaryTopic> = new Map(
  TOPICS.map((topic) => [topic.id, topic]),
);

/** 全部词条（按展示顺序）。 */
export const GLOSSARY_TOPICS: readonly GlossaryTopic[] = TOPICS;

/** 按 id 取词条，找不到返回 undefined（调用方据此决定是否渲染图标）。 */
export function getGlossaryTopic(id: string): GlossaryTopic | undefined {
  return GLOSSARY.get(id);
}

/** 模块 id → 知识词条 id，供练习页头部的「i」图标直接使用。 */
export const MODULE_TOPIC: Readonly<Record<string, string>> = {
  notes: 'staff',
  symbols: 'symbols',
  theory: 'interval',
  chords: 'chord',
  patterns: 'progression',
  playback: 'playback',
};
