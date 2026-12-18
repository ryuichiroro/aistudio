// 中ボス（GD 24・34 章）: 1〜4 階に専用の中ボスが 4 体ずつ。冒険ごとにその階の 4 体から重みでゲームの乱数で 1 体を選ぶ。
// 種族の能力値・絵・専用スキルは data/monsters.js・data/sprites・data/skills.js（LEARNSETS の fixed）。戦い方の数値はここ。

/**
 * @typedef {"split" | "summon" | "blink" | "web" | "mimic" | "mirror" | "glutton" | "bloom" | "burrow" | "shade" | "charge" | "puppet" | "drum" | "toss" | "mask" | "swap"} MidBossStyle
 * split: HP が減ると分裂 / summon: 数ターンごとに手下を呼ぶ / blink: 離れて撃ち、近づかれるとワープ /
 * web: 部屋に糸を張る（乗ると 1 ターン止まり、糸は切れる） / mimic: アイテムに化けて隠れ、近づかれると正体を現す /
 * mirror: 正面からの攻撃を跳ね返す（向きは interval ターンごとにしか変えない） / glutton: 床のアイテムを食べて回復し強くなり、隣の仲間を飲み込む /
 * bloom: 周りに花の芽を出し、咲くと回復（芽は踏むと摘める） / burrow: 潜っている間は攻撃が当たらず、浮かぶマスを前のターンに知らせる /
 * shade: 倒せない影と 2 体で出る（影は攻撃すると散り、interval ターンで戻る。本体を倒すと影も消える） / charge: 力をためて部屋を攻撃（ためている間に一定のダメージでひるむ） / puppet: 仲間を数ターン操る（本体を攻撃すると糸が切れる） /
 * drum: 隣の輪と外の輪を交互に打つ / toss: 鎌を投げ、次のターンに同じ線を戻ってくる（戻るまでは無防備） / mask: 通常の攻撃か技のどちらかが通りにくい面を付けかえる /
 * swap: 自分のまわりを予告し、主人公と場所を入れ替わってから打つ（GD 167 章）
 */
/**
 * 専用の中ボス。floors 出てくる階、weight 選ばれる重み、line 気づいたときの台詞、drops 落とす装備（id と重み。必ず 1 つ落とす。GD 70 章）、
 * hpRate HP の倍率（無ければ MIDBOSS.hpRate）、might HP・攻撃・防御の倍率（無ければ 1。どちらも GD 116 章。仲間になったら外れる）。
 * split: splitAt・splitHp（分かれたあとの最大 HP の割合。満タンで始まる）。summon: interval・minions。blink: cooldown。web: interval ターンごとに count 本（radius マス以内、最大 max 本）。
 * mimic: disguise 化けるアイテムの id。mirror: interval（向きを変える間隔）。glutton: heal（食べて回復する割合）・grow（食べるたびの能力の倍率）・turns（飲み込む長さ）・cooldown。
 * bloom: count（芽の数）・turns（咲くまで）・heal。burrow: up（地上のターン）・down（潜るターン）・power（浮かんだときの一撃の倍率）。shade: power（影の攻撃の倍率）・interval（散った影が戻るまで）。
 * charge: turns（ためるターン）・power・radius・breakAt（ためている間にこの割合の最大 HP を削るとひるむ）・stun。puppet: interval・turns・range。
 * drum: interval（休み）・range（外の輪の遠さ）・power。toss: interval・range・power・openRate（戻るまで受けるダメージの倍率）。mask: interval・resist（通りにくい攻撃の倍率）。swap: interval・range・radius・power
 * @typedef {Readonly<{ species: string, style: MidBossStyle, floors: Readonly<{ min: number, max: number }>, weight: number, line: string, hpRate?: number, might?: number,
 *   drops: readonly Readonly<{ id: string, weight: number }>[], splitAt?: number, splitHp?: number, interval?: number, minions?: number, cooldown?: number,
 *   count?: number, radius?: number, max?: number, disguise?: string, heal?: number, grow?: number, turns?: number,
 *   up?: number, down?: number, power?: number, breakAt?: number, stun?: number, range?: number, openRate?: number, resist?: number }>} UniqueMidBoss
 */

/** @param {number} f */
const on = (f) => Object.freeze({ min: f, max: f });
/** @param {...[string, number]} list */
const drops = (...list) => Object.freeze(list.map(([id, weight]) => Object.freeze({ id, weight })));

