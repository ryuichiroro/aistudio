// docs/BALANCE.md の敵・個体値・スキルの表（自動プレイではなく data の数値から計算する）。
import { autoAllot } from "../src/core/allot.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { COMBAT, DOUBLE_ACTION_RATIO, FLOORS } from "../src/data/rules.js";
import { LEARNSETS, skillById } from "../src/data/skills.js";
import { computeStats, playerStats, uniformIvs } from "../src/core/stats.js";
import { floorScale, monsterStats, speciesForFloor } from "../src/core/monster.js";
import { table } from "./balance-report.js";

/** 平均の個体値として使う値 */
const MEAN_IV = 8;

/** @param {number} atk @param {number} def 平均の一撃のダメージ（命中率込み） */
const blow = (atk, def) => Math.max(COMBAT.minDamage, atk * COMBAT.atkScale - def) * COMBAT.hitRate;
/** @param {number[]} list */
const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
/** @param {number} v */
const one = (v) => v.toFixed(1);

/** @param {string} id @param {number} level @param {number} scale */
const statsOf = (id, level, scale) => monsterStats({ species: id, ivs: uniformIvs(MEAN_IV), level, scale });

/** 種族の役割（data の能力とスキルから決める） @param {string} id */
function roleOf(id) {
  const s = speciesById(id);
  const roles = [];
  if (s.trait === "shooter") roles.push("遠くから撃つ");
  if (s.trait === "pack") roles.push("群れ");
  if (s.trait === "sleeper") roles.push("待ち伏せ");
  if (s.trait === "coward") roles.push("逃げる");
  if (s.base.spd >= 8) roles.push("速い");
  if (s.base.def >= 6) roles.push("硬い");
  if (s.base.atk >= 7) roles.push("一撃が重い");
  const kinds = (LEARNSETS[id]?.learn ?? []).slice(0, 1).map((l) => skillById(l.id).kind);
  if (kinds.includes("status")) roles.push("状態異常");
  return roles.length > 0 ? roles.join("・") : "標準";
}

/**
 * 敵の強さの上がり方・種族の役割・個体値の効き方の表。
 * @param {readonly number[]} levels 階ごとの、着いたときの主人公の Lv の平均（慎重に進む）
 * @returns {string}
 */
export function enemyTables(levels) {
  const floors = Array.from({ length: FLOORS.last }, (_, i) => i + 1);
  const rows = floors.map((f) => {
    const hero = averageHero(Math.max(1, Math.round(levels[f - 1])));
    const ids = speciesForFloor(f);
    const all = ids.map((id) => statsOf(id, f, floorScale(f)));
    const avg = (/** @type {"hp" | "atk" | "def" | "spd"} */ k) => mean(all.map((s) => s[k]));
    return [`${f}F`, ids.length, `${one(avg("hp"))} / ${one(avg("atk"))} / ${one(avg("def"))}`, Math.round(levels[f - 1]), one(mean(all.map((s) => Math.ceil(s.hp / blow(hero.atk, s.def))))), one(mean(all.map((s) => Math.ceil(hero.hp / blow(s.atk, hero.def))))),
      all.filter((s) => s.spd >= hero.spd * DOUBLE_ACTION_RATIO).length, one(mean(ids.map((id) => speciesById(id).exp * f)))];
  });
  const wild = SPECIES.filter((s) => !s.boss && !s.unique);
  const species = wild.map((s) => { const v = statsOf(s.id, s.floors.min, floorScale(s.floors.min)); return [s.name, `${s.floors.min}〜${s.floors.max}F`, `${v.hp} / ${v.atk} / ${v.def} / ${v.spd}`, s.exp, (s.exp / (v.hp + 2 * v.atk + 2 * v.def) * 100).toFixed(1), `${Math.round(s.recruitRate * 100)}%`, roleOf(s.id)]; });
  const iv = [["mokori", 3], ["tsuchikure", 5], ["karayoroi", 8]].map(([id, level]) => {
    const v = [0, 8, 15].map((n) => computeStats(speciesById(String(id)), uniformIvs(n), Number(level)));
    return [`${speciesById(String(id)).name} Lv${level}`, ...v.map((s) => `${s.hp} / ${s.atk} / ${s.def}`), `+${Math.round((v[2].atk / v[0].atk - 1) * 100)}%`];
  });
  return `### 敵の強さ（data の数値から計算。個体値は平均、主人公は装備なし）
${table(["階", "種族の数", "敵の HP / 攻 / 防（平均）", "主人公の Lv", "敵を倒すまでの攻撃", "倒されるまでの攻撃", "2 回行動の種族", "1 体の経験値"], rows)}

### 種族の役割
経験値の割の良さ = 経験値 ÷（HP + 攻×2 + 防×2）× 100。能力は出始める階での値。

${table(["種族", "階", "HP / 攻 / 防 / 速", "経験値", "割の良さ", "仲間率", "役割"], species)}

### 個体値の効き方（HP / 攻 / 防）
${table(["種族", "個体値 0", "個体値 8", "個体値 15", "0 と 15 の攻撃の差"], iv)}`;
}

/** その Lv の主人公の能力値（能力ポイントはおまかせで振ったもの） @param {number} level */
const averageHero = (level) => playerStats(level, 0, autoAllot({ level }));
