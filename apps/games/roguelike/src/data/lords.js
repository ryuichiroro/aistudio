// ぬし専用モンスター（GD 91 章）: 通常のぬしとは別に、まれに階の 1 部屋を住みかにする 5 体。種族・予告攻撃・特技・文言。動きは core/lords.js、装備は data/lord-gear.js。

/** @typedef {"breath" | "laser" | "reap" | "vortex" | "meteor"} LordStyle breath 扇形の炎 / laser 十字と斜めの光線を続けて / reap 安全な場所のほか全部 / vortex 引き寄せて周りを押しつぶす / meteor 足元とあちこちに星 */
/**
 * @typedef {object} Lord
 * @property {string} species
 * @property {LordStyle} style
 * @property {number} power 予告攻撃の威力（攻撃の倍率）
 * @property {number} interval 予告攻撃のあと、次の予告までのターン
 * @property {number} delay 予告してから当たるまでに主人公が動けるターン
 * @property {string} gear 必ず落とす専用の装備（data/lord-gear.js）
 * @property {string} line 目覚めたときの台詞
 * @property {string} omen 予告のログ
 * @property {string} blast 当たるときのログ
 */

/**
 * rate 階に入ったときに住みつく確率、floors 出る階、levelBonus Lv = 階 + これ、statScale 能力値の倍率（階層の倍率に重ねる）、hpRate HP だけの倍率（敵の HP の倍率に重ねる）、
 * room 住みかに要る広さ、rage HP がこの割合以下で怒る（予告攻撃の威力 ×ragePower・間隔 −1）、allyRate 予告攻撃が仲間に与える割合（仲間は自分でよけられない）、heal 部屋にだれもいない間の 1 ターンの回復、
 * warnDistance 住みかまで道のりでこのマス数以内に近づくと警告、vortex 引き寄せるマス数と当たる半径、meteor 部屋のマスのうち星が落ちる割合、safe 安全な場所の数、debug 開発用の始め方の階と Lv
 */
export const LORD = Object.freeze({
  rate: 0.05, floors: Object.freeze({ min: 2, max: 4 }), levelBonus: 2, statScale: 0.85, hpRate: 1.8,
  room: Object.freeze({ w: 7, h: 6 }), rage: 0.5, ragePower: 1.2, allyRate: 0.5, heal: 0.1, warnDistance: 8,
  vortex: Object.freeze({ pull: 2, radius: 2 }), meteor: 0.3, safe: 2,
  debug: Object.freeze({ floor: 3, level: 12 }),
});

/** @type {readonly Readonly<Lord>[]} */
export const LORDS = Object.freeze([
  Object.freeze({ species: "bargrea", style: "breath", power: 1.5, interval: 3, delay: 2, gear: "lordblade",
    line: "……我が眠りを破るか。灰も残らぬと思え。", omen: "胸に獄炎が渦巻いた。炎の前から離れろ！", blast: "獄炎の息が吹き荒れた！" }),
  Object.freeze({ species: "algadon", style: "laser", power: 1.3, interval: 4, delay: 1, gear: "lordheart",
    line: "侵入者ヲ確認。排除ヲ開始スル。", omen: "砲口が赤く光った。光線の筋から外れろ！", blast: "光線が部屋を切り裂いた！" }),
  Object.freeze({ species: "necrovas", style: "reap", power: 1.9, interval: 4, delay: 3, gear: "lordscythe",
    line: "名を告げよ。墓碑に刻んでやろう。", omen: "大鎌が振り上がった。赤く光っていない場所へ逃げ込め！", blast: "大鎌が部屋じゅうの命を刈り取る！" }),
  Object.freeze({ species: "abyssgar", style: "vortex", power: 1.6, interval: 4, delay: 2, gear: "lordscale",
    line: "……ゴボ……ゴボゴボ……", omen: "大渦に引き寄せられる。体から 3 マス離れろ！", blast: "渦がすべてを押しつぶした！" }),
  Object.freeze({ species: "diazeal", style: "meteor", power: 1.4, interval: 2, delay: 1, gear: "lordmantle",
    line: "余の星空へようこそ。落ちる星の数だけ、生きてみせよ。", omen: "呼び声に星が応えた。足元の赤い光から離れろ！", blast: "星が降り注いだ！" }),
]);

/**
 * ぬし専用モンスターの戦い方（ほかの種族なら undefined）。
 * @param {string} species
 * @returns {Readonly<Lord> | undefined}
 */
export function lordInfo(species) {
  return LORDS.find((l) => l.species === species);
}

/** @param {string} id @param {string} name @param {string} lineage @param {number[]} b @param {number[]} g @returns {Readonly<import("./monsters.js").Species>} */
const species = (id, name, lineage, b, g) => Object.freeze({
  id, name, lineage, recruitRate: 0, exp: 80, floors: LORD.floors, unique: true, lord: true,
  base: Object.freeze({ hp: b[0], atk: b[1], def: b[2], spd: b[3], luk: b[4] }), growth: Object.freeze({ hp: g[0], atk: g[1], def: g[2], spd: g[3], luk: g[4] }),
});

