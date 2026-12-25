// 実績（GD 188・194・239・245 章）。足すときは ACHIEVEMENTS に 1 件足す。新しい種類の条件は core/achievements.js の CONDITIONS にも足す。
import { COLOR } from "@kit/styles";
import { SAVE_KEYS } from "./save-keys.js";
import { NO_JOIN_TEXT } from "./no-join.js";
import { FLOORS, LEVEL, RECRUIT } from "./rules.js";
import { RETURNED_ALLY_TEXT } from "./strings.ja.js";

/**
 * @typedef {object} Achievement
 * @property {string} id 保存に入る識別子（変えない）
 * @property {string} name 表示名
 * @property {string} note 達成したあとに出す説明
 * @property {string} condition まだのときに出す条件（ごほうびは書かない）
 * @property {string} brief 一覧の行に出す短い条件（全文は condition）
 * @property {"recruited" | "firstGuard" | "secondFloor" | "fullParty" | "allySupport" | "shinyMet" | "nushiMet" | "lordMet" | "shinyAlly" | "nushiAlly" | "epicItem" | "lastFloor" | "bigHit" | "critStreak" | "lordAlly" | "declined" | "clear" | "topAlly" | "topTeam" | "nushi" | "fuse" | "heroMax" | "allyMax" | "partyClear" | "soloClear" | "bossKinds"} when 達成条件の種類
 * @property {"god"} [tier] とくに難しい実績の段階。名前の横に印（ACHIEVEMENT_TEXT.tiers）を出す。なければ普通の実績
 * @property {number} [goal] when が fuse なら合成値、bossKinds なら大ボスの撃破種類数
 * @property {import("./dungeons.js").DungeonId} [unlocks] 達成すると選べるようになるダンジョン
 * @property {number} [departSlots] 達成すると、出発時にストックから連れて行ける数（ないうちは EXPEDITIONS.departSlots）
 * @property {number} [allyRate] 達成すると、仲間全員の攻撃・防御に掛かる倍率
 * @property {number} [fuseUp] 達成すると、合成 1 回で上がる合成値に足す数（上限は data/fuse.js の FUSE.max のまま）
 * @property {number} [stockLevel] 達成すると、ストックから連れて行く仲間が始まる Lv（ないうちは EXPEDITIONS.startLevel）
 * @property {string} [heroTitle] 主人公の名前に付く称号（選んでいなければ、達成したもののうち定義順で最後の称号を表示。GD 221 章）
 * @property {true} [feature] 解放するのが機能（称号があっても「機能解放」と出す）
 * @property {Readonly<{ name: string, brief: string }>} [passive] ON / OFF できる効果の名前と短い説明（GD 239 章）。数字は上の項目（allyRate など）から作る
 * @property {string} [featureName] 解放する機能の短い名前（feature のとき。なければ一覧の行にも reward の文を出す）
 * @property {string} [allyTitle] 仲間に付く称号
 * @property {string} [reward] 解放内容の文（なければ上の項目から作る。称号があれば、そのあとに足す）
 * @property {string} log 達成したときのログ
 */

/** 実績「至高の相棒」の条件になる個体値ランク */
export const TOP_ALLY_RANK = "SS";

/** 実績「至高の相棒」で身につく仲間の極意: 仲間全員の攻撃・防御の倍率 */
const ALLY_MASTERY_RATE = 1.1;

/** 実績「ぬし使い」の条件になる、仲間にしたぬしの累計（冒険をまたいで数える） */
export const NUSHI_GOAL = 3;

/** 実績「ひとりが好き」の id と、条件になる、申し出を断った累計（冒険をまたいで数える。GD 258 章） */
export const LONER_ID = "loner";
export const DECLINE_GOAL = 10;

/** 合成の実績の条件になる、仲間の合成値（first はじめての合成、master 極みの合成、expert 合成の達人、peak 合成の頂。peak の仲間は名前が金色になる） */
export const FUSE_GOALS = Object.freeze({ first: 1, master: 30, expert: 50, peak: 99 });

/** 実績「渾身の一撃」の条件になる、1 発で敵に与えるダメージ（画面に出る数字） */
export const BIG_HIT = 500;

/** 実績「会心の嵐」の条件になる、主人公の会心が続いた数 */
export const CRIT_STREAK = 5;

/** 実績「合成の頂」で、合成値が最大の仲間に付く称号 */
const PEAK_TITLE = "頂";

