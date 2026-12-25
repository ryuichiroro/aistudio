const titleNameParts = Object.freeze(["ダンジョン", "パレード"]);

/**
 * ゲーム名の正本。画面はここから読む。HTML・package.json・README は同じ表記にそろえる（test/game-name.test.js で確かめる）。
 */
export const GAME_NAME = Object.freeze({ ja: titleNameParts.join(""), en: "Dungeon Parade", short: "ダンパレ" });

/** サブタイトルの正本（扱いは GAME_NAME と同じ。改行は入れず、幅に応じて画面側で分ける）。 */
export const GAME_SUBTITLE = Object.freeze({
  ja: "仲間モンスターと連携して挑む、ターン制ローグライク",
  en: "A turn-based roguelike where you dive with your monster allies",
});

/** ブラウザのタブに出す名前。 */
export const PAGE_TITLE = `${GAME_NAME.ja}｜${GAME_SUBTITLE.ja}`;

/** タイトル画面の文言。 */
export const TITLE_TEXT = Object.freeze({
  name: GAME_NAME.ja,
  nameParts: titleNameParts,
  nameEn: GAME_NAME.en.toUpperCase(),
  subtitle: GAME_SUBTITLE.ja,
  menu: "タイトルメニュー",
  start: "はじめる",
  startOver: "はじめから",
  resume: "続きから",
  companions: "仲間と記録",
  companionsNote: "連れて帰った仲間と、これまでの記録",
  companionsInRun: "冒険中は見るだけ。ターンは進まない",
  /** 続きが消えることの確認 @param {string} details 続きの階・Lv・ターン数 */
  startOverText: (details) => `続きの冒険（${details}）は消えます。元に戻せません`,
  startOverNo: "やめる",
  /** @param {{ floor: number, level: number, turn: number }} s */
  saveDetails: (s) => `${s.floor}F・Lv ${s.level}・${s.turn} ターン`,
});

const returned = "連れて帰った仲間";
const register = "仲間を連れて帰る";
const take = "この子を連れて帰る";

/** 仲間の持ち帰り・出発・クリア記録の文言。 @param {number} ivGain 個体値更新1回の上限 */
export function expeditionText(ivGain) {
  return Object.freeze({
    history: "クリア記録",
    stock: returned,
    openRecords: "記録",
    openStock: "仲間",
    register,
    registrationAction: { available: take, unknownIvs: take, alreadyStocked: "すでに連れて帰った仲間です", update: "個体値を更新する" },
    registerTitle: "連れて帰る仲間を1体選ぶ",
    /** @param {number} level */
    registerHint: (level) => `連れて帰った仲間は、次の冒険に加入時の個体値とLv${level}の状態で連れて行けます。`,
    /** カードのボタンの読み上げ（どの仲間のボタンか） @param {string} label @param {string} name */
    cardAction: (label, name) => `${label}（${name}）`,
    updateTitle: `残る個体値（1 回で各能力 +${ivGain} まで）`,
    updateNote: "前に連れて帰った同じ仲間が強くなります",
    registerUnknownIvs: "仲間になった時点の個体値の記録がないため、今回は連れて帰れません。",
    skipRegister: "連れて帰らずに戻る",
    replaceYes: "入れ替える",
    stockFull: "連れて帰れる仲間の枠がいっぱいです。入れ替える仲間を選んでください。",
    noStock: `${returned}がいません。`,
    noClears: "まだクリア記録がありません。",
    depart: "一緒に冒険に行く仲間を選ぶ",
    /** @param {number} slots */
    departHint: (slots) => `${returned}から${slots}体まで同行できます。連れて行く仲間は3枠のうち${slots}枠を使います。`,
    /** 出発前に選んだ仲間のカードの見出し @param {number} left */
    departParty: (left) => `一緒に行く仲間（あと${left}体）`,
    departReady: "この仲間で出発",
    departAlone: "ひとりで出発",
    pickAlly: "連れて行く",
    pickedAlly: "選択中 ✓（もう一度で外す）",
    seeAlly: "ステータスを見る",
    saved: "仲間を連れて帰りました。",
    updated: `${returned}の個体値を更新しました。`,
    saveFailed: "保存できませんでした。ブラウザのサイトデータの設定や空き容量を確認してください。",
    historySaveFailed: "今回の冒険の記録を保存できませんでした。",
    cannotPlace: "仲間を置ける場所がありません。別の方法で出発してください。",
    unnamedBoss: "大ボス",
    none: "なし",
    /** @param {number} count @param {number} max */
    stockCount: (count, max) => `${returned} ${count} / ${max} 体`,
    /** @param {number} count @param {number} max */
    bossCount: (count, max) => `撃破した大ボス ${count} / ${max} 体`,
    /** @param {string} name */
    defeated: (name) => `${name}を撃破`,
    /** @param {number} level @param {number} turns @param {number} seed */
    result: (level, turns, seed) => `Lv${level}　${turns}ターン　シード ${seed}`,
    /** @param {string} duration */
    duration: (duration) => `ダンジョン時間 ${duration}`,
    /** @param {string} names */
    companions: (names) => `同行した仲間 ${names}`,
    /** @param {string} names */
    equipment: (names) => `装備 ${names}`,
    /** @param {string} oldName @param {string} newName */
    replace: (oldName, newName) => `${oldName}とお別れし、${newName}を連れて帰りますか？`,
  });
}