/** 基礎値と成長率は HP・攻撃・防御・速さ・運の順 @type {readonly Readonly<import("./monsters.js").Species>[]} */
export const LORD_SPECIES = Object.freeze([
  species("bargrea", "獄焔竜バルグレア", "beast", [36, 14, 8, 5, 4], [4.7, 2.4, 1.2, 0.5, 0.5]),
  species("algadon", "天砕機神アルガドン", "machine", [42, 13, 11, 4, 2], [5.2, 2.3, 1.6, 0.4, 0.2]),
  species("necrovas", "冥葬王ネクロヴァス", "spirit", [36, 15, 7, 6, 5], [4.6, 2.7, 1.1, 0.6, 0.6]),
  species("abyssgar", "深淵主アビスガル", "water", [48, 13, 9, 4, 3], [5.8, 2.3, 1.3, 0.4, 0.4]),
  species("diazeal", "星喰魔皇ディアゼル", "demon", [42, 15, 9, 6, 6], [5, 2.7, 1.3, 0.6, 0.6]),
]);

/** 専用の特技（仲間になっても使う） @type {import("./skills.js").Skill[]} */
export const LORD_SKILLS = [
  { id: "lordFire", name: "獄炎の大顎", kind: "strike", power: 2.0, ail: "burn", cooldown: 4, desc: "隣の敵に燃える大顎で食らいつく（攻撃 ×2.0）。当たると炎上 +1。バルグレア専用" },
  { id: "lordBeam", name: "天砕砲", kind: "ranged", power: 2.2, range: 5, cooldown: 4, desc: "まっすぐ 5 マス先までの敵を光の砲で撃つ（攻撃 ×2.2）。味方越しにも届く。アルガドン専用" },
  { id: "lordReap", name: "魂刈り", kind: "area", power: 1.8, drain: 0.5, cooldown: 4, desc: "周りの敵すべてを大鎌で刈る（攻撃 ×1.8）。与えたダメージの半分だけ回復。ネクロヴァス専用" },
  { id: "lordTide", name: "深淵の抱擁", kind: "strike", power: 1.8, ail: "poison", turns: 5, drain: 0.3, cooldown: 4, desc: "隣の敵を触手で締め上げ、5 ターン毒にする（攻撃 ×1.8）。与えたダメージの 3 割だけ回復。アビスガル専用" },
  { id: "lordStar", name: "星喰らい", kind: "area", power: 2.2, cooldown: 4, desc: "周りの敵すべてに星のかけらを落とす（攻撃 ×2.2）。ディアゼル専用" },
];

/** @type {Record<string, { learn: readonly { id: string, level: number }[], fixed: readonly string[] }>} */
export const LORD_LEARNSETS = {
  bargrea: { learn: [{ id: "demonroar", level: 8 }], fixed: ["lordFire", "heatray", "tailwhip"] },
  algadon: { learn: [{ id: "clearwater", level: 8 }], fixed: ["lordBeam", "bulwark", "steam"] },
  necrovas: { learn: [{ id: "wiltsong", level: 8 }], fixed: ["lordReap", "darkflame", "soulbite"] },
  abyssgar: { learn: [{ id: "clearwater", level: 8 }], fixed: ["lordTide", "perfume", "dewshot"] },
  diazeal: { learn: [{ id: "cursemark", level: 8 }], fixed: ["lordStar", "darkflame", "demonroar"] },
};

/** 特技 → 属性（演出の見た目） */
export const LORD_ELEMENTS = /** @type {const} */ ({ lordFire: "fire", lordBeam: "thunder", lordReap: "dark", lordTide: "water", lordStar: "light" });

/** 図鑑の説明 */
export const LORD_DESC = Object.freeze({
  bargrea: "獄炎を胸に宿す大竜。吐く息は扇のように広がる。背後か真横へ回れた者だけが、次の一手を打てる。",
  algadon: "天を砕くために造られた機神。光線は十字、続けて斜め。どちらの筋からも外れる場所が、必ずある。",
  necrovas: "骸の冠を戴く死者の王。大鎌のひと振りは部屋をなぎ払う。刃の届かない、わずかな場所を探せ。",
  abyssgar: "光の届かない底に棲む大口の主。渦で獲物を引き寄せ、押しつぶす。引かれたら、すぐに離れること。",
  diazeal: "星を喰らう魔族の皇。立ち止まった者の頭上から、順に星を落としていく。",
});

/** 危険度: 倒すまでの手数が、倒されるまでの手数の over 倍を超えたらその文言（大きい順） */
export const LORD_DANGER = Object.freeze([
  Object.freeze({ over: 5, stars: 5, label: "今の力では、まず勝てない。" }),
  Object.freeze({ over: 2.5, stars: 4, label: "とても危険だ。引き返したほうがいい。" }),
  Object.freeze({ over: 1.2, stars: 3, label: "危険だ。準備を整えてから挑みたい。" }),
  Object.freeze({ over: 0, stars: 2, label: "今の力なら、勝ち目がある。" }),
]);

/** ログの文言 */
export const LORD_TEXT = Object.freeze({
  /** 姿を見る（対面の窓を読む）までの名前（core/monster.js の monsterName） */
  unknown: "何者か",
  arrive: "この階の奥に、とてつもなく強いものが棲んでいる……。住みかは地図の印の場所だ。",
  /** @param {string} name @param {number} stars */
  warn: (name, stars) => `⚠ 危険！ この先は${name}の住みかだ（危険度 ${"★".repeat(stars)}${"☆".repeat(5 - stars)}）`,
  /** @param {string} name @param {string} text */
  act: (name, text) => `${name}の${text}`,
  /** @param {string} name @param {string} line */
  line: (name, line) => `${name}「${line}」`,
  /** @param {string} name */
  rage: (name) => `${name}が怒り狂った！ 攻撃がさらに激しくなる！`,
  /** 図鑑の名前のうしろ */
  tag: "ぬし専用",
});
