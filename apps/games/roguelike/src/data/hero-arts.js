// 主人公の大技（GD 249.5）: 専用技のあとに、同じボタンをもう一度押すと 1 回だけ出る技。主人公ごとに 2 つあり、1 つだけ覚える。2 つの強さの細かい比較は、これから（docs/BALANCE.md の HERO4D）。
// 枠（player.skills）には入らず、覚えた id は player.art、使ったあとの待ちの残りは player.artCd に持つ。どう効くかは art.kind で決まり（core/hero-arts.js）、主人公の id は見ない。

/** 大技の効き方: strike 向きの隣の 1 体、around 隣り合う敵すべて、gale 追い風の仲間の隣の敵を 2 人で、breath 続く回復、beat 最大 HP を増やす、hunt けしかけた敵へ仲間全員で @typedef {"strike" | "around" | "gale" | "breath" | "beat" | "hunt"} ArtKind */
/** ally は続けて打つ仲間の攻撃の倍率（gale）、rate は最大 HP の倍率（beat） @typedef {Readonly<{ kind: ArtKind, ally?: number, rate?: number }>} ArtRule */
/** 大技 1 つ: 技としての値、短い 1 行、属性（一覧での色）、専用技の斬撃の軌跡。大技の演出と音は art-fx.js @typedef {Readonly<{ skill: Readonly<import("./skills.js").Skill>, brief: string, element: import("./skill-fx.js").Element, slash?: import("./heroes.js").Slash }>} HeroArt */

/** 覚える Lv の幅（冒険のシードで決まる）と、専用技のあとの受付のターン数。salt は、冒険の乱数と別の列にするための値 */
export const ART_RULES = Object.freeze({ from: 5, to: 10, window: 3, salt: 0x5ca1ab1e });

const percent = (/** @type {number} */ n) => Math.round(n * 100);
/** @param {Omit<import("./skills.js").Skill, "heroOnly">} skill @returns {Readonly<import("./skills.js").Skill>} */
const art = (skill) => Object.freeze({ ...skill, heroOnly: true });

const FLASH = art({ id: "silverflash", name: "銀閃", kind: "strike", power: 2.5, cooldown: 12, art: { kind: "strike" }, desc: "向きを選び、隣の敵 1 体を鋭く斬る（攻撃 ×2.5）。斬り込みも働く" });
const MOON = art({ id: "fullmoon", name: "円月", kind: "area", range: 1, power: 1.5, stagger: true, cooldown: 12, art: { kind: "around" }, desc: "隣り合う敵すべてを斬り（攻撃 ×1.5）、当たった敵を 1 ターンひるませる。中ボスとボスもひるむ" });
const CHAIN = art({ id: "galechain", name: "風の連撃", kind: "strike", power: 1.2, cooldown: 12, art: { kind: "gale", ally: 1.8 }, desc: "追い風で入れ替わった仲間の隣の敵 1 体を、自分（攻撃 ×1.2）、仲間（攻撃 ×1.8）の順に斬る。離れていても届き、反撃は受けない。仲間が眠っていれば、自分だけが斬る" });
const BREATH = art({ id: "leafbreath", name: "若葉の息吹", kind: "partyHeal", power: 0.2, turns: 3, cooldown: 18, art: { kind: "breath" }, desc: "使ったターンから 3 回、ターンの終わりに自分と仲間全員の HP を最大の 20% 回復する。重ねがけはしない" });
const BEAT = art({ id: "packbeat", name: "群れの鼓動", kind: "buff", turns: 5, cooldown: 20, art: { kind: "beat", rate: 2 }, desc: "5 ターンの間、自分と仲間全員の最大 HP と今の HP を 2 倍にする。切れると、減り具合の割合のまま元に戻る。途中で加わった仲間には掛からない" });
const HUNT = art({ id: "huntcall", name: "狩りの号令", kind: "strike", power: 1.0, cooldown: 15, art: { kind: "hunt" }, desc: "けしかけた敵に、眠っていない仲間全員が並び順に 1 回ずつ攻撃する（攻撃 ×1.0）。距離や壁は問わず、反撃は受けない。作戦が「ついてきて」の仲間も加わる" });

/** @type {readonly HeroArt[]} */
export const SWORD_ARTS = Object.freeze([
  Object.freeze({ skill: FLASH, brief: `隣の敵 1 体に攻撃 ×${FLASH.power}`, element: "blade" }),
  Object.freeze({ skill: MOON, brief: `隣の敵すべてに攻撃 ×${MOON.power}、ひるませる`, element: "blade" }),
]);
/** @type {readonly HeroArt[]} */
export const GALE_ARTS = Object.freeze([
  Object.freeze({ skill: CHAIN, brief: "入れ替わった仲間と、敵 1 体を続けて斬る", element: "wind" }),
  Object.freeze({ skill: BREATH, brief: `${BREATH.turns} 回、全員の HP を ${percent(BREATH.power ?? 0)}% ずつ回復`, element: "leaf" }),
]);
/** @type {readonly HeroArt[]} */
export const PACK_ARTS = Object.freeze([
  Object.freeze({ skill: BEAT, brief: `${BEAT.turns} ターン、全員の HP を ${BEAT.art?.rate} 倍にする`, element: "sound" }),
  Object.freeze({ skill: HUNT, brief: "けしかけた敵を、仲間全員が 1 回ずつ攻撃", element: "sound" }),
]);

