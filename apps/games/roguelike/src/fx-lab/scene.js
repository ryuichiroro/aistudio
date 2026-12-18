// 本編の戦闘や乱数を動かさず、描画・効果音が読む事実だけを作る。
import { DIRECTIONS, delta } from "@kit/grid";
import { cellsOf, centerOf, contact, distance } from "../core/body.js";
import { STAGE } from "../data/fx-lab/config.js";
import { FX } from "../data/fx.js";
import { BIG_SIZE } from "../data/rules.js";
import { speciesById } from "../data/monsters.js";
import { skillById } from "../data/skills.js";
import { createFx } from "../ui/fx.js";
import { eventTimes } from "../ui/fx-timing.js";
import { soundCues } from "../ui/sound-cues.js";

/** @typedef {import("../data/fx-lab/config.js").Config} Config */
/** @typedef {import("../core/log.js").GameEvent} GameEvent */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {{ id: number | "player", species: string | null, ally: boolean, nushi: boolean, facing: Dir, size: number, x: number, y: number, defeatAt: number }} Actor */
/** @typedef {ReturnType<typeof buildScene>} Scene */

/** @param {string} key @param {Actor["id"]} id @param {Dir} facing @returns {Actor} */
function actor(key, id, facing) {
  const [side, species] = key.split(":");
  const sp = species ? speciesById(species) : null;
  const ally = side === "ally";
  const nushi = side === "nushi";
  const size = !ally && (sp?.unique || sp?.boss || nushi) ? BIG_SIZE : 1;
  return { id, species: species ?? null, ally, nushi, facing, size, x: 0, y: 0, defeatAt: Infinity };
}

/** @param {Config} c */
function layout(c) {
  const width = STAGE.width / STAGE.cell;
  const height = STAGE.height / STAGE.cell;
  const source = actor(c.attacker, c.attacker === "player" ? "player" : 0, c.direction);
  const opposite = DIRECTIONS[(DIRECTIONS.indexOf(c.direction) + DIRECTIONS.length / 2) % DIRECTIONS.length];
  const first = actor(c.target, c.target === "player" && source.species ? "player" : 1, opposite);
  const d = delta(c.direction);
  const stride = first.size;
  const span = c.distance - 1 + (source.size + stride) / 2;
  const extent = span + (c.formation === "line" ? (c.targets - 1) * stride : 0);
  /** @param {number} length @param {number} sign */
  const start = (length, sign) => Math.min(length - source.size, Math.max(0, Math.floor((length - source.size - sign * extent) / 2)));
  source.x = start(width, d.x);
  source.y = start(height, d.y);
  const origin = centerOf(source);
  const actors = [source];
  for (let i = 0; i < c.targets; i++) {
    const target = i === 0 ? first : actor(c.target, i + 1, opposite);
    const side = c.formation === "line" ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    const ahead = c.formation === "line" ? i : c.formation === "fan" ? Math.abs(side) : 0;
    const forward = span + ahead * stride;
    const x = origin.x + d.x * forward - d.y * side * stride - (stride - 1) / 2;
    const y = origin.y + d.y * forward + d.x * side * stride - (stride - 1) / 2;
    // 端や大物で希望位置に置けない場合は、重ならない最寄りの床に寄せる。
    let best = Infinity;
    for (let row = 0; row <= height - stride; row++) for (let col = 0; col <= width - stride; col++) {
      const cost = (col - x) ** 2 + (row - y) ** 2;
      if (cost >= best || actors.some(a => distance(a, { x: col, y: row, size: stride }) === 0)) continue;
      best = cost;
      target.x = col;
      target.y = row;
    }
    actors.push(target);
  }
  return actors;
}