/** 仲間の持ち帰りに関する遊び方と実績の文言。 */
export const RETURNED_ALLY_TEXT = Object.freeze({
  guideBoss: Object.freeze(["赤いオーラで 4 マスの大きさの敵は、中ボス・ボス・ぬし", "通路までは追ってこない", "中ボスとぬしは、倒すと仲間になることがある", "大ボスも、まれに連れて帰る仲間の候補になる"]),
  guideTitle: "仲間を連れて帰る",
  guideReturned: Object.freeze(["クリアしたら仲間を1体連れて帰れる", "タイトルの「仲間と記録」から「仲間」を開くと確認でき、次の冒険に連れて行ける"]),
  bossNote: "連れて帰る仲間の候補に加わる。同行できるのは次の冒険から",
  /** @param {string} name */
  bossAccept: (name) => `${name}を、連れて帰る仲間の候補に加えた。`,
  topTeamLog: "実績『至高の絆』を達成！ 出発時に選べる仲間が2体に増えた",
  /** @param {number | string} level */
  allyMaxLog: (level) => `実績『育ての親』を達成！ ${returned}が Lv${level} から始まるようになった`,
  /** 残しておける数が増えた @param {number} slots */
  stockSlots: (slots) => `${returned}を ${slots} 体まで残せる`,
  /** @param {string} name 実績の名前 @param {number} slots */
  stockSlotsLog: (name, slots) => `実績『${name}』を達成！ ${returned}を ${slots} 体まで残せるようになった`,
  /** @param {number} slots */
  departSlots: (slots) => `出発時に${returned}から${slots}体選べる`,
  /** @param {number} level */
  stockLevel: (level) => `${returned}が Lv${level} から始まる`,
});

/** 旧セーブに残る定型ログだけを表示時に読み替える。 @param {string} text */
export function adventureLogText(text) {
  if (text === "実績『至高の絆』を達成！ ストックから2体連れて行けるようになった") return RETURNED_ALLY_TEXT.topTeamLog;
  const raised = /^実績『育ての親』を達成！ ストックの仲間が Lv(\d+) から始まるようになった$/u.exec(text);
  if (raised) return RETURNED_ALLY_TEXT.allyMaxLog(raised[1]);
  const invited = /^(.+)を、ストックに残す仲間の候補に加えた。$/u.exec(text);
  return invited ? RETURNED_ALLY_TEXT.bossAccept(invited[1]) : text;
}

