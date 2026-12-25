// 雑魚の種族の追加（6 回目。P48。GD 164 章）: 固有の戦い方（style）を持つ 6 種。種族・戦い方の数値と文言・技・習得候補・図鑑の文をまとめて持つ。動きは core/foe-styles.js と foe-guard.js、絵は sprites/newcomers2.js。

/** @typedef {import("./monsters.js").Species} Species */
/** @typedef {"dash" | "snipe" | "bomb" | "slime" | "stance" | "guard"} FoeStyle dash 直線を予告して突進 / snipe 射線を予告して狙撃 / bomb HP が減ると点火して爆発 / slime 通った床に粘液 / stance 反撃の構え / guard 隣の味方をかばう */

/** @param {Species} s @returns {Readonly<Species>} */
const species = (s) => Object.freeze({ ...s, base: Object.freeze({ ...s.base }), growth: Object.freeze({ ...s.growth }), floors: Object.freeze({ ...s.floors }), themes: Object.freeze([...(s.themes ?? [])]) });

/** @type {readonly Readonly<Species>[]} */
export const NEWCOMER2_SPECIES = Object.freeze([
  species({
    id: "nebarimai", name: "ネバリマイ", lineage: "water", style: "slime", base: { hp: 12, atk: 4, def: 5, spd: 3, luk: 3 }, growth: { hp: 2.8, atk: 1, def: 1.1, spd: 0.3, luk: 0.4 },
    recruitRate: 0.22, exp: 3, floors: { min: 1, max: 2 }, themes: ["mossCave", "sunkenRuins", "palmShore"],
  }),
  species({
    id: "kabaigame", name: "カバイガメ", lineage: "water", style: "guard", base: { hp: 16, atk: 4, def: 6, spd: 2, luk: 3 }, growth: { hp: 3.4, atk: 0.9, def: 1.2, spd: 0.2, luk: 0.4 },
    recruitRate: 0.18, exp: 4, floors: { min: 1, max: 3 }, themes: ["sunkenRuins", "mushroomGrotto", "palmShore"],
  }),
  species({
    id: "tsuppashiri", name: "ツッパシリ", lineage: "beast", style: "dash", base: { hp: 13, atk: 6, def: 4, spd: 5, luk: 3 }, growth: { hp: 2.8, atk: 1.2, def: 0.9, spd: 0.5, luk: 0.4 },
    recruitRate: 0.16, exp: 5, floors: { min: 2, max: 4 }, themes: ["mushroomGrotto", "sandTemple"],
  }),
  species({
    id: "harikaeshi", name: "ハリカエシ", lineage: "insect", style: "stance", base: { hp: 12, atk: 6, def: 5, spd: 4, luk: 4 }, growth: { hp: 2.6, atk: 1.2, def: 1, spd: 0.4, luk: 0.5 },
    recruitRate: 0.15, exp: 5, floors: { min: 2, max: 4 }, themes: ["crystalMine", "sandTemple"],
  }),
  species({
    id: "hazebozu", name: "ハゼボウズ", lineage: "demon", style: "bomb", base: { hp: 14, atk: 6, def: 3, spd: 5, luk: 4 }, growth: { hp: 2.8, atk: 1.2, def: 0.7, spd: 0.5, luk: 0.5 },
    recruitRate: 0.14, exp: 5, floors: { min: 3, max: 4 }, themes: ["emberRift"],
  }),
  species({
    id: "toomegane", name: "トオメガネ", lineage: "machine", style: "snipe", trait: "shooter", base: { hp: 11, atk: 7, def: 4, spd: 3, luk: 5 }, growth: { hp: 2.5, atk: 1.3, def: 0.8, spd: 0.3, luk: 0.6 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 5 }, themes: ["sandTemple", "oldCastle", "starShrine", "gearKeep"],
  }),
]);

/**
 * 戦い方の数値。range マス数、power 攻撃の倍率、rest 次に使うまでのターン、turns 続くターン。
 * dash.stun: 壁にぶつかって動けないターン。bomb.at: 点火する HP の割合。slime.bind: 足止めの値（そのターンの終わりに 1 減る）、max: 床に残る数。guard.share: 引き受ける割合、minHp: 仲間がかばうのをやめる HP の割合
 */