/** 実績「育ての親」のあと、ストックの仲間が始まる Lv */
const RAISED_START = 3;

/** 実績「隊列の指揮者」の条件になる、クリア時の同行者数 */
export const PARTY_CLEAR_SIZE = 3;
export const ALLY_ORDER_ID = "partyLeader";
const ALLY_ORDER_NAME = "隊列の指揮者";

/** 大ボスの撃破種類数で達成する実績の条件 @param {number} goal */
const bossKinds = (goal) => ({ condition: `大ボスを${goal}種類倒す`, brief: `大ボスを${goal}種類倒す`, when: /** @type {const} */ ("bossKinds"), goal });

/** 仲間の順番変更に使う文言 */
export const ALLY_ORDER_TEXT = Object.freeze({
  button: "順番",
  enemy: "敵が見えている間は順番を変更できない",
  alone: "仲間が2人以上いると順番を変更できる",
  label: "仲間の順番を変更",
  cancel: "やめる",
  cancelLabel: "順番を変えずにやめる",
  /** 並べる間の案内（GD 248 章） @param {number} n */
  guide: (n) => `${n}番目にする仲間を押す`,
  /** 番号の付いたカードの読み上げ @param {number} n @param {string} name */
  cardLabel: (n, name) => `${n}番目 ${name}`,
});

