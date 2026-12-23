// おすすめのクラス（GD 232 章）の重み・しきい値・文言。計算は core/class-advice.js。

/** @typedef {import("./classes.js").ClassId} ClassId */
/** クラスごとの点（書かないクラスは 0） @typedef {Readonly<Partial<Record<ClassId, number>>>} Points */

/**
 * 計算の決まり: level 能力を比べる Lv、iv 全種の平均に使う個体値、owned・learnable 持っている技と習得候補の重み、
 * skillPad 技の重みの合計に足す数（技が少ないほど控えめに見る）、skillScale 技の点の倍率、
 * balanced 1 位と 3 位の差がこれ未満ならバランス型、pair 1 位と 2 位の差がこれ未満なら 2 つ、reasons 出す理由の数、
 * reasonMin 2 つ目の理由は、点がこれ以上のものだけ出す
 */
export const CLASS_ADVICE = Object.freeze({
  level: 15, iv: 7.5, owned: 2, learnable: 1, skillPad: 1, skillScale: 2, balanced: 0.45, pair: 0.3, reasons: 2, reasonMin: 0.2,
});

/** 能力の偏り（全種の平均からの差）→ クラスの点。サポートは能力では決めない @type {Readonly<Record<"hp" | "atk" | "def" | "spd", Points>>} */
export const STAT_POINTS = Object.freeze({
  hp: { tank: 0.5 }, def: { tank: 0.5 }, atk: { attacker: 0.7 }, spd: { attacker: 0.3 },
});

/** 技の効果 → クラスの点。1 つの技に 2 つ以上当てはまれば足す（当てはめ方は core/class-advice.js の skillEffects） */
export const EFFECT_POINTS = Object.freeze({
  attack: /** @type {Points} */ ({ attacker: 1 }),
  pull: /** @type {Points} */ ({ tank: 0.6 }),
  drain: /** @type {Points} */ ({ tank: 0.2 }),
  heal: /** @type {Points} */ ({ support: 1 }),
  weaken: /** @type {Points} */ ({ support: 1 }),
  guardSelf: /** @type {Points} */ ({ tank: 1 }),
  guardParty: /** @type {Points} */ ({ tank: 1, support: 0.6 }),
  cheer: /** @type {Points} */ ({ support: 1 }),
  ail: /** @type {Points} */ ({ support: 0.6, attacker: 0.2 }),
  bind: /** @type {Points} */ ({ tank: 0.4 }),
  move: /** @type {Points} */ ({}),
});
/** @typedef {keyof typeof EFFECT_POINTS} SkillEffect */

const TANK = Object.freeze({ tank: 0.4 });
const ATTACKER = Object.freeze({ attacker: 0.4 });
const SUPPORT = Object.freeze({ support: 0.4 });
const NONE = Object.freeze({});

/** 特性 → クラスの点。守る・引きつける・はね返すはタンク、味方を助けるはサポート、攻撃を伸ばすはアタッカー、どれでもなければ空 @type {Readonly<Record<import("./talents.js").TalentId, Points>>} */
export const TALENT_POINTS = Object.freeze({
  mirror: TANK, carapace1: TANK, carapace2: TANK, pressure1: TANK, pressure2: TANK,
  formationGuard: TANK, formationLure: TANK, magnetPull: TANK, marbleStand: TANK,
  wrath: ATTACKER, leech: ATTACKER, feast1: ATTACKER, feast2: ATTACKER, formationLink: ATTACKER, formationDive: ATTACKER,
  formationCover: ATTACKER, formationFang: ATTACKER, sunRush: ATTACKER, graveWatch: ATTACKER, dawnOath: ATTACKER,
  cocoon1: SUPPORT, cocoon2: SUPPORT, cocoon3: SUPPORT, formationShelter: SUPPORT, formationVeil: SUPPORT, formationHeal: SUPPORT,
  formationCheer: SUPPORT, formationLight: SUPPORT, rootRest: SUPPORT, laurelLead: SUPPORT, waveVeil: SUPPORT, oliveGift: SUPPORT,
  lyreBeat: SUPPORT, nightGuide: SUPPORT, starLink: SUPPORT,
  rebirth: NONE, windread1: NONE, windread2: NONE, formationShade: NONE, formationWeb: NONE, formationGather: NONE,
});

/** 固有の戦い方 → クラスの点（書かないものは 0） @type {Readonly<Record<string, Points>>} */
export const STYLE_POINTS = Object.freeze({ stance: TANK });

/** 理由の id → 文。〜Lean は、その個体の中では目立つが、全種の平均よりは低い能力 */
export const REASON_TEXT = Object.freeze({
  hp: "HPが高い", def: "防御が高い", atk: "攻撃が高い", spd: "動きが速い",
  hpLean: "能力はHP寄り", defLean: "能力は防御寄り", atkLean: "能力は攻撃寄り", spdLean: "能力は速さ寄り",
  attack: "攻撃の技", pull: "引き寄せる技", drain: "吸収の技", heal: "回復の技", weaken: "敵を弱らせる技", guardSelf: "守りの技", guardParty: "味方を守る技",
  cheer: "味方を強くする技", ail: "状態異常の技", bind: "足止めの技", move: "移動の技",
  talentTank: "守りの特性", talentAttacker: "攻撃の特性", talentSupport: "味方を助ける特性", style: "やり返す構え",
  balanced: "どのクラスでも活躍できる",
});
/** @typedef {keyof typeof REASON_TEXT} ReasonId */

const BALANCED = "バランス型";

export const ADVICE_TEXT = Object.freeze({
  /** 素材を選ぶ画面の 1 行（クラスの印と名前の間では折り返さない） @param {readonly { mark: string, name: string }[]} classes 空ならバランス型 */
  recommend: (classes) => `おすすめ: ${classes.length ? classes.map((c) => `${c.mark}\u00a0${c.name}`).join(" / ") : BALANCED}`,
  /** @param {readonly ReasonId[]} reasons */
  reasons: (reasons) => reasons.map((id) => REASON_TEXT[id]).join("・"),
  /** クラスを選ぶ画面の 1 行 @param {boolean} balanced @param {string} reasons */
  line: (balanced, reasons) => (balanced ? `${BALANCED}: ${reasons}` : `おすすめの理由: ${reasons}`),
});