export const FOE_STYLES = Object.freeze({
  dash: Object.freeze({ range: 5, power: 1.5, stun: 2, rest: 4 }),
  snipe: Object.freeze({ range: 6, power: 1.6, rest: 4 }),
  bomb: Object.freeze({ at: 0.5, turns: 2, radius: 1, power: 1.8 }),
  slime: Object.freeze({ turns: 12, bind: 2, max: 6 }),
  stance: Object.freeze({ range: 2, turns: 2, power: 1, rest: 3 }),
  guard: Object.freeze({ share: 0.5, minHp: 0.25 }),
});

/** 仲間になったときの戦い方の数値。dash.stun: 壁に叩きつけた敵が動けないターン、bomb.keep: 爆発のあとに残る HP の割合、bomb.sleep: 休むターン */
export const ALLY_STYLES = Object.freeze({
  dash: Object.freeze({ rest: 5, stun: 1 }),
  snipe: Object.freeze({ rest: 4 }),
  bomb: Object.freeze({ at: 0.5, rest: 20, keep: 0.5, sleep: 2 }),
  stance: Object.freeze({ power: 0.8, rest: 4 }),
});

/** 仲間が固有の戦い方で使う技（習得はしない） @type {Readonly<Record<"dash" | "snipe" | "bomb", Readonly<import("./skills.js").Skill>>>} */
export const STYLE_SKILLS = Object.freeze({
  dash: Object.freeze({ id: "headlong", name: "岩頭の突進", kind: "ranged", power: 1.4, range: 4, leap: true, push: 2, cooldown: 5, desc: "まっすぐ 4 マス先までの敵へ突っ込み、2 マス押し飛ばす（攻撃 ×1.4）。壁にぶつけると 1 ターン動けなくする" }),
  snipe: Object.freeze({ id: "longshot", name: "見通しの一射", kind: "ranged", power: 1.8, range: 6, cooldown: 4, desc: "1 ターン狙いをつけ、まっすぐ 6 マス先までの敵を撃ちぬく（攻撃 ×1.8）" }),
  bomb: Object.freeze({ id: "lastspark", name: "捨て身の大花火", kind: "area", power: 2, cooldown: 20, desc: "周りの敵すべてを爆発に巻き込む（攻撃 ×2）。残りの HP が半分になり、しばらく休む" }),
});

/** ログの文 */
export const STYLE_TEXT = Object.freeze({
  /** @param {string} name */
  dash: (name) => `${name}は地面をかいて、突進の構えをとった！ まっすぐ走ってくる。`,
  /** @param {string} name */
  crash: (name) => `${name}は壁に激突して目を回した！`,
  /** @param {string} name */
  snipe: (name) => `${name}は長い筒で狙いをつけた！ 射線から離れよう。`,
  /** @param {string} name */
  missed: (name) => `${name}の弾は空を切った。`,
  /** @param {string} name */
  light: (name) => `${name}の導火線に火がついた！ 2 ターン後に爆発する。`,
  /** @param {string} name */
  burst: (name) => `${name}は大爆発した！`,
  /** @param {string} name @param {number} damage */
  caught: (name, damage) => `${name}も爆発に巻き込まれ、${damage} のダメージ！`,
  /** @param {string} name @param {number} turns */
  stance: (name, turns) => `${name}は針を広げて構えた。隣から打つとはね返される。${turns} ターン待つか、離れて攻撃しよう。`,
  /** 敵のメニュー（GD 228 章） @param {number} left 残りのターン */
  stanceMenu: (left) => `構え（あと ${left} ターン）: 隣から打つとはね返される。待つか、離れて攻撃しよう。`,
  stanceAttack: "攻撃（はね返される）",
  /** @param {string} name @param {string} who @param {number} damage */
  counter: (name, who, damage) => `${name}の針がやり返した！ ${who}に ${damage} のダメージ`,
  /** @param {string} name @param {string} who @param {number} damage */
  guard: (name, who, damage) => `${name}が${who}をかばい、${damage} のダメージを引き受けた。`,
  /** @param {string} name */
  slimed: (name) => `${name}は粘液に足を取られた！`,
  /** @param {string} name */
  aim: (name) => `${name}はじっと狙いをつけている。`,
  /** @param {string} name */
  rest: (name) => `${name}は燃えつきて、少し眠った。`,
});

