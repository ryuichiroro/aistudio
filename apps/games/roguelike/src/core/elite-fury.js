// 特殊個体のぬしの本気（GD 277 章）: HP が減ると 1 回だけ、範囲を予告して、次のターンに強化技を使う。予告は中ボスと同じ m.omen を使い、眠り・ひるみで消える（foe-styles.js の calmStyle）。
import { DIRECTIONS } from "@kit/grid";
import { ELITE, ELITES, ELITE_TEXT } from "../data/elites.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { skillById } from "../data/skills.js";
import { cellsOf, covers, distance } from "./body.js";
import { escapable } from "./boss-danger.js";
import { pushEvent, pushLog } from "./log.js";
import { isWalkable } from "./map.js";
import { ray, ring } from "./midboss-styles2.js";
import { monsterStats } from "./monster.js";
import { useSkill } from "./skill-ai.js";
import { unitName } from "./unit-name.js";
import { canSee } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/rng").Rng} Rng */

/** マス p が cells にあるか @param {readonly Point[]} cells @param {Point} p */
const within = (cells, p) => cells.some((c) => c.x === p.x && c.y === p.y);

/** 主人公と仲間を m に近い順に（同じなら主人公、並びの順） @param {GameState} draft @param {Monster} m */
const byDistance = (draft, m) => [draft.player, ...draft.allies].sort((a, b) => distance(a, m) - distance(b, m));

/** ほかの行動の途中か（潜る・ためる・飲み込む・分かれる前など） @param {Monster} m */
function busy(m) {
  const style = uniqueMidBoss(m.species)?.style;
  return Boolean(m.omen || m.under || m.disguised || m.swallowed) || (style === "split" && !m.split) || (style === "charge" && (m.charge ?? 0) > 0);
}

/**
 * 技の届くマス。隣と周りの技は体のまわり、直線の技は相手のいる線、離れた 1 体への技は相手のマスとその上下左右。だれにも届かなければ空。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 * @returns {Point[]}
 */
function furyCells(draft, m, skill) {
  const range = skill.range ?? 1;
  for (const f of byDistance(draft, m)) {
    if (distance(f, m) > range || !canSee(draft.map, m, f)) continue;
    if (skill.kind === "strike" || skill.kind === "area") return ring(draft, m, 1, range);
    if (skill.kind === "status") {
      return [{ x: f.x, y: f.y }, { x: f.x, y: f.y - 1 }, { x: f.x - 1, y: f.y }, { x: f.x + 1, y: f.y }, { x: f.x, y: f.y + 1 }].filter((p) => isWalkable(draft.map, p) && !covers(m, p));
    }
    const line = cellsOf(m).flatMap((from) => DIRECTIONS.map((dir) => ray(draft, m, from, dir, range))).find((cells) => within(cells, f));
    if (line) return line;
  }
  return [];
}

/**
 * 特殊個体の番の初めに呼ぶ。HP が ELITE.furyAt 以下で技が届くなら範囲を予告し、次のターンに、そのマスにいる相手へ強化技を使う（1 回だけ）。
 * 主人公が 1 歩でよけられない予告はせず、よけられるようになるまで待つ。予告が消されたら、もう使わない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @returns {boolean} 番を使ったか
 */
export function eliteTurn(draft, rng, m) {
  const own = m.elite && m.home ? ELITES[m.species] : undefined;
  if (!own || m.fury === "done") return false;
  const skill = skillById(own.id);
  if (m.fury === "ready") {
    if (m.omen && draft.turn < (m.omen.at ?? 0)) return true; // 速い中ボスの 2 回目の番
    const cells = m.omen?.at === draft.turn ? m.omen.cells : undefined; // 魅了などで次のターンを逃したら、もう使わない
    delete m.omen;
    m.fury = "done";
    if (!cells) return false;
    pushEvent(draft, { kind: "blast", cells });
    const hit = byDistance(draft, m).filter((f) => within(cells, f));
    const normal = m.skills;
    m.skills = [{ id: own.id, cd: 0 }]; // 強化技はこの 1 回だけ。ふだんの技の待ちは変えない
    useSkill(draft, rng, m, { slot: 0, targets: skill.kind === "area" ? hit : hit.slice(0, 1) }, true);
    m.skills = normal;
    return true;
  }
  if (busy(m) || m.hp > monsterStats(m).hp * ELITE.furyAt) return false;
  const cells = furyCells(draft, m, skill);
  if (cells.length === 0 || !escapable(draft, cells, 1)) return false;
  m.fury = "ready";
  m.omen = { cells, turn: draft.turn, at: draft.turn + 1, then: "fury" };
  pushLog(draft, ELITE_TEXT.omen(unitName(draft, m), skill.name));
  pushEvent(draft, { kind: "omen", cells });
  return true;
}