/** @param {Config} c @param {Actor} source @param {Actor} target @param {GameEvent[]} events */
function applyResult(c, source, target, events) {
  const skill = c.skill ? skillById(c.skill) : null;
  const at = centerOf(target);
  const { from, to } = contact(source, target);
  if (c.result === "boost" || c.result === "weaken") {
    events.push({ kind: "effect", at, effect: c.result });
    return;
  }
  if (c.result === "venom") {
    events.push({ kind: "venom", unit: target.id, at, amount: c.amount });
    return;
  }
  const auto = c.result === "auto";
  if (c.result === "heal" || (auto && skill && ["partyHeal", "heal", "cure"].includes(skill.kind))) {
    events.push({ kind: "heal", amount: c.amount, unit: target.id });
    return;
  }
  if (auto && skill) {
    switch (skill.kind) {
      case "buff": events.push({ kind: "effect", at, effect: "boost" }); return;
      case "hex": events.push({ kind: "effect", at, effect: "weaken" }); return;
      case "summon":
      case "dash":
        events.push({ kind: "effect", at: from, effect: "warp" }, { kind: "effect", at: to, effect: "warp" });
        return;
      case "status":
      case "daunt":
        if (skill.ail) events.push({ kind: "effect", at, effect: skill.ail, ...(skill.kind === "status" ? { from, skill: skill.id } : {}) });
        return;
    }
  }
  const hit = c.result !== "miss";
  const damage = hit && c.result !== "blocked" ? c.amount : 0;
  for (let n = 0; n < (skill?.hits ?? 1); n++) {
    events.push({ kind: "attack", attacker: source.id, target: target.id, from, to, hit, damage, skill: skill?.id });
  }
  if (auto && skill?.ail) events.push({ kind: "effect", at: to, from, skill: skill.id, effect: skill.ail });
  if (auto && skill?.weaken) events.push({ kind: "effect", at, effect: "weaken" });
  if (c.result !== "defeat" || !target.species || target.id === "player") return;
  if (target.ally) events.push({ kind: "allyDown", id: target.id, at });
  else events.push({ kind: "defeat", id: target.id, at, species: target.species, size: target.size, boss: !!speciesById(target.species).boss });
}

/** 演出用の読み取り専用アダプタ。ゲームの更新や保存に渡さない。
 * @param {Actor[]} actors @param {GameEvent[]} events */
function viewOf(actors, events) {
  const equipment = { weapon: null };
  const player = actors.find(a => a.id === "player") ?? actors[0];
  // 主人公を複数配置した場合、血の色には本編の主人公の既定値を使う。回復時には個別の位置が必要。
  const units = actors.filter(a => a.species || events.some(e => e.kind === "heal" && e.unit === a.id))
    .map(a => ({ ...a, equipment, home: null }));
  return /** @type {import("../core/reduce.js").GameState} */ (/** @type {unknown} */ ({
    events, turn: 0, floor: 1, inventory: [], player: { ...player, equipment },
    allies: units.filter(a => a.ally), monsters: units.filter(a => !a.ally),
  }));
}

/** 本編と同じタイムラインを先頭から作る。巻き戻し時にも呼ぶ。
 * @param {{actors:Actor[], events:GameEvent[],critical?:boolean}} scene @param {string} [quality] */
export function createSceneFx(scene, quality = "normal") {
  const fx = createFx({ reduced: () => quality === "light", off: () => quality === "off", previewCritical: scene.critical });
  fx.play(viewOf(scene.actors, scene.events), 0, 1);
  return fx;
}

/** @param {ReturnType<typeof createFx>} fx */
function durationOf(fx) {
  // busy は再生状態を進めない。演出ごとの長さを二重管理せず、終了する最初のミリ秒を求める。
  let end = 1, low = 0;
  while (fx.busy(end)) end *= 2;
  while (end - low > 1) {
    const mid = Math.floor((low + end) / 2);
    if (fx.busy(mid)) low = mid;
    else end = mid;
  }
  return end;
}

/** 設定から配置・演出イベント・効果音と原速での長さを作る。
 * @param {Config} config */
export function buildScene(config) {
  const actors = layout(config);
  const [source, ...targets] = actors;
  /** @type {GameEvent[]} */
  const events = [];
  if (config.skill) events.push({ kind: "skill", unit: source.id, at: centerOf(source), skill: config.skill });
  if (config.result === "blast") events.push({ kind: "blast", cells: targets.flatMap(cellsOf) });
  else for (const target of targets) applyResult(config, source, target, events);
  const times = eventTimes(events);
  events.forEach((e, i) => {
    if (e.kind === "defeat" || e.kind === "allyDown") {
      const target = targets.find(a => a.id === e.id);
      if (target) target.defeatAt = times[i].start + FX.lunge.duration / 2;
    }
  });
  const view = viewOf(actors, events);
  const cues = soundCues(view, view, { type: "wait" }, 1);
  const critical = config.result === "critical";
  const duration = durationOf(createSceneFx({ actors, events, critical }));
  return { actors, events, critical, duration, cues, defeatAt: Math.min(...targets.map(a => a.defeatAt)) };
}
