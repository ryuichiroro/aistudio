// 盤面の見やすさ（GD 27 章）: スキル一覧の文言、範囲の表示、アイテムの影ときらめき、マスのツールチップの文言。色は @kit/styles のトークンだけ。
import { COLOR } from "@kit/styles";

/** 一度見て今は見えていないマス（GD 64 章）: 見えているマスと同じ絵に、この色をこの濃さで重ねる（敵とアイテムが見えない範囲だと分かるだけの、うっすらした暗さ） */
export const SEEN_SHADE = Object.freeze({ color: COLOR.void, alpha: 0.22 });

/**
 * スキルの範囲の表示: マスをうっすら塗る色と濃さ、縁の濃さ。hit は当たる敵を囲む枠の四隅（arm は 1 辺に対する長さ、width はドット）、
 * land は踏み込む先のマスの印（塗りの濃さ、マスの縁からの内寄せ。GD 249 章）、miss は当たらない敵を暗くする濃さと、その上の ×（size は 1 辺に対する大きさ。GD 223 章）
 */
export const SKILL_PREVIEW = Object.freeze({
  color: COLOR.accent, alpha: 0.22, edgeAlpha: 0.55, rim: COLOR.void,
  hit: Object.freeze({ color: COLOR.accent, arm: 0.25, width: 1 }),
  land: Object.freeze({ color: COLOR.cold, alpha: 0.35, inset: 0.16, width: 1 }),
  /** 押す技の行き先（GD 263 章）: 止まるマスは land と同じ枠。trail は敵からそこまでの点線、marks は何にぶつかるか（wall・foe・ally）と、動かない敵（fixed）の印 */
  push: Object.freeze({
    trail: Object.freeze({ width: 1, dash: 2 }), rimWidth: 1,
    marks: Object.freeze({
      wall: Object.freeze({ color: COLOR.text, rows: Object.freeze(["###.###", ".......", "#.###.#", ".......", "###.###"]) }),
      foe: Object.freeze({ color: COLOR.hot, rows: Object.freeze(["#..#..#", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "#..#..#"]) }),
      ally: Object.freeze({ color: COLOR.accent, rows: Object.freeze([".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."]) }),
      fixed: Object.freeze({ color: COLOR.text, rows: Object.freeze(["..###..", ".#...#.", ".#...#.", "#######", "###.###", "#######"]) }),
    }),
  }),
  miss: Object.freeze({ shade: 0.45, color: COLOR.text, size: 0.34, width: 1 }),
});

/**
 * 床に落ちているアイテムの印: 影（マスの下の方の横長の楕円。幅と高さはマスに対する割合、y は中心の高さ）と、
 * ときどき光る斜めのきらめき（地図の ＋ と取り違えないよう、十字にはしない。everyMs ごとに glintMs だけ。アイテムごとに時刻をずらす。size はドット、位置はマスに対する割合）
 */
export const ITEM_MARK = Object.freeze({
  shadow: Object.freeze({ color: COLOR.void, alpha: 0.45, width: 0.62, height: 0.16, y: 0.86 }),
  glint: Object.freeze({ color: COLOR.text, everyMs: 2600, glintMs: 360, size: 5, x: 0.68, y: 0.24 }),
});

/** 敵の駒の下の端の HP バー（GD 92 章）: height 高さと side 左右のすき間（ドット）、rim まわりの暗い縁（rimPx デバイスピクセル）。danger は HP が少ないとき */
export const FOE_BAR = Object.freeze({ height: 2, side: 1, rimPx: 1, rim: COLOR.void, color: COLOR.accent, danger: COLOR.danger });

/** 大ボスの HP バー（GD 92 章）: height 帯の高さ・bar バーの高さ・tickPx 関門の目盛りの太さ（px）、moveMs 増減が動く時間、locked 守りが固まっている間の色 */
export const BOSS_BAR = Object.freeze({ height: 24, bar: 12, tickPx: 2, moveMs: 200, name: COLOR.accent, color: COLOR.hot, danger: COLOR.danger, locked: COLOR.decor, tick: COLOR.text });

