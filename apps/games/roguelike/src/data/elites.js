// 特殊個体のぬし（GD 277 章）: ぬしの巣窟の中ボス。能力の倍率と、種族ごとの二つ名・強化技・色・文言。決まりは core/elite.js、本気の予告は core/elite-fury.js。
// ふつうのぬし（data/nushi.js）とは別のもの。中ボスを足したら ELITES に 1 件足す。

/**
 * hpRate・power: 同じ階の中ボスに掛ける倍率（HP と、攻撃・防御）。仲間になったら外れる。furyAt: HP がこの割合以下で、1 回だけ本気の技を予告する
 */
export const ELITE = Object.freeze({ hpRate: 1.5, power: 1.2, furyAt: 0.5 });

/**
 * from はもとの技、id・name・desc は強化技、change は技の変える所（1 か所だけ）、colors はもとの絵のパレットの置き換え（記号 → 色）。
 * @typedef {Readonly<{ title: string, from: string, id: string, name: string, desc: string, change: Partial<import("./skills.js").Skill>, colors: Readonly<Record<string, string>> }>} Elite
 */

/** @param {string} title @param {[from: string, id: string, name: string, desc: string]} skill @param {Elite["change"]} change @param {Record<string, string>} colors @returns {Elite} */
const elite = (title, [from, id, name, desc], change, colors) => Object.freeze({ title, from, id, name, desc, change: Object.freeze(change), colors: Object.freeze(colors) });

