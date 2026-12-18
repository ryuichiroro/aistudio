// 仲間の3・4枠目で種族の技が足りないときの補充用（GD 162 章）。敵の習得表には入れない。
/** @typedef {import("./skills.js").Skill} Skill */
/** @typedef {import("./classes.js").ClassId | "shooter"} Group */

export const ALLY_SKILL_LEVEL = 4;

/** @type {Readonly<Record<Group, readonly Skill[]>>} */
export const ALLY_SKILLS = Object.freeze({
  tank: [
    { id: "claymantle", name: "土の外套", kind: "buff", range: 1, buff: { atk: 1, def: 1.6 }, turns: 3, cooldown: 7, desc: "自分と隣の味方の防御を 3 ターンだけ 1.6 倍にする" },
    { id: "hushbell", name: "鎮めの鐘", kind: "hex", range: 2, all: true, weaken: { atk: 0.8, def: 1 }, turns: 3, cooldown: 7, desc: "2 マス以内の敵すべての攻撃を 3 ターン 0.8 倍にする" },
    { id: "rootcircle", name: "根張りの輪", kind: "area", power: 0.8, drain: 0.25, cooldown: 6, desc: "周りの敵すべてを根で打ち（攻撃 ×0.8）、与えたダメージの 25% を吸収する" },
  ],
  attacker: [
    { id: "twinspur", name: "双つ爪", kind: "strike", power: 0.9, hits: 2, hitRate: 1, cooldown: 5, desc: "隣の敵を 2 回ひっかく（1 回ごとに攻撃 ×0.9）。必ず当たる" },
    { id: "emberarc", name: "火の粉返し", kind: "area", power: 0.9, grudge: 1.4, cooldown: 6, desc: "周りの敵すべてを焼く（攻撃 ×0.9）。自分の HP が半分以下なら威力 1.4 倍" },
    { id: "shellsplit", name: "殻割り牙", kind: "strike", power: 1.1, weaken: { atk: 1, def: 0.8 }, turns: 3, cooldown: 6, desc: "隣の敵にかみつき（攻撃 ×1.1）、防御を 3 ターン 0.8 倍にする" },
  ],
  shooter: [
    { id: "reedshaft", name: "葦の通し矢", kind: "ranged", range: 4, pierce: true, power: 0.85, reach: 0.2, cooldown: 6, desc: "直線 4 マス先までの敵をまとめて射抜く（攻撃 ×0.85）。2 マス目から 1 マス離れるごとに威力 +20%" },
    { id: "duskseed", name: "夕闇の種", kind: "ranged", range: 3, drain: 0.3, power: 1, cooldown: 6, desc: "直線 3 マス先までの敵に種を飛ばし（攻撃 ×1）、与えたダメージの 30% を吸収する" },
    { id: "starfall", name: "流れ星の礫", kind: "ranged", range: 4, power: 1, finish: 1.4, cooldown: 5, desc: "直線 4 マス先までの敵に礫を放つ（攻撃 ×1）。敵の HP が半分以下なら威力 1.4 倍" },
  ],
  support: [
    { id: "buddew", name: "若芽のしずく", kind: "heal", range: 3, all: true, power: 0.15, cooldown: 8, desc: "自分と 3 マス以内の、傷ついた味方すべての HP を最大の 15% 回復する" },
    { id: "brookchime", name: "せせらぎ鈴", kind: "cure", range: 3, power: 0.08, cooldown: 8, desc: "自分か 3 マス以内の味方の状態異常を治し、HP を最大の 8% 回復する" },
    { id: "dawnsong", name: "朝明けの歌", kind: "buff", range: 2, buff: { atk: 1.15, def: 1.15 }, turns: 8, cooldown: 9, desc: "自分と 2 マス以内の味方の攻撃と防御を 8 ターン 1.15 倍にする" },
  ],
});