/** 現在の呼び名を使う調整ログの文言。 */
export const RETURNED_ALLY_CHANGELOG = Object.freeze({
  rename: "タイトルの「仲間」から連れて帰った仲間を確認できます。一覧の見出しに人数と上限を表示します",
  "2026-12-21 02:58": "仲間のカードを見やすく。個体値と能力値を別の表に分けて文字の重なりをなくし、モンスターの絵を約 2 倍にしました。長い名前は折り返さず少し小さく表示し、窓が狭いときはカードが 1 列に並びます（連れて帰った仲間・出発の仲間選び・クリア後の登録・入れ替え・ステータス）",
  "2026-12-20 22:33": "図鑑・連れて帰った仲間・設定・ステータス・足元など、ほとんどの画面を枠の外を押して閉じられるように。仲間の申し出やスキルを覚える画面は、押し間違いを防ぐため今までどおりボタンで選びます",
  "2026-12-20 19:18": "SS の実績を 2 段に。『至高の相棒』（仲間が 1 体 SS になる）の解放は『仲間の極意』に変わり、仲間全員の攻撃・防御が 1.1 倍になります。出発時に連れて帰った仲間から 2 体選べる効果は、仲間 3 体が同時に SS になると達成する新しい実績『至高の絆』に移りました（『至高の相棒』を達成済みの人は極意を得て、2 体の枠は『至高の絆』を達成するまで 1 体に戻ります）",
  "2026-12-20 19:02": "クリア後に連れて帰った仲間の個体値を更新するとき、1 回で上がるのは各能力 +2 までに（冒険中の伸びは今までどおりで、下がることはありません。保存済みの個体値はそのままです）。実績『至高の相棒』は、連れて帰った仲間が SS になったときに達成するよう変わりました（達成済みの人はそのまま）",
  "2026-12-20 18:45": "実績を 4 つ追加し、『極みの合成』の条件を＋99 から＋30 に変更。＋50 の『合成の達人』で合成の上がり幅がさらに 1 増え、＋99 の『合成の頂』でその仲間の名前が金色になって称号『頂』が付きます。主人公が Lv30 になる『極めし者』で称号が付き、仲間が Lv30 になる『育ての親』で連れて帰った仲間が Lv3 から始まります",
  "2026-12-20 17:29": "実績『至高の相棒』を追加。仲間の個体値ランクが SS になると、次の冒険の出発時に連れて帰った仲間から 2 体選べます。実績は達成したその場で記録され、そのあと倒れても消えません（連れて帰った仲間に SS がいれば最初から達成済みです）",
  "2026-12-20 17:05": "SS ランクのモンスターが、足元から立ちのぼる金色の炎と金の輪をまとうように。敵・仲間・連れて帰った仲間・図鑑で出て、設定の「戦闘演出」が軽量なら火の粉なし、OFF なら輪だけになります",
  "2026-12-20 16:15": "トップ画面を整理。『続きから』『はじめから』を大きくし、図鑑・仲間・実績・記録・遊び方・設定を小さいボタンにまとめました。実績画面を追加し、ハイスコアは『記録』の中へ。記録とハイスコアにダンジョンの種類が出て、『はじめから』のダンジョンは矢印キーと Enter でも選べます",
  "2026-12-20 15:24": "メニューや仲間のクラス選び、クリア後に連れて帰る仲間を選ぶ画面などで、選ぶ・決める・戻る・選べないときにそれぞれ効果音が鳴るようになりました",
  "2026-12-20 03:40": "以前の冒険から連れてきた仲間は、個体値の合計が伸びたとき、クリア後に元の枠の個体値を更新できるようになりました",
  "2026-12-20 03:34": "以前の冒険から連れてきた仲間は、クリア後の候補に『すでに連れて帰った仲間です』と表示されるようになりました",
  "2026-12-20 00:50": "大ボスを倒すと、まれに仲間になりたがるように。受けるとクリア後の「連れて帰る仲間」の候補に加わり、次の冒険に Lv1 で連れて行けます。どの姿で来るかは運しだい。大ボスの仲間は、それぞれ固有の特性とスキルを持っています",
  "2026-12-19 04:46": "クリア記録と仲間の持ち帰りを追加。クリア時に同行中の仲間を1体連れて帰れます。次の冒険では、連れて帰った仲間から1体を選んでLv1で同行できます",
});
