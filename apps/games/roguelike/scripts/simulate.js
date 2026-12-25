// 自動プレイのシミュレーション（GD 4・6 章の調整の目安）。core だけを使い、シードを変えて N 回、1F からボスまで単純なボットに遊ばせる。
// 使い方: node apps/games/roguelike/scripts/simulate.js [N=200] [最初のシード=1] [boss（ボス戦だけを各ボス N 回） [Lv]] [hero=A（主人公の id。どこに書いてもよい。省くと、特性・専用技・弱点のない性能） [art=<大技の id>]] [skill=<技の id>（候補に出たら必ず覚える）] [passive=<パッシブの id>（同じ）]
// ボットの動きは bot.js の basic（昔からの遊び方）。アイテムも使う慎重な遊び方で細かく測るのは balance.js（npm run balance）。
import { createGame, reduce } from "../src/core/reduce.js";
import { speciesById } from "../src/data/monsters.js";
import { BOSS_CHOICES } from "../src/data/bosses.js";
import { FLOORS } from "../src/data/rules.js";
import { decide } from "./bot.js";
import { takeHero } from "./hero-arg.js";

const { hero, art, skill, passive, args } = takeHero(process.argv.slice(2));

/** 1 回の冒険の上限ターン（迷ったときの打ち切り） */
const TURN_LIMIT = 8000;
/** 進み（階・倒した数・中ボスと大ボスの HP と関門）がこのターン数変わらなければ、膠着として打ち切る */
const STALL_TURNS = 300;
/** ボス戦だけのモード（引数の 3 つ目が boss）で始める Lv（5F に着くころの目安） */
const BOSS_TRIAL_LEVEL = 9;

/**
 * 1 回遊ぶ。
 * @param {number} seed
 * @param {Parameters<typeof createGame>[1]} [start] ボス戦だけのモードの始め方
 */
function play(seed, start) {
  let s = createGame(seed, { ...start, hero });
  let boss = "";
  /** @type {Record<number, string>} */
  const mids = {};
  let mark = "";
  let since = 0;
  while (s.status === "playing" && s.turn < TURN_LIMIT && s.turn - since < STALL_TURNS) {
    const next = reduce(s, decide(s, undefined, art, skill, passive));
    s = next === s ? reduce(s, { type: "wait" }) : next;
    const key = [s.floor, s.kills, ...s.monsters.filter((m) => m.home || speciesById(m.species).boss).map((m) => `${m.hp}/${m.gate ?? 0}`)].join(",");
    if (key !== mark) { mark = key; since = s.turn; }
    const mid = s.monsters.find((m) => m.home);
    if (mid && !mids[s.floor]) mids[s.floor] = mid.species;
    if (!boss && s.floor >= FLOORS.last) boss = s.monsters.find((m) => speciesById(m.species).boss)?.species ?? "";
  }

  const foe = s.monsters.find((m) => speciesById(m.species).boss || m.home);
  return { seed, stuck: foe ? speciesById(foe.species).name : "", boss, mid: mids[s.floor] ?? "", floor: s.floor, cleared: s.status === "cleared", turns: s.turn, level: s.player.level, recruits: s.recruits, timeout: s.status === "playing" };
}

const n = Number(args[0] ?? 200);
const first = Number(args[1] ?? 1);
if (args[2] === "boss") { // ボス戦だけ: 各ボスを n 回、ボス部屋の入口から Lv（引数の 4 つ目。既定は BOSS_TRIAL_LEVEL）で
  const level = Number(args[3] ?? BOSS_TRIAL_LEVEL);
  console.log(`simulate boss: 各 ${n} 回（シード ${first}〜${first + n - 1}、Lv ${level}）`);
  for (const id of BOSS_CHOICES) {
    const runs = Array.from({ length: n }, (_, i) => play(first + i, { startFloor: FLOORS.last, startLevel: level, nearBoss: true, boss: id }));
    const won = runs.filter((r) => r.cleared);
    const stuck = runs.filter((r) => r.timeout).map((r) => r.seed);
    console.log(`  ${speciesById(id).name}: 勝率 ${((won.length / n) * 100).toFixed(1)}%　倒すまでの平均ターン ${won.length ? (won.reduce((t, r) => t + r.turns, 0) / won.length).toFixed(1) : "-"}　打ち切り ${stuck.length}${stuck.length ? `（シード ${stuck.join(" ")}）` : ""}`);
  }
  process.exit(0);
}
const results = Array.from({ length: n }, (_, i) => play(first + i));
const avg = (/** @type {(r: ReturnType<typeof play>) => number} */ f) => (results.reduce((sum, r) => sum + f(r), 0) / n).toFixed(2);
const byFloor = Array.from({ length: FLOORS.last }, (_, i) => results.filter((r) => r.floor === i + 1 && !r.cleared).length);
console.log(`simulate: ${n} 回（シード ${first}〜${first + n - 1}）`);
console.log(`  クリア率 ${((results.filter((r) => r.cleared).length / n) * 100).toFixed(1)}%　平均到達階 ${avg((r) => r.floor)}F　平均ターン ${avg((r) => r.turns)}　平均 Lv ${avg((r) => r.level)}　平均の仲間にした数 ${avg((r) => r.recruits)}`);
console.log(`  倒れた階: ${byFloor.map((c, i) => `${i + 1}F ${c}`).join(" / ")}　打ち切り ${results.filter((r) => r.timeout).length}`);
const byBoss = BOSS_CHOICES.map((id) => { const met = results.filter((r) => r.boss === id); return `${speciesById(id).name} ${met.filter((r) => r.cleared).length}/${met.length}`; });
console.log(`  ボス別の勝ち（5F に着いた回のうち）: ${byBoss.join(" / ")}`);
const mids = [...new Set(results.map((r) => r.mid).filter((id) => id))];
console.log(`  中ボス別の倒れた数（その階で倒れた・打ち切り）: ${mids.map((id) => `${speciesById(id).name} ${results.filter((r) => r.mid === id && !r.cleared).length}${results.some((r) => r.mid === id && r.timeout) ? `（打ち切り ${results.filter((r) => r.mid === id && r.timeout).length}）` : ""}`).join(" / ")}`);
const stuck = results.filter((r) => r.timeout);
if (stuck.length > 0) console.log(`  打ち切りのシード: ${stuck.map((r) => `${r.seed}（${r.floor}F ${r.stuck || "相手なし"}）`).join(" / ")}`);
