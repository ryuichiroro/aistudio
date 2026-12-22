// 冒険の始めに選ぶ、最初の技（GD 223 章）: 使い方ごとの候補。候補はどれも、主人公がレベルアップで覚える今ある技（data/skills.js の HERO_SKILLS.learn）。

/** @typedef {"strong" | "around" | "far" | "control"} FirstRole 1 体に強い / 周りを攻撃 / 離れて使える / 敵を動けなくする・遠ざける */

/**
 * level は選択肢に付ける Lv（レベルアップは 2 から、授けの石は 0 なので重ならない）、choices は出す数（使い方がどれも違う）。
 * salt はシードに混ぜる値。冒険の乱数を使わないので、同じシードの地図や敵は変わらない。
 */
export const FIRST_SKILL = Object.freeze({
  level: 1,
  choices: 3,
  salt: 0x5f1e57,
  roles: Object.freeze(/** @type {{ id: FirstRole, skills: readonly string[] }[]} */ ([
    { id: "strong", skills: ["rockbreak", "venomstab"] },
    { id: "around", skills: ["whirl"] },
    { id: "far", skills: ["frostlance", "windblade"] },
    { id: "control", skills: ["shove", "legsweep"] },
  ]).map((r) => Object.freeze({ ...r, skills: Object.freeze(r.skills) }))),
});

export const FIRST_SKILL_TEXT = Object.freeze({
  title: "最初の技を 1 つ選ぶ",
  hint: "この冒険で最初から使える技。ほかの技も、レベルが上がると覚えられる{（番号キーで選ぶ）}",
  /** @param {number} i @param {string} name @param {string} role 使い方 */
  option: (i, name, role) => `{${i + 1}. }${role}「${name}」`,
  roles: Object.freeze(/** @type {Record<FirstRole, string>} */ ({
    strong: "1 体に強い", around: "周りをまとめて攻撃", far: "離れた敵に届く", control: "敵を動けなくする・遠ざける",
  })),
});