/** @type {readonly Readonly<Achievement>[]} */
export const ACHIEVEMENTS = Object.freeze([
  Object.freeze({
    id: "firstRecruit", name: "はじめての仲間", note: "冒険で最初の仲間を迎えた証。", condition: "冒険中にモンスターを1体仲間にする", brief: "モンスターを1体仲間にする", when: "recruited", heroTitle: "見習いテイマー",
    log: "実績『はじめての仲間』を達成！ 称号『見習いテイマー』を獲得した",
  }),
  Object.freeze({
    id: "firstGuard", name: "封印を解く者", note: "中ボスを倒して、1階の階段の封印を解いた証。", condition: "1階の中ボスを倒す", brief: "1階の中ボスを倒す", when: "firstGuard", heroTitle: "封印を解く者",
    log: "実績『封印を解く者』を達成！ 称号『封印を解く者』を獲得した",
  }),
  Object.freeze({
    id: "secondFloor", name: "その先へ", note: "階段を降りて、初めて2階に足を踏み入れた証。", condition: "2階に着く", brief: "2階に着く", when: "secondFloor", heroTitle: "探索者",
    log: "実績『その先へ』を達成！ 称号『探索者』を獲得した",
  }),
  Object.freeze({
    id: "fullParty", name: "小さなパレード", note: "3体の仲間が同時にそろった証。", condition: `連れている仲間が${RECRUIT.maxAllies}体そろう（ストックから連れてきた仲間も含む）`, brief: `仲間が${RECRUIT.maxAllies}体そろう`, when: "fullParty", heroTitle: "小さな隊長", feature: true, featureName: "クラス",
    reward: "クラスが解放された（仲間の役割を選べる）",
    log: "実績『小さなパレード』を達成！ クラスが解放された。称号『小さな隊長』を獲得した",
  }),
  Object.freeze({
    id: "allySupport", name: "息を合わせて", note: "前にいる味方と並び、後ろの仲間が援護した証。", condition: "仲間が前にいる味方越しに援護攻撃をする", brief: "仲間が味方越しに援護する", when: "allySupport", heroTitle: "息ぴったり",
    log: "実績『息を合わせて』を達成！ 称号『息ぴったり』を獲得した",
  }),
  Object.freeze({
    id: "firstFuse", name: "はじめての合成", note: "仲間の力を、はじめてひとつに合わせた証。", condition: "合成を1回する", brief: "合成を1回する", when: "fuse", goal: FUSE_GOALS.first, heroTitle: "見習い合成師",
    log: "実績『はじめての合成』を達成！ 称号『見習い合成師』を獲得した",
  }),
  Object.freeze({
    id: "shinyMet", name: "色違いとの遭遇", note: "めったに見られない色のモンスターに気づいた証。", condition: "色違いのモンスターを見つける", brief: "色違いのモンスターを見つける", when: "shinyMet", heroTitle: "幸運の目",
    log: "実績『色違いとの遭遇』を達成！ 称号『幸運の目』を獲得した",
  }),
  Object.freeze({
    id: "nushiMet", name: "ぬしとの遭遇", note: "群れを率いる大きな影と向き合った証。", condition: "ぬしに出会う", brief: "ぬしに出会う", when: "nushiMet", heroTitle: "ぬしを見た者",
    log: "実績『ぬしとの遭遇』を達成！ 称号『ぬしを見た者』を獲得した",
  }),
  Object.freeze({
    id: "lordMet", name: "眠れる主との遭遇", note: "住みかで眠る主の前に立った証。", condition: "ぬし専用モンスターに出会う", brief: "ぬし専用モンスターに出会う", when: "lordMet", heroTitle: "眠りを破る者",
    log: "実績『眠れる主との遭遇』を達成！ 称号『眠りを破る者』を獲得した",
  }),
  Object.freeze({
    id: "shinyAlly", name: "色違いの仲間", note: "めずらしい色の仲間を隊に迎えた証。", condition: "色違いのモンスターを仲間にする", brief: "色違いのモンスターを仲間にする", when: "shinyAlly", heroTitle: "彩りの友",
    log: "実績『色違いの仲間』を達成！ 称号『彩りの友』を獲得した",
  }),
  Object.freeze({
    id: "nushiAlly", name: "ぬしの仲間", note: "ぬしに認められ、ともに歩き始めた証。", condition: "ぬしを仲間にする", brief: "ぬしを仲間にする", when: "nushiAlly", heroTitle: "ぬしの友",
    log: "実績『ぬしの仲間』を達成！ 称号『ぬしの友』を獲得した",
  }),
  Object.freeze({
    id: "epicItem", name: "赤く輝く宝", note: "赤い光を放つ宝をその手につかんだ証。", condition: "エピックのアイテムを手に入れる", brief: "エピックのアイテムを手に入れる", when: "epicItem", heroTitle: "秘宝ハンター",
    log: "実績『赤く輝く宝』を達成！ 称号『秘宝ハンター』を獲得した",
  }),
  Object.freeze({
    id: "lastFloor", name: "最深部へ", note: "王の待つ、いちばん深い階に足を踏み入れた証。", condition: `${FLOORS.last}階に着く`, brief: `${FLOORS.last}階に着く`, when: "lastFloor", heroTitle: "深層の探索者",
    log: "実績『最深部へ』を達成！ 称号『深層の探索者』を獲得した",
  }),
  Object.freeze({
    id: "bigHit", name: "渾身の一撃", note: "たった一発で、とてつもない傷を負わせた証。", condition: `1発で${BIG_HIT}以上のダメージを与える（仲間の攻撃も数える）`, brief: `1発で${BIG_HIT}以上のダメージ`, when: "bigHit", heroTitle: "剛腕",
    log: "実績『渾身の一撃』を達成！ 称号『剛腕』を獲得した",
  }),
  Object.freeze({
    id: "critStreak", name: "会心の嵐", note: "会心の手ごたえを、途切れさせずに重ねた証。", condition: `主人公の攻撃が${CRIT_STREAK}発続けて会心になる`, brief: `主人公の会心が${CRIT_STREAK}発続く`, when: "critStreak", heroTitle: "会心の達人",
    log: "実績『会心の嵐』を達成！ 称号『会心の達人』を獲得した",
  }),
  Object.freeze({
    id: "lordAlly", name: "主に選ばれし者", note: "眠れる主に選ばれ、ともに住みかを出た証。", condition: "ぬし専用モンスターを仲間にする", brief: "ぬし専用モンスターを仲間にする", when: "lordAlly", heroTitle: "主の盟友",
    log: "実績『主に選ばれし者』を達成！ 称号『主の盟友』を獲得した",
  }),
  Object.freeze({
    id: LONER_ID, name: "ひとりが好き", note: "差しのべられた手を、何度もそっと断った証。", condition: `仲間になりたがる敵を累計${DECLINE_GOAL}回断る`, brief: `仲間になりたがる敵を累計${DECLINE_GOAL}回断る`, when: "declined", feature: true,
    reward: NO_JOIN_TEXT.reward, log: `実績『ひとりが好き』を達成！ ${NO_JOIN_TEXT.reward}`,
  }),
  Object.freeze({
    id: "firstClear", name: "初踏破", note: "はじめてダンジョンを踏破した証。", condition: "ダンジョンをクリアする", brief: "ダンジョンをクリアする", when: "clear", unlocks: "hard",
    log: "実績『初踏破』を達成！ 強敵ダンジョンが解放された",
  }),
  Object.freeze({
    id: "topAlly", name: "至高の相棒", note: "個体値ランク SS の仲間とめぐり会った証。", condition: "仲間の個体値ランクが SS になる", brief: `仲間が ${TOP_ALLY_RANK} ランクになる`, when: "topAlly", allyRate: ALLY_MASTERY_RATE, passive: Object.freeze({ name: "仲間の極意", brief: "仲間全員の攻撃・防御" }),
    reward: `仲間の極意（仲間全員の攻撃・防御が ${ALLY_MASTERY_RATE} 倍）`,
    log: "実績『至高の相棒』を達成！ 仲間の極意を身につけた",
  }),
  Object.freeze({
    id: "topTeam", name: "至高の絆", note: "個体値ランク SS の仲間だけで隊を組んだ証。", condition: `冒険中、仲間${RECRUIT.maxAllies}体が同時に個体値ランク SS になる`, brief: `仲間${RECRUIT.maxAllies}体が同時に ${TOP_ALLY_RANK} ランク`, when: "topTeam", departSlots: 2, passive: Object.freeze({ name: "出発枠の追加", brief: "出発時に選べる仲間" }),
    log: RETURNED_ALLY_TEXT.topTeamLog,
  }),
  Object.freeze({
    id: "nushiTamer", name: "ぬし使い", note: "何体ものぬしに認められた証。", condition: `ぬしを累計${NUSHI_GOAL}体仲間にする`, brief: `ぬしを累計${NUSHI_GOAL}体仲間にする`, when: "nushi", unlocks: "nushiDen",
    log: "実績『ぬし使い』を達成！ ぬしの巣窟が解放された",
  }),
  Object.freeze({
    id: "fuseMaster", name: "極みの合成", note: "合成の極意をつかんだ証。", condition: `合成で＋${FUSE_GOALS.master} に到達する`, brief: `合成で＋${FUSE_GOALS.master} にする`, when: "fuse", goal: FUSE_GOALS.master, fuseUp: 1, passive: Object.freeze({ name: "合成の極意", brief: "合成1回で上がる＋" }),
    log: "実績『極みの合成』を達成！ 合成の極意を身につけた",
  }),
  Object.freeze({
    id: "fuseExpert", name: "合成の達人", note: "極意のその先へ進んだ証。", condition: `合成で＋${FUSE_GOALS.expert} に到達する`, brief: `合成で＋${FUSE_GOALS.expert} にする`, when: "fuse", goal: FUSE_GOALS.expert, fuseUp: 1, passive: Object.freeze({ name: "合成の極意・二", brief: "合成1回でさらに上がる＋" }),
    reward: "合成の極意・二（合成するときの＋の上がり幅がさらに 1 増える）",
    log: "実績『合成の達人』を達成！ 合成の極意・二を身につけた",
  }),
  Object.freeze({
    id: "fusePeak", name: "合成の頂", note: "これ以上ない高みまで合成した証。", condition: `合成で＋${FUSE_GOALS.peak} に到達する`, brief: `合成で＋${FUSE_GOALS.peak} にする`, when: "fuse", goal: FUSE_GOALS.peak, allyTitle: PEAK_TITLE,
    reward: `＋${FUSE_GOALS.peak} の仲間の名前が金色になり、称号『${PEAK_TITLE}』が付く`,
    log: `実績『合成の頂』を達成！ ＋${FUSE_GOALS.peak} の仲間に称号『${PEAK_TITLE}』が付いた`,
  }),
  Object.freeze({
    id: "heroMax", name: "極めし者", note: "自分を最後まで鍛え上げた証。", condition: `主人公が Lv${LEVEL.maxLevel} になる`, brief: `主人公が Lv${LEVEL.maxLevel} になる`, when: "heroMax", heroTitle: "極めし者",
    log: "実績『極めし者』を達成！ 称号『極めし者』を手に入れた",
  }),
  Object.freeze({
    id: "allyMax", name: "育ての親", note: "仲間を最後まで育て上げた証。", condition: `仲間が Lv${LEVEL.maxLevel} になる`, brief: `仲間が Lv${LEVEL.maxLevel} になる`, when: "allyMax", stockLevel: RAISED_START, passive: Object.freeze({ name: "育ての極意", brief: "連れて帰った仲間の始まり" }),
    log: RETURNED_ALLY_TEXT.allyMaxLog(RAISED_START),
  }),
  Object.freeze({
    id: ALLY_ORDER_ID, name: ALLY_ORDER_NAME, note: "3人の仲間を、誰一人欠けさせずに連れ帰った証。", condition: `仲間${PARTY_CLEAR_SIZE}人全員が生存した状態でダンジョンをクリアする`, brief: `仲間${PARTY_CLEAR_SIZE}人が全員生存でクリア`, when: "partyClear", feature: true, featureName: "仲間の順番変更",
    reward: "仲間の順番を変更できる", log: `実績『${ALLY_ORDER_NAME}』を達成！ 仲間の順番を変更できるようになった`,
  }),
  Object.freeze({
    id: "soloClear", name: "孤高のパレード", note: "たったひとりの行進で、王の間を越えた証。", condition: "一度も仲間を連れずにダンジョンをクリアする（ストックからの同行も数える）", brief: "一度も仲間を連れずにクリア", when: "soloClear", tier: "god", heroTitle: "孤高",
    log: "実績『孤高のパレード』を達成！ 称号『孤高』を獲得した",
  }),
  Object.freeze({
    id: "bossMonsters1", name: "王を越えた者", note: "最初の王が倒れた夜、中層に鋭い牙と翼を持つ者たちが姿を現した。", ...bossKinds(1),
    reward: "第1弾「かっこいい系」の10体が2〜4階に出現する", log: "実績『王を越えた者』を達成！ 2〜4階に新しいモンスターが現れるようになった",
  }),
  Object.freeze({
    id: "bossMonsters2", name: "二つの王冠の影", note: "二つ目の王冠が床に落ちた音を聞いて、通路の影がいっせいに振り向いた。", ...bossKinds(2),
    reward: "第2弾「ホラー系」の10体が2〜4階に出現する", log: "実績『二つの王冠の影』を達成！ 2〜4階に新しいモンスターが現れるようになった",
  }),
  Object.freeze({
    id: "bossMonsters3", name: "三つの王冠と小さな足音", note: "三つ目の王冠が床に落ちたあと、通路の奥から小さな足音がいくつも近づいてきた。", ...bossKinds(3),
    reward: "第3弾「かわいい系」の10体が2〜4階に出現する", log: "実績『三つの王冠と小さな足音』を達成！ 2〜4階に新しいモンスターが現れるようになった",
  }),
  Object.freeze({
    id: "bossMonsters4", name: "四つの王冠と逆さの影", note: "四つ目の王冠が落ちたとき、砂が上へ流れ、天井に小さな影が揺れた。", ...bossKinds(4),
    reward: "第4弾「ミステリアス系」の10体が2〜4階に出現する", log: "実績『四つの王冠と逆さの影』を達成！ 2〜4階に新しいモンスターが現れるようになった",
  }),
  Object.freeze({
    id: "bossMonsters5", name: "五つの王冠と白金の伝承", note: "五つ目の王冠が落ちると、白い柱のあいだから竪琴が鳴り、黄金の光が通路を照らした。", ...bossKinds(5),
    reward: "第5弾「神話モチーフ・レジェンド系」の10体が2〜4階に出現する", log: "実績『五つの王冠と白金の伝承』を達成！ 2〜4階に新しいモンスターが現れるようになった",
  }),
]);

