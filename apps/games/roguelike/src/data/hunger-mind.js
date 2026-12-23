// 空腹の段階・50% の案内の窓・仲間がおいしそうに見えてくる演出（GD 236 章）の数値と文。段階は core/hunger.js、いつ何を出すかは core/hunger-mind.js が決める。
import { COLOR, FONT } from "@kit/styles";
import { SATIETY } from "./rules.js";
import { THEME } from "./view.js";

/** 満腹度の最大に対する割合（%）。どれも「これより少ない」で始まる。guide 案内の窓、sign きざし、tempt 誘惑（限界は 0） */
export const HUNGER_PERCENT = Object.freeze({ guide: 50, sign: 10, tempt: 5 });

/** 段階の番号。大きいほど空腹 */
export const HUNGER_STAGE = Object.freeze({ calm: 0, sign: 1, tempt: 2, limit: 3 });

/** 演出の間隔（ターン）: voice 心の声、phantom 幻（vary は、そこに足すばらつき）、near 幻と反応に選ぶ仲間の主人公からの近さ（マス）、keep 画面のログに残す心の声の数、heartMs 腹の音のあと心音まで（ミリ秒） */
export const HUNGER_RHYTHM = Object.freeze({ voice: 12, phantom: 7, vary: 4, near: 3, keep: 20, heartMs: 900 });

/** 幻と反応の動き（ミリ秒）: wait 歩き終わるのを待つ、meat 肉に見えている、shiver 震える、sweat 汗、bubbleWait・bubble 吹き出し。shake は震えの幅（マス）、shakeMs は 1 往復 */
export const PHANTOM_FX = Object.freeze({
  wait: 220, meat: 400, shiver: 420, sweat: 900, shake: 0.035, shakeMs: 90, bubbleWait: 500, bubble: 1600,
  sweatColor: COLOR.cold,
  drops: Object.freeze([[0.24, 0.02], [0.04, 0.2], [-0.05, 0.42]]), // 汗の位置（体の大きさに対する割合）。右上は一時的な効果の印があるので空ける
  bubbleLook: Object.freeze({ paper: COLOR.white, ink: COLOR.background, font: FONT.mono, fontCells: 0.3, rise: 0.36 }),
});

/** 盤面の端のにじみ: opacity 段階ごとの濃さ、dim 軽量の設定か HP が危ないときに掛ける、clear 中央のにじまない広さ（%）、pulse 脈打つ 1 回（ミリ秒）と薄くなる割合、fade 消えるまで（ミリ秒） */
export const HUNGER_VEIL = Object.freeze({
  opacity: Object.freeze([0, 0.5, 0.75, 1]), dim: 0.5, clear: 48, pulseMs: 4800, pulseTo: 0.62, fadeMs: 500,
  color: `color-mix(in srgb, color-mix(in srgb, ${COLOR.blood} 55%, ${COLOR.rare}) 55%, ${COLOR.void})`,
});

/** 心の声の色 */
export const VOICE_COLOR = COLOR.rare;
/** 心の声の文の、仲間の名前に替わる所 */
export const ALLY_SLOT = "{仲間}";
/** 心の声の形 @param {string} text */
export const voiceLine = (text) => (text.startsWith("……") ? text : `……${text}`);

/** 心の声（段階の番号で引く。0 は空） */
export const HUNGER_VOICES = Object.freeze({
  /** 仲間がいるとき */
  ally: Object.freeze([
    Object.freeze(/** @type {string[]} */ ([])),
    Object.freeze([
      "{仲間}って、焼いたら何味だろう",
      "{仲間}、最近いい肉付きだな",
      "{仲間}から、いいにおいがする気がする",
      "{仲間}の足あとが、焼き目に見える",
      "{仲間}は、仲間だ。まだ、仲間だ",
      "パレードの後ろのほうが、香ばしい",
      "{仲間}に「おいしい？」と聞きかけて、やめた",
    ]),
    Object.freeze([
      "ひと口だけなら、ばれない",
      "{仲間}がこっちを見ている。おいしそうな目で",
      "塩は、持っていたかな",
      "{仲間}のどこが一番やわらかいか、もう知っている",
      "1 体減っても、行進はできる",
      "{仲間}。いい名前だ。献立に書きやすい",
      "{仲間}を守りたい。冷めないように",
    ]),
    Object.freeze([
      "いただきま……いや、だめだ",
      "パレードじゃない。これは、行列のできる食堂だ",
      "{仲間}が、皿の上で手を振っている",
      "仲間とは、分かち合うものだ。均等に",
      "{仲間}、少しだけ横になってくれないか。そこの葉っぱの上に",
      "友情は一生。空腹は、今",
      "{仲間}の名前を呼んだら、よだれが返事をした",
    ]),
  ]),
  /** 仲間がいないとき */
  alone: Object.freeze([
    Object.freeze(/** @type {string[]} */ ([])),
    Object.freeze(["自分の腕が、こんがりして見える", "壁の石が、パンに見えてきた", "ひとりでよかった。だれも、おいしそうじゃない", "靴の革は、煮ればいけるらしい"]),
    Object.freeze(["自分の指を数えた。10 本。1 本くらい", "影がついてくる。前菜のつもりだろうか", "敵だって、焼けば料理だ", "腹の虫と目が合った。先に食べたほうが勝ちだ"]),
    Object.freeze(["いただきま……自分しか、いない", "腹の虫が、こちらの味見を始めた", "右手が左手を、メニューのように開いた", "ここで倒れたら、だれの晩ごはんだろう"]),
  ]),
  /** 系統が分かる仲間だけの文（data/lineages.js の id）。その段階の ally に足して選ぶ */
  lineage: Object.freeze(/** @type {Record<string, readonly string[]>} */ ({
    machine: Object.freeze(["{仲間}は硬そうだ。煮込めば、あるいは", "{仲間}のネジは、鉄分だ"]),
    stone: Object.freeze(["{仲間}は硬そうだ。煮込めば、あるいは", "{仲間}で、いい出汁がとれる気がする"]),
    plant: Object.freeze(["{仲間}なら、野菜だ。野菜なら、許される"]),
    water: Object.freeze(["{仲間}は、冷やして食べるのがよさそうだ"]),
    spirit: Object.freeze(["{仲間}は透けている。きっと、軽い口当たりだ"]),
  })),
  /** 食べて元に戻ったとき */
  recover: Object.freeze(["さっき考えたことは、墓まで持っていこう", "仲間は、食べ物ではない。よし、言えた", "何も考えていなかった。そういうことにしよう"]),
});

/** 仲間の反応の吹き出し */
export const HUNGER_REACTIONS = Object.freeze(["！？", "……じり", "……ごくり？", "（目をそらす）", "……え？"]);

/** 案内の窓の見た目（px） */
export const HUNGER_GUIDE = Object.freeze({ width: 400, buttonPx: 44, border: THEME.accent });

export const HUNGER_GUIDE_TEXT = Object.freeze({
  title: "おなかが減ってきた",
  body: "食べ物を食べると、満腹度が回復する。0 になる前に食べよう。",
  empty: `0 になると、毎ターン HP が ${SATIETY.starveDamage} ずつ減り、自然に回復もしなくなる。`,
  /** @param {string} name @param {number} amount */
  food: (name, amount) => `持っている食べ物: ${name}（満腹度 +${amount}）`,
  noFood: "食べ物は、ダンジョンの床に落ちている。見つけたら拾っておこう。",
  open: "持ち物を開く{（Enter）}",
  later: "あとで{（Esc）}",
  ok: "わかった{（Enter / Esc）}",
});