/** 大ボスの HP バーが盤面の上をふさぐ高さ（CSS 変数の名前）と、その下に置く部品の top */
export const BOSS_BAR_INSET = "--boss-bar";
/** @param {number} px バーがないときの上からの位置 @returns {string} */
export const belowBossBar = (px) => `calc(${px}px + var(${BOSS_BAR_INSET}, 0px))`;

/** 仲間の足元の輪（GD 219 章）: w・h は幅と高さ（占有範囲に対する割合）、width は線の太さ（ドット）。large は体がマスいっぱいの大きい絵で、体の下と SS の金の輪の外側に出る大きさ */
export const ALLY_RING = Object.freeze({ color: COLOR.success, width: 1, small: Object.freeze({ w: 0.94, h: 0.34 }), large: Object.freeze({ w: 1.28, h: 0.62 }) });

/** 加入の申し出中の、頭の上のハート（GD 219 章）: rows は形（1 文字 = 1 ドット）、rimWidth は暗い縁の太さ、gap は絵の上端とのすき間（ドット） */
export const OFFER_HEART = Object.freeze({ color: COLOR.accent, rim: COLOR.void, rimWidth: 0.5, gap: 0.5, rows: Object.freeze([".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."]) });

/**
 * S ランクのオーラ（GD 48 章）: cardBlur カードの絵の光のぼかし（ドット）、glow 体を包む光（明滅の周期と濃さ、半径 radius + 明滅で swell、中心の濃い所 inner、高さ y。絵に対する割合）、
 * motes 立ちのぼる粒（数、上がりきるまで、足元 bottom から rise だけ上がる、大きさはドット）
 */
export const RANK_AURA = Object.freeze({
  color: COLOR.accent, moteColor: COLOR.accent, cardBlur: 1.5,
  glow: Object.freeze({ periodMs: 1800, minAlpha: 0.5, maxAlpha: 0.85, radius: 0.64, swell: 0.1, inner: 0.3, y: 0.55 }),
  motes: Object.freeze({ count: 8, riseMs: 1500, bottom: 0.95, rise: 0.95, size: 2 }),
});

/** 中ボス・大ボス・ぬし（仲間になっても）の赤いオーラ（GD 51 章）。形は RANK_AURA と同じで、ひとまわり大きく濃い。cardBlur はカードの絵の光のぼかし（ドット） */
export const MIGHTY_AURA = Object.freeze({
  color: COLOR.danger, moteColor: COLOR.hot, cardBlur: 1.5,
  glow: Object.freeze({ periodMs: 1100, minAlpha: 0.75, maxAlpha: 1, radius: 0.74, swell: 0.14, inner: 0.34, y: 0.55 }),
  motes: Object.freeze({ count: 14, riseMs: 900, bottom: 1, rise: 1.15, size: 2 }),
});

/**
 * 中ボスでランク S の個体（仲間になっても）のオーラ（GD 111 章）。赤いオーラの後ろに金色の大きな光・回る光の筋・広がる輪を、前に金の粒を多めに重ねる。形は RANK_AURA と同じ。
 * rays 光の筋（本数、1 周の時間、長さ、根元からの開き（ラジアン）、濃さ）、ring 広がる輪（周期、どこからどこまで広がるか、太さはドット、濃さ）。長さは絵に対する割合
 */
export const CROWN_AURA = Object.freeze({
  color: COLOR.accent, moteColor: COLOR.accent, cardBlur: 3.5,
  glow: Object.freeze({ periodMs: 1400, minAlpha: 0.7, maxAlpha: 1, radius: 1.05, swell: 0.18, inner: 0.3, y: 0.55 }),
  motes: Object.freeze({ count: 20, riseMs: 1200, bottom: 1.05, rise: 1.5, size: 2 }),
  rays: Object.freeze({ count: 10, turnMs: 9000, length: 1.3, spread: 0.2, alpha: 0.6 }),
  ring: Object.freeze({ periodMs: 1600, from: 0.45, to: 1.2, width: 1.5, alpha: 0.8 }),
});