/** 種族 → 特殊個体 @type {Readonly<Record<string, Elite>>} */
export const ELITES = Object.freeze({
  // 1 階
  wakaremochi: elite("幾重のぬし", ["mochislam", "eMochislam", "大もち落とし", "隣の敵へ重たい体を落とし（攻撃 ×1.3）、攻撃を 3 ターン 0.8 倍に下げる。特殊個体のワカレモチ専用"],
    { turns: 3 }, { w: "#d8ecb0", s: "#a8c878", S: "#6c8c48", p: "#ffd24a", P: "#c8902a" }),
  itomakigumo: elite("千糸のぬし", ["silkbind", "eSilkbind", "千糸しばり", "3 マス以内の敵 1 体に太い糸を吐き、3 ターン足を止める。特殊個体のイトマキグモ専用"],
    { turns: 3 }, { d: "#5a1a2a", m: "#a83848", a: "#ffe09a", A: "#d0a050", e: "#6affea" }),
  tsuzurabake: elite("底なしのぬし", ["lidbite", "eLidbite", "大ふた噛み", "隣の敵をふたで挟む（攻撃 ×1.3）。相手の反対側に味方がいれば ×2.2。特殊個体のツヅラバケ専用"],
    { pincer: 2.2 }, { l: "#5a8ac8", b: "#34589a", B: "#1e3464", g: "#e8f0ff", y: "#ff5ac8" }),
  haratsuzumi: elite("大太鼓のぬし", ["bellybump", "eBellybump", "大腹打ち", "隣の敵を 2 マスはじく（攻撃 ×1.2）。ぶつかると 2 ターン足止め。中ボス・ボスは動かない。特殊個体のハラツヅミ専用"],
    { push: 2 }, { b: "#5a5a78", B: "#343448", c: "#ffd8a0", C: "#d8a060", l: "#e8a030", r: "#8a3ad8" }),
  // 2 階
  yobigane: elite("晩鐘のぬし", ["toll", "eToll", "遠しばり鐘", "3 マス以内の敵すべてを鐘の音で 1 ターン足止めする（敵が使うと 4 マス以内の敵 1 体を 2 ターン）。特殊個体のヨビガネ専用"],
    { range: 4, forAlly: { range: 3, all: true, turns: 1 } }, { l: "#c8fff0", y: "#4ab89c", Y: "#26705e", e: "#ffd23a", r: "#8a3ac8" }),
  utsushimi: elite("残照のぬし", ["mirrorbeam", "eMirrorbeam", "鏡の残光", "まっすぐ 4 マス先までの敵へ光を返し（攻撃 ×1.0）、防御を 3 ターン 0.8 倍に下げる。特殊個体のウツシミ専用"],
    { turns: 3 }, { s: "#58486e", S: "#32264a", a: "#ffb0b8", l: "#fff0f0", b: "#c84860", r: "#ffb03a", e: "#ffe04a" }),
  marunomigame: elite("大喰らいのぬし", ["shellpress", "eShellpress", "大甲羅おし", "隣の敵を甲羅で押し（攻撃 ×1.2）、自分と隣の味方の防御を 3 ターン 1.3 倍。特殊個体のマルノミガメ専用"],
    { brace: { buff: { atk: 1, def: 1.3 }, range: 1, turns: 3 } }, { l: "#a8d8ff", g: "#4a7ac0", G: "#28407c", s: "#e0e4f0", S: "#8a90a8", y: "#ff8a3a" }),
  kakashigama: elite("枯れ野のぬし", ["strawsweep", "eStrawsweep", "大わら払い", "周りの敵すべてを 2 マス払う（攻撃 ×0.8）。ぶつかると 2 ターン足止め。中ボス・ボスは動かない。特殊個体のカカシガマ専用"],
    { push: 2 }, { h: "#6a5a8a", H: "#3a2e54", s: "#d86a50", o: "#8a2e2a", r: "#ffd24a", t: "#5a5a70", T: "#2e2e40", e: "#7affc8" }),
  // 3 階
  yuragi: elite("燃え影のぬし", ["shadebolt", "eShadebolt", "影の遠矢", "まっすぐ 5 マス先までの敵を射る（攻撃 ×1.0）。特殊個体のユラギ専用"],
    { range: 5 }, { P: "#8a2a10", p: "#e8602a", l: "#ffb86a", w: "#fff4d0", e: "#4aa0ff" }),
  hanamori: elite("花嵐のぬし", ["pollen", "ePollen", "花粉あらし", "3 マス以内の敵 1 体を 2 ターン眠らせる。特殊個体のハナモリ専用"],
    { range: 3 }, { p: "#6a8aff", P: "#3a50b8", y: "#ffffff", g: "#8a7a48", G: "#54482a", l: "#c8b878", w: "#d8e4ff" }),
  ashimoguri: elite("土煙のぬし", ["dustup", "eDustup", "濃い土けむり", "周りの敵すべてに土を浴びせ（攻撃 ×0.8）、3 ターンかすみにする。特殊個体のアシモグリ専用"],
    { turns: 3 }, { m: "#c8a25a", M: "#8a6a30", a: "#fff0c8", p: "#ff9a5a", e: "#4ad8ff", d: "#e8d0a0", D: "#a88850" }),
  omotegae: elite("百面のぬし", ["maskcurse", "eMaskcurse", "百面の呪い", "まっすぐ 5 マス先までの敵をにらみつける（攻撃 ×0.9）。特殊個体のオモテガエ専用"],
    { range: 5 }, { r: "#3a5ac8", R: "#22347c", w: "#e8f0ff", p: "#8a2a3a", P: "#521824", y: "#e8e8f0", g: "#ff9a3a", G: "#b0582a" }),
  // 4 階
  futatsukage: elite("双つ月のぬし", ["shadowpin", "eShadowpin", "影ぬい長針", "まっすぐ 4 マス先までの敵へ影の針を飛ばす（攻撃 ×1.0）。特殊個体のフタツカゲ専用"],
    { range: 4 }, { d: "#6a1a34", D: "#3e0c20", a: "#e0607a", r: "#5affc8", w: "#ffd4dc" }),
  tamezuchi: elite("地鳴りのぬし", ["hammer", "eHammer", "大鎚打ち", "隣の敵を鎚で打つ（攻撃 ×1.4）。相手の防御を無視する。特殊個体のタメヅチ専用"],
    { power: 1.4 }, { w: "#fff4c0", s: "#e8b83c", S: "#9a6c1c", o: "#5a2a3a", m: "#5a6a8a", M: "#343e58", e: "#ff4a5a", l: "#a0b4d0" }),
  ayatsuriko: elite("糸繰りのぬし", ["stringpull", "eStringpull", "糸たぐり寄せ", "3 マス以内の敵 1 体を糸で 1 ターン足止めし、2 マス引き寄せる（中ボス・ボスは動かない）。特殊個体のアヤツリコ専用"],
    { pull: 2 }, { h: "#e0e0ec", H: "#a8a8c0", c: "#ff5a3a", m: "#3a7a6a", M: "#1e4a40", y: "#c8f0ff", t: "#ffd870" }),
  irekawari: elite("神隠しのぬし", ["cardthrow", "eCardthrow", "からくり飛び札", "まっすぐ 5 マス先までの敵へ札を飛ばす（攻撃 ×1.0）。敵が隣にいれば、自分より元気な隣の味方と入れ替わる。特殊個体のイレカワリ専用"],
    { range: 5 }, { n: "#5a1424", N: "#983040", r: "#3ac8a0", g: "#e0e8f0", G: "#8a98a8", c: "#ffb03a" }),
});

/**
 * 強化技の一覧。もとの技に change だけを重ねる（data/skills.js が SKILLS に入れる）。
 * @param {readonly import("./skills.js").Skill[]} skills もとの技の一覧
 * @returns {import("./skills.js").Skill[]}
 */
export function eliteSkills(skills) {
  return Object.values(ELITES).map(({ from, id, name, desc, change }) => {
    const base = skills.find((s) => s.id === from);
    if (!base) throw new Error(`eliteSkills: 不明なスキル ${from}`);
    return { ...base, ...change, id, name, desc };
  });
}

/** 文言。meet と note は、出会ったときの窓 */
export const ELITE_TEXT = Object.freeze({
  meet: "特殊個体のぬしが現れた！",
  note: "追い詰めると、本気の技を 1 度だけ使う。赤いマスから離れよう",
  /** @param {string} name @param {string} skill */
  omen: (name, skill) => `${name}が本気になった！ ${skill}の構え……赤いマスから離れろ！`,
});