/** 実績画面の文言 */
export const ACHIEVEMENT_TEXT = Object.freeze({
  title: "実績",
  cheer: "実績達成",
  cheerIcon: "🏅",
  cheerCloseMark: "×",
  cheerClose: "達成の知らせを閉じる",
  /** このあとに待っているバナーの数 @param {number} n */
  cheerRest: (n) => `あと${n}件`,
  /** バナーのダンジョン解放（長い説明は終了画面と実績画面に任せる） @param {string} name */
  cheerDungeon: (name) => `${name}（次の冒険から選べる）`,
  runTitle: "今回獲得した実績",
  runNext: "{Enter / }クリック・タップで今回獲得した実績へ",
  runClose: "{Enter / Esc / }トップへ戻る",
  /** @param {number} done @param {number} all */
  count: (done, all) => `達成 ${done} / ${all}`,
  /** @param {string} name */
  achieved: (name) => `★ ${name}`,
  /** 段階の印の文字 */
  tiers: Object.freeze({ god: "神" }),
  /** 解放内容の種類 */
  kinds: Object.freeze({ passive: "パッシブ", dungeon: "ダンジョン解放", title: "称号", feature: "機能解放", monster: "モンスター解放" }),
  /** @param {string} kind @param {string} text */
  reward: (kind, text) => `【${kind}】${text}`,
  /** 解放内容が 2 つあるとき @param {string} first @param {string} second */
  rewards: (first, second) => `${first}。${second}`,
  /** @param {string} title */
  heroTitle: (title) => `主人公に称号『${title}』が付く`,
  passives: "パッシブ",
  passivesNote: "次の冒険と「続きから」で効く",
  passivesInRun: "冒険中は変えられない",
  /** 効果も称号もまだないとき */
  noEffects: "実績を達成すると、ここに効果が並ぶ",
  /** パッシブの数字 @type {Readonly<{ allyRate: (n: number) => string, departSlots: (n: number) => string, fuseUp: (n: number) => string, stockLevel: (n: number) => string }>} */
  passiveValues: Object.freeze({ allyRate: (n) => `${n}倍`, departSlots: (n) => `${n}体`, fuseUp: (n) => `+${n}`, stockLevel: (n) => `Lv${n}` }),
  /** @param {number} n まだ達成していない数 */
  left: (n) => `あと ${n} つ`,
  doneTitle: "達成済み",
  marks: Object.freeze({ done: "★", locked: "☆" }),
  /** まだのもののごほうび */
  hidden: "達成すると分かる",
  /** 一覧の行に出すごほうびの名前（種類が文でも分かるように）。モンスターは弾の番号 @type {Readonly<Record<"passive" | "dungeon" | "title" | "feature" | "monster", (name: string | number) => string>>} */
  gifts: Object.freeze({ passive: (name) => `パッシブ「${name}」`, dungeon: (name) => `ダンジョン「${name}」`, title: (name) => `称号「${name}」`, feature: (name) => `機能「${name}」`, monster: (goal) => `モンスター「第${goal}弾」` }),
  /** @param {string} title */
  allyTitle: (title) => `仲間の称号「${title}」`,
  tabs: Object.freeze({ effects: "効果と称号", list: "実績一覧" }),
  /** 一覧のタブに添える、まだの数 @param {number} n */
  tabLeft: (n) => `あと ${n}`,
  /** @param {string} name @param {string} note ダンジョンの説明 */
  dungeon: (name, note) => `${name}（冒険を始めるときに選べる）: ${note}`,
  departSlots: RETURNED_ALLY_TEXT.departSlots,
  /** @param {number} up */
  fuseUp: (up) => `合成の極意（合成するときの＋の上がり幅が ${up} 増える）`,
  stockLevel: RETURNED_ALLY_TEXT.stockLevel,
  /** @param {string} text */
  condition: (text) => `条件: ${text}`,
});