/** 進化した大ボス（GD 57 章）と、ぬし専用モンスター（GD 91 章）のオーラの色: 姿の個性に合わせ、ほかの中ボス・大ボスの赤と見分ける @type {Readonly<Record<string, import("../ui/rank-aura.js").AuraStyle>>} */
export const FORM_AURA = Object.freeze({
  ooguro2: Object.freeze({ ...MIGHTY_AURA, color: COLOR.hot, moteColor: COLOR.accent }),
  nagihara2: Object.freeze({ ...MIGHTY_AURA, color: COLOR.cold, moteColor: COLOR.accent }),
  mayunonushi2: Object.freeze({ ...MIGHTY_AURA, color: COLOR.success, moteColor: COLOR.text }),
  mayuqueen: Object.freeze({ ...MIGHTY_AURA, color: COLOR.rare, moteColor: COLOR.accent }),
  sumikui2: Object.freeze({ ...MIGHTY_AURA, color: COLOR.blood, moteColor: COLOR.rare }),
  mergoa2: Object.freeze({ ...MIGHTY_AURA, color: COLOR.cold, moteColor: COLOR.success }),
  bargrea: Object.freeze({ ...MIGHTY_AURA, color: COLOR.blood, moteColor: COLOR.accent }),
  algadon: Object.freeze({ ...MIGHTY_AURA, color: COLOR.cold, moteColor: COLOR.accent }),
  necrovas: Object.freeze({ ...MIGHTY_AURA, color: COLOR.success, moteColor: COLOR.rare }),
  abyssgar: Object.freeze({ ...MIGHTY_AURA, color: COLOR.cold, moteColor: COLOR.rare }),
  diazeal: Object.freeze({ ...MIGHTY_AURA, color: COLOR.rare, moteColor: COLOR.danger }),
});

/** 力をためている中ボスのオーラ: 黄色く、速く明滅する */
export const CHARGE_AURA = Object.freeze({ ...MIGHTY_AURA, color: COLOR.accent, moteColor: COLOR.accent, glow: Object.freeze({ ...MIGHTY_AURA.glow, periodMs: 380 }) });

/** ゆっくりくり返す光（ui/glow.js）: 1 往復の時間と、いちばん弱いとき・強いときの見た目（CSS）。大きさや位置の変わるものは入れない。「動きを減らす」なら強い光のまま動かさない @typedef {{ periodMs: number, low: Readonly<Record<string, string>>, high: Readonly<Record<string, string>> }} Glow */

/** ねらい目のスキルの欄の光（GD 154 章） @type {Readonly<Glow>} */
export const SKILL_GLOW = Object.freeze({ periodMs: 900, low: Object.freeze({ boxShadow: `0 0 2px 0 ${COLOR.accent}` }), high: Object.freeze({ boxShadow: `0 0 9px 2px ${COLOR.accent}` }) });

/** 残っている能力ポイントの光（GD 241 章）: badge は状態の欄の Lv の横の「＋1」（文字が明るくなり、まわりがにじむ）、button はレベルアップの画面のボタン */
export const POINTS_GLOW = Object.freeze({
  badge: Object.freeze(/** @type {Glow} */ ({ periodMs: 2000, low: { color: COLOR.accent, textShadow: `0 0 0 transparent` }, high: { color: COLOR.white, textShadow: `0 0 7px ${COLOR.accent}` } })),
  button: Object.freeze(/** @type {Glow} */ ({ periodMs: 2000, low: { boxShadow: `0 0 1px 0 ${COLOR.accent}` }, high: { boxShadow: `0 0 10px 2px ${COLOR.accent}` } })),
});

/** けしかけた敵を囲む四隅のかぎ（GD 249.4）: 長さ・太さ・外への広がり（ドット）、縁の色 */
export const QUARRY_MARK = Object.freeze({ color: COLOR.hot, rim: COLOR.void, length: 4, width: 1, out: 0 });