/** @type {readonly UniqueMidBoss[]} */
export const UNIQUE_MIDBOSSES = Object.freeze([
  // 1 階
  Object.freeze({ species: "wakaremochi", style: "split", floors: on(1), weight: 1, might: 1.05, splitAt: 0.5, splitHp: 0.5,
    line: "ぺたり。ちぎっても　ちぎっても　もちはもち……", drops: drops(["cloudcoat", 3], ["scale", 2], ["healring", 2]) }),
  Object.freeze({ species: "itomakigumo", style: "web", floors: on(1), weight: 1, hpRate: 3, might: 1.45, interval: 3, count: 2, radius: 2, max: 8,
    line: "しゅるしゅる……　ここは　わたしの　巣", drops: drops(["anklet", 3], ["frostwhip", 2], ["thorncloak", 1]) }),
  Object.freeze({ species: "tsuzurabake", style: "mimic", floors: on(1), weight: 1, hpRate: 3, might: 1.4, disguise: "herb",
    line: "がばっ！　ひろいに　きたのが　うんのつき", drops: drops(["bangle", 3], ["healring", 2], ["vanfeather", 2]) }),
  Object.freeze({ species: "haratsuzumi", style: "drum", floors: on(1), weight: 1, hpRate: 2.8, might: 1.25, interval: 2, range: 3, power: 1.5,
    line: "ぽん、ぽこ、ぽん！　はらの　ふるえを　うけてみよ", drops: drops(["anklet", 3], ["cloudcoat", 2], ["scale", 2]) }),
  // 2 階
  Object.freeze({ species: "yobigane", style: "summon", floors: on(2), weight: 1, hpRate: 2.2, might: 1.2, interval: 5, minions: 3,
    line: "ごぉん……　ごぉん……　来たれ、来たれ", drops: drops(["dreammallet", 3], ["pendant", 2], ["vanfeather", 1]) }),
  Object.freeze({ species: "utsushimi", style: "mirror", floors: on(2), weight: 1, interval: 3,
    line: "まっすぐ　来るなら　まっすぐ　返す", drops: drops(["mistrobe", 3], ["frostmail", 2], ["earring", 1]) }),
  Object.freeze({ species: "marunomigame", style: "glutton", floors: on(2), weight: 1, hpRate: 1.8, heal: 0.25, grow: 1.12, turns: 3, cooldown: 6,
    line: "はら……へった……　ぜんぶ　のみこむ", drops: drops(["sash", 3], ["bangle", 2], ["ironmail", 1]) }),
  Object.freeze({ species: "kakashigama", style: "toss", floors: on(2), weight: 1, hpRate: 2.4, might: 1.15, interval: 3, range: 5, power: 1.5, openRate: 1.5,
    line: "かえって　くるぞ。おれの　かまは　かならずな", drops: drops(["pendant", 3], ["ironmail", 2], ["earring", 1]) }),
  // 3 階
  Object.freeze({ species: "yuragi", style: "blink", floors: on(3), weight: 1, might: 1.1, cooldown: 4,
    line: "ゆらり。つかまえられるものなら……", drops: drops(["twinblades", 3], ["thunderspear", 2], ["venomsickle", 1]) }),
  Object.freeze({ species: "hanamori", style: "bloom", floors: on(3), weight: 1, hpRate: 1.6, count: 3, turns: 6, heal: 0.25,
    line: "咲け、咲け。花が咲けば　わたしは　枯れない", drops: drops(["cloverclasp", 3], ["steadfast", 2], ["thorncloak", 1]) }),
  Object.freeze({ species: "ashimoguri", style: "burrow", floors: on(3), weight: 1, hpRate: 1.5, up: 3, down: 2, power: 1.3,
    line: "ずずず……　足もとに　気をつけな", drops: drops(["greatsword", 3], ["lastblade", 2], ["steadfast", 1]) }),
  Object.freeze({ species: "omotegae", style: "mask", floors: on(3), weight: 1, hpRate: 1.9, might: 1, interval: 5, resist: 0.35,
    line: "わらうか、おこるか。つぎの　かおは　どちら？", drops: drops(["cloverclasp", 3], ["twinblades", 2], ["lastblade", 1]) }),
  // 4 階
  Object.freeze({ species: "futatsukage", style: "shade", floors: on(4), weight: 1, hpRate: 2.4, might: 1.05, power: 0.35, interval: 4,
    line: "どちらが　ほんもの？　どちらも　ほんもの", drops: drops(["tumblersuit", 3], ["talisman", 2], ["twinstar", 1]) }),
  Object.freeze({ species: "tamezuchi", style: "charge", floors: on(4), weight: 1, hpRate: 2.3, might: 1.05, turns: 3, power: 1.8, radius: 2, breakAt: 0.15, stun: 2,
    line: "ふぅぅ……　ためて　ためて　ぶちかます", drops: drops(["ogremask", 3], ["starsplitter", 2], ["dawnmail", 1], ["galehalberd", 1]) }),
  Object.freeze({ species: "ayatsuriko", style: "puppet", floors: on(4), weight: 1, hpRate: 2.5, might: 1.2, interval: 6, turns: 3, range: 4,
    line: "あなたの　なかま、ちょっと　かしてね", drops: drops(["warfan", 3], ["dragonmail", 2], ["twinstar", 1]) }),
  Object.freeze({ species: "irekawari", style: "swap", floors: on(4), weight: 1, hpRate: 2.4, might: 1.1, interval: 4, range: 4, radius: 1, power: 2.2,
    line: "さあさあ　ご覧あれ。あなたと　わたし、どちらが　どちら？", drops: drops(["talisman", 3], ["warfan", 2], ["dawnmail", 1]) }),
]);