/**
 * 達成した瞬間のバナー（GD 197 章）。閉じるまで出したままにする。wornMs は「名乗った」を見せる長さ、pollMs は窓や予告を確かめる間隔、slideMs・slidePx はすべり込む動き（ミリ秒と px）。
 * top は盤面の上からの位置（目的・効果の札の下）、width は最大の幅、iconPx・labelPx・namePx は文字の大きさ、closePx は「×」の一辺、gap は部品の間（px）
 */
export const ACHIEVEMENT_CHEER = Object.freeze({ pollMs: 100, slideMs: 260, slidePx: 16, top: 58, width: 380, iconPx: 26, labelPx: 13, namePx: 18, wornMs: 900, closePx: 44, gap: 12, padding: "4px 4px 4px 10px" });

/** 一覧の行に出すごほうびの、種類ごとの文字の色（GD 239 章） */
export const GIFT_COLORS = Object.freeze({ title: COLOR.cold, passive: COLOR.success, dungeon: COLOR.rare, feature: COLOR.accent, monster: COLOR.hot });

/** 段階の印（ui/tier-badge.js）: 薄い金の地と細い金の枠に、名前より小さい金色の文字。gap は名前との間 */
export const TIER_BADGE = Object.freeze({
  color: COLOR.accent, background: `color-mix(in srgb, ${COLOR.accent} 13%, transparent)`, border: `1px solid color-mix(in srgb, ${COLOR.accent} 50%, transparent)`,
  fontSize: "12px", padding: "0 4px", gap: "8px", radius: "3px", lineHeight: "16px",
});

/** 達成状態の保存先（途中セーブとは別のキー）。version 2 で、2 体連れて行ける効果が「至高の相棒」から「至高の絆」に移った（変換は core/achievements.js の migrateAchieved） */
export const ACHIEVEMENT_STORE = Object.freeze({ key: SAVE_KEYS.achievements, version: 2 });