/** 今、敵に当たるスキルの欄の印（GD 154 章）。光って動く「ねらい目」と取り違えないよう、色を変えて動かさない。px は記号の大きさ */
export const SKILL_HIT = Object.freeze({ mark: "◎", color: COLOR.cold, px: 11 });

/** 敵のメニューとマスのツールチップの文言 */
export const BOARD_TEXT = Object.freeze({
  menuSkill: "スキル",
  menuBack: "戻る",
  noSkills: "スキルをまだ覚えていない",
  /** 今がねらい目のスキルと、今、敵に当たるスキル（hit）の説明に足す行（GD 154 章） */
  opening: Object.freeze({ prey: "今がねらい目！ 弱った敵に届く（ダメージ 1.5 倍）", pinned: "今がねらい目！ 動けない敵に届く（必ず当たる）", synergy: "今がねらい目！ 技の相性が決まる", hit: "今、敵に当たる" }),
  /** @param {"range" | "cooldown" | "noTarget"} reason @param {number} cd */
  skillReason: (reason, cd) => (reason === "cooldown" ? `あと ${cd} ターン` : reason === "range" ? "届かない" : "相手がいない"),
  /** 指で範囲を見るとき: 1 回目で範囲を出し、2 回目で使う */
  tapAgain: "もう一度押すと使う",
  /** 使う前に範囲を見るとき（GD 223 章） */
  reachTitle: (/** @type {string} */ skill) => `${skill}を使う？`,
  reachHint: (/** @type {number} */ hits) => (hits > 0 ? `枠の付いた敵 ${hits} 体に当たる` : "ここからは、どの敵にも届かない"),
  reachMiss: "× の敵には届かない",
  reachStep: "水色の枠は、踏み込む先のマス",
  reachPush: "水色の枠まで押す",
  /** 押した先でぶつかる相手と、動かない敵の印の説明 */
  reachInto: Object.freeze({ wall: "れんが: 壁にぶつかる", foe: "火花: 敵にぶつかる", ally: "ハート: 仲間にぶつかる", fixed: "錠前: 動かない" }),
  reachUse: "使う{（Enter）}",
  /** @param {string} name 最初から眠っている敵（GD 28 章） */
  sleeping: (name) => `${name}（眠っている）`,
  /** 敵のメニューに出す、敵と同じマスにあるもの @param {string} name */
  sameCell: (name) => `足元: ${name}`,
  disguised: "？？？",
  burrowed: "盛り上がった土",
  web: "糸（踏むと 1 ターン動けない）",
  slime: "粘液（踏むと 1 ターン動けない。しばらくすると消える）",
  bud: "花の芽（咲くと中ボスが回復する。踏むと摘める）",
  pillar: "柱（風下に隠れると、突風をしのげる）",
  /** @param {string} name @param {number} turns */
  lit: (name, turns) => `${name}（点火中。あと ${turns} ターンで爆発）`,
  /** @param {string} name */
  stance: (name) => `${name}（反撃の構え。隣から打つとはね返される）`,
  mask: Object.freeze({
    /** @param {string} name */
    anger: (name) => `${name}（怒りの面。通常の攻撃が通りにくい）`,
    /** @param {string} name */
    smile: (name) => `${name}（笑いの面。技が通りにくい）`,
  }),
  egg: "卵（育つと雑魚がかえる。踏むとつぶせる）",
  /** @param {string} name @param {number} armor */
  armored: (name, armor) => `${name}（鎧 ${armor} 層）`,
  /** @param {string} name */
  guarded: (name) => `${name}（守りが固い）`,
  /** @param {string} name */
  grave: (name) => `${name}の墓`,
  /** @param {number} n @param {boolean} lit @param {boolean} used 加護を使ったか（GD 59 章） */
  waypoint: (n, lit, used) => `道しるべ ${n}（${lit ? "灯っている。地図から飛べる" : "乗ると灯る"}。加護は${used ? "使った" : "残っている"}）`,
  cornerFoe: "壁の角をはさんでいて届かない",
  chest: "宝箱（乗ると開いて、レア以上の装備が 3 つ飛び出す）",
  stairs: "下への階段",
  /** @param {boolean} open まだ通っていないか */
  entrance: (open) => (open ? "部屋の入口（まだ先がある）" : "部屋の入口"),
  stairsSealed: "封印された階段（中ボス◆を倒すと開く）",
  /** @param {string} name */
  ally: (name) => `${name}（仲間）`,
});