/** 大技の文言 */
export const ART_TEXT = Object.freeze({
  /** 覚える窓の見出し */
  title: "大技を 1 つ選ぶ",
  /** @param {string} skill 専用技 */
  hint: (skill) => `「${skill}」のあと ${ART_RULES.window} ターンの間、同じボタンでもう 1 回だけ出せる{（番号キー）}`,
  label: "大技",
  none: `Lv ${ART_RULES.from}〜${ART_RULES.to} のどこかで、2 つから 1 つを選ぶ`,
  /** @param {readonly string[]} names */
  noneText: (names) => `専用技のあとに同じボタンをもう一度押すと出る技。Lv ${ART_RULES.from}〜${ART_RULES.to} のどこかのレベルアップで、${names.map((n) => `「${n}」`).join("か")}を覚える`,
  /** 次に使えるまで（短縮を入れたターン数） @param {number} turns */
  wait: (turns) => `使うと、次に使えるまで ${turns} ターン`,
  /** 待ちの間、専用技のボタンの隅に出す残り @param {number} turns */
  badge: (turns) => `大技${turns}`,
  /** 待ちの間の説明 @param {string} name @param {number} turns */
  waiting: (name, turns) => `大技「${name}」は、あと ${turns} ターン待つ`,
  /** ステータスの全文 @param {Readonly<import("./skills.js").Skill>} skill @param {string} own 専用技 @param {number} wait 短縮を入れた待ち */
  text: (skill, own, wait) => `${skill.desc}。「${own}」を使った次のターンから ${ART_RULES.window} ターンの間、同じボタンで 1 回だけ出せる。${ART_TEXT.wait(wait)}。「${own}」の待ちは変わらない`,
  /** 受付中のボタンの説明 @param {Readonly<import("./skills.js").Skill>} skill @param {number} left @param {string} own @param {number} wait 短縮を入れた待ち */
  tip: (skill, left, own, wait) => `大技「${skill.name}」（あと ${left} ターン）\n${skill.desc}\n${ART_TEXT.wait(wait)}\n1 回使うか、受付が終わると「${own}」に戻る`,
  /** 受付の残り（ボタンの中） @param {number} left */
  left: (left) => `あと${left}`,
  /** @param {string} name 主人公 @param {string} skill */
  learned: (name, skill) => `${name}は大技「${skill}」を身につけた！`,
  /** @param {string} own @param {string} skill */
  opened: (own, skill) => `${own}に続けて、大技「${skill}」が出せる。`,
  /** 受付の間に待ちが明けるとき @param {string} own @param {string} skill @param {number} turns */
  openedLater: (own, skill, turns) => `${own}に続けて、あと ${turns} ターン待てば、大技「${skill}」が出せる。`,
  /** 使えない理由 @param {string} skill */
  aroundNone: (skill) => `隣に敵がいないので、${skill}は使えない。`,
  /** @param {string} skill */
  galeAlone: (skill) => `追い風で入れ替わった仲間がいないので、${skill}は使えない。`,
  /** @param {string} name 仲間 */
  galeNone: (name) => `${name}の隣に、斬れる敵がいない。`,
  /** @param {string} skill */
  huntGone: (skill) => `けしかけた敵がもういないので、${skill}は使えない。`,
  /** @param {string} name 敵 */
  huntHeld: (name) => `今は、仲間が${name}を攻撃できない。`,
  /** @param {string} skill */
  huntAlone: (skill) => `攻撃できる仲間がいないので、${skill}は使えない。`,
  /** 敵のメニューに出す、使えない短い理由 */
  menu: Object.freeze({
    apart: "隣にいない", noSwap: "入れ替わった仲間がいない", held: "今は仲間が攻撃できない", notQuarry: "けしかけた敵ではない", noAlly: "攻撃できる仲間がいない",
    /** @param {string} name 仲間 */
    notBeside: (name) => `${name}の隣にいない`,
  }),
  /** 風の連撃の相手選びの見出し */
  who: "どの敵を斬る？",
  /** @param {string} skill @param {number} turns */
  breath: (skill, turns) => `${skill}。ターンの終わりに ${turns} 回、みんなの HP が回復する。`,
  /** @param {string} skill */
  breathed: (skill) => `${skill}で、みんなの HP が回復した。`,
  /** @param {number} rate @param {number} turns */
  beat: (rate, turns) => `${turns} ターンの間、みんなの HP が ${rate} 倍になった。`,
  beatEnd: "群れの鼓動が静まり、HP が元に戻った。",
});