/**
 * 種族が専用の中ボスならその設定、そうでなければ null。
 * @param {string} species
 * @returns {UniqueMidBoss | null}
 */
export function uniqueMidBoss(species) {
  return UNIQUE_MIDBOSSES.find((u) => u.species === species) ?? null;
}

/** ギミックのログ（name は中ボスか仲間の名前） */
export const MIDBOSS_TEXT = Object.freeze({
  /** @param {string} name */
  web: (name) => `${name}は糸を張りめぐらせた。`,
  /** @param {string} name */
  webbed: (name) => `${name}は糸に絡まった！`,
  /** @param {string} name */
  reveal: (name) => `アイテムだと思ったら、${name}だった！`,
  /** @param {string} hero 大きくなった体に場所をゆずった */
  shoved: (hero) => `ふくらんだ体に、${hero}は押しのけられた`,
  /** @param {string} name */
  turn: (name) => `${name}はこちらへ鏡を向けた。`,
  /** @param {string} name @param {string} who @param {number} damage */
  reflect: (name, who, damage) => `${name}の鏡が攻撃をはね返した！ ${who}に ${damage} のダメージ`,
  /** @param {string} name */
  eat: (name) => `${name}は床のものを丸のみにした！`,
  /** @param {string} name @param {string} ally */
  swallow: (name, ally) => `${name}が${ally}を飲み込んだ！`,
  /** @param {string} ally */
  spit: (ally) => `${ally}が吐き出された。`,
  /** @param {string} name */
  sprout: (name) => `${name}の周りに花の芽が出た。`,
  /** @param {string} name */
  bloom: (name) => `花が咲き、${name}の傷がふさがっていく……`,
  /** @param {string} who */
  pick: (who) => `${who}は花の芽を摘み取った。`,
  /** @param {string} name */
  dive: (name) => `${name}は土の中へ潜った。`,
  rumble: "足もとの土が揺れている……　赤いマスから離れろ！",
  /** @param {string} name */
  rise: (name) => `${name}が足もとから飛び出した！`,
  /** @param {string} name */
  untouchable: (name) => `${name}は土の中で、攻撃が届かない。`,
  /** @param {string} name */
  hollow: (name) => `手応えがない。${name}の影だった！ 影は散った。`,
  /** @param {string} name */
  recall: (name) => `${name}の影がまた現れた。`,
  /** @param {string} name */
  chargeStart: (name) => `${name}は力をため始めた……`,
  /** @param {string} name @param {number} left */
  charging: (name, left) => `${name}は力をためている（あと ${left}）`,
  /** @param {string} name */
  release: (name) => `${name}は鎚を振り下ろした！ 部屋が揺れる！`,
  /** @param {string} name */
  flinch: (name) => `${name}はひるんだ！ ためた力が抜けていく。`,
  /** @param {string} name @param {string} ally */
  puppet: (name, ally) => `${name}が${ally}に糸をかけた！ ${ally}が襲ってくる！`,
  /** @param {string} name */
  drumNear: (name) => `${name}が腹を構えた。すぐそばが危ない！`,
  /** @param {string} name */
  drumFar: (name) => `${name}の次の音は遠くへ響く。ふところへ飛び込め！`,
  /** @param {string} name */
  drum: (name) => `ぽんっ！ ${name}の腹の音が響いた！`,
  /** @param {string} name */
  tossOmen: (name) => `${name}が鎌を振りかぶった！`,
  /** @param {string} name */
  toss: (name) => `${name}が鎌を投げた！`,
  /** @param {string} name */
  tossBack: (name) => `鎌が戻ってくる！ ${name}は今、無防備だ。`,
  /** @param {string} name */
  catch: (name) => `${name}は戻ってきた鎌を受け止めた。`,
  mask: Object.freeze({ anger: "は怒りの面を付けた。通常の攻撃が通りにくい！", smile: "は笑いの面を付けた。技が通りにくい！" }),
  maskHint: Object.freeze({ anger: "怒りの面: 技で攻めよう", smile: "笑いの面: 通常の攻撃で攻めよう" }),
  /** @param {string} name */
  swapOmen: (name) => `${name}が自分の足もとに仕掛けを置いた……何かたくらんでいる。`,
  /** @param {string} name */
  swap: (name) => `${name}と場所が入れ替わった！ 赤いマスから逃げろ！`,
  /** @param {string} name */
  burst: (name) => `${name}の仕掛けがはじけた！`,
  /** @param {string} ally */
  freed: (ally) => `${ally}の糸が切れ、正気に戻った。`,
  /** @param {string} ally @param {number} damage */
  puppetHit: (ally, damage) => `操られた${ally}の攻撃！ ${damage} のダメージ`,
});

/** 中ボス戦の曲（GD 55 章。data/music/boss.js の名前）: 気づいた中ボスが near マス以内に来たら流し、far マスより離れるか倒したら階の曲に戻す */
export const MIDBOSS_MUSIC = Object.freeze({ song: "gatekeeper", near: 8, far: 12 });