/** 開発用ページの比較表示（GD 27.2）: scale は 1 ドットの大きさ */
export const COMPARE_SHEET = Object.freeze({
  scale: 3,
  title: "見分けやすさの比較（景色の床と色違い × 全アイテム）",
  note: "上の段: 床に落ちたアイテム（影つき）／下の段: 同じ床の飾り",
  /** @param {string} name @param {readonly string[]} decos */
  theme: (name, decos) => `${name}（飾り: ${decos.join("・")}）`,
});

/**
 * 中ボスのギミックの見た目（GD 34 章）。web 糸（放射の本数と太さ・濃さ）、bud 花の芽（半径はマスに対する割合。咲く間近ほど明るい）、
 * mound 潜っている土の盛り上がり、rise 浮かび上がるマスの予告、shadeAlpha 影の濃さ（本体を見分ける手がかり）、
 * mirror 鏡の向きの印（太さはドット、長さはマスに対する割合）。
 * 大ボス（GD 33 章）: shelter 突風をしのげるマスと、その風向きの矢印（length はマスに対する割合）、egg 卵（かえる間近は ripe の縁）、aloftAlpha 舞い上がっている大ボスの濃さ
 */
export const MIDBOSS_MARKS = Object.freeze({
  web: Object.freeze({ color: COLOR.text, alpha: 0.55, spokes: 8, rings: 2, width: 1 }),
  bud: Object.freeze({ color: COLOR.success, bloom: COLOR.rare, radius: 0.16, alpha: 0.85 }),
  mound: Object.freeze({ color: COLOR.decor, alpha: 0.8, width: 0.7, height: 0.3, y: 0.78 }),
  rise: Object.freeze({ color: COLOR.danger, alpha: 0.35, blinkMs: 400 }),
  shadeAlpha: 0.72,
  mirror: Object.freeze({ color: COLOR.accent, width: 2, length: 0.8 }),
  shelter: Object.freeze({ color: COLOR.success, alpha: 0.3, line: 0.9, length: 0.28, width: 2 }),
  egg: Object.freeze({ color: COLOR.text, rim: COLOR.decor, ripe: COLOR.danger, width: 0.22, height: 0.28 }),
  aloftAlpha: 0.4,
});

/**
 * 固有の戦い方の印（GD 164 章。描くのは ui/foe-marks.js）。slime 床の粘液: blobs は [横, 縦, 半径]（マスに対する割合）、flat つぶれ具合、ours 味方のもの、残り fadeTurns から薄くなる。
 * fuse 点火: 残りターンの数だけ頭上に並ぶ四角（ドット）。stance 構え: 体のまわりの針（inner〜outer は体に対する割合）。mask 付けている面: 頭上の四角（anger・smile の色。GD 167 章）
 */
export const FOE_MARKS = Object.freeze({
  slime: Object.freeze({ color: COLOR.rare, ours: COLOR.success, alpha: 0.55, fadeAlpha: 0.28, fadeTurns: 3, flat: 0.65, blobs: Object.freeze([Object.freeze([0.45, 0.55, 0.3]), Object.freeze([0.72, 0.4, 0.14]), Object.freeze([0.24, 0.32, 0.11]), Object.freeze([0.7, 0.76, 0.12])]) }),
  fuse: Object.freeze({ color: COLOR.danger, rim: COLOR.void, size: 3, gap: 2 }),
  stance: Object.freeze({ color: COLOR.accent, width: 1, spikes: 16, inner: 0.46, outer: 0.62 }),
  mask: Object.freeze({ anger: COLOR.danger, smile: COLOR.success, rim: COLOR.void, size: 5 }),
});