/** ぬし専用の特技と、固有の戦い方の技 @type {import("./skills.js").Skill[]} */
export const NEWCOMER2_SKILLS = [
  ...Object.values(STYLE_SKILLS),
  { id: "nNebarimai", name: "虹色の大粘液", kind: "status", ail: "bind", range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体を粘る液で 4 ターン足止めする。ぬし専用" },
  { id: "nKabaigame", name: "千年甲羅の陣", kind: "buff", buff: { atk: 1, def: 1.7 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の防御を 5 ターン 1.7 倍。ぬし専用" },
  { id: "nTsuppashiri", name: "岩砕きの大突進", kind: "strike", power: 2, push: 2, cooldown: 4, desc: "隣の敵を岩の額で突き上げ、2 マス押し飛ばす（攻撃 ×2）。ぬし専用" },
  { id: "nHarikaeshi", name: "千本針の扇", kind: "area", power: 1.5, cooldown: 4, desc: "周りの敵すべてに広げた針を突き立てる（攻撃 ×1.5）。ぬし専用" },
  { id: "nHazebozu", name: "終わらない花火", kind: "area", power: 1.6, ail: "burn", cooldown: 5, desc: "周りの敵すべてを火花の渦に巻き込む（攻撃 ×1.6）。当たると炎上 +1。ぬし専用" },
  { id: "nToomegane", name: "地平の果ての一射", kind: "ranged", power: 1.8, range: 5, cooldown: 4, desc: "まっすぐ 5 マス先までの敵を撃ちぬく（攻撃 ×1.8）。ぬし専用" },
];

/** 種族ごとの習得候補（ほかに skills3.js の TRICK_LEARNERS から 1 つずつ） @type {Record<string, { learn: readonly { id: string, level: number }[] }>} */
export const NEWCOMER2_LEARNSETS = {
  nebarimai: { learn: [{ id: "shell", level: 3 }, { id: "dewshot", level: 5 }, { id: "venom", level: 7 }] },
  kabaigame: { learn: [{ id: "shell", level: 2 }, { id: "stonewall", level: 5 }, { id: "clearwater", level: 7 }] },
  tsuppashiri: { learn: [{ id: "pounce", level: 2 }, { id: "rockbreak", level: 5 }, { id: "rally", level: 7 }] },
  harikaeshi: { learn: [{ id: "needle", level: 3 }, { id: "venom", level: 5 }, { id: "stonewall", level: 8 }] },
  hazebozu: { learn: [{ id: "sparks", level: 1 }, { id: "darkflame", level: 5 }, { id: "firering", level: 8 }] },
  toomegane: { learn: [{ id: "glintshot", level: 1 }, { id: "zap", level: 4 }, { id: "heatray", level: 7 }] },
};

/** スキルの id → 属性 @type {Readonly<Record<string, import("./skill-fx.js").Element>>} */
export const NEWCOMER2_ELEMENTS = Object.freeze({
  headlong: "earth", longshot: "light", lastspark: "fire",
  nNebarimai: "water", nKabaigame: "water", nTsuppashiri: "earth", nHarikaeshi: "blade", nHazebozu: "fire", nToomegane: "light",
});

/** 種族 id → ぬしの特技 @type {Readonly<Record<string, string>>} */
export const NEWCOMER2_NUSHI_SKILLS = Object.freeze({
  nebarimai: "nNebarimai", kabaigame: "nKabaigame", tsuppashiri: "nTsuppashiri", harikaeshi: "nHarikaeshi", hazebozu: "nHazebozu", toomegane: "nToomegane",
});

/** 図鑑の文 @type {Readonly<Record<string, string>>} */
export const NEWCOMER2_DESC = Object.freeze({
  nebarimai: "虹色の殻の巻貝。這った跡の粘液は、踏んだ者の足を止める。仲間になると、敵の足だけを止めてくれる。",
  kabaigame: "盾の形の甲羅を持つカメ。隣の味方が受けるダメージを半分引き受ける。仲間になると、隣の主人公や仲間をかばう。",
  tsuppashiri: "岩の額を持つ猪。まっすぐ突っ込み、よけられると壁にぶつかって目を回す。仲間になると、敵を壁に叩きつける。",
  harikaeshi: "扇のような針を持つ虫。構えている間に隣から打つと、はね返される。仲間になると、打たれたときにやり返す。",
  hazebozu: "頭に導火線の生えた火種の小悪魔。傷つくと火がつき、敵も味方も巻き込んで爆発する。仲間になっても、追い込まれるとはじける。",
  toomegane: "長い筒を載せた三脚の機械。狙いをつけてから、はるか遠くを撃ちぬく。射線を外せば怖くない。",
});
