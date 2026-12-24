// 固有の戦い方を持つ種族（GD 164 章）が仲間になったときの、自分の番の動き: 突進・狙撃・捨て身の爆発。粘液は foe-styles.js、かばう・やり返すは foe-guard.js。
import { ALLY_STYLES, STYLE_SKILLS, STYLE_TEXT } from "../data/newcomers2.js";
import { bearing, canStepBody, centerOf, distance } from "./body.js";
import { allyMayHit } from "./combo.js";
import { allyPower } from "./effective.js";
import { styleOf } from "./foe-guard.js";
import { pushEvent, pushLog } from "./log.js";
import { isStrongFoe } from "./monster.js";
import { unitName } from "./unit-name.js";
import { spendGale } from "./hero-swap.js";
import { quarryFirst } from "./quarry.js";
import { inLine } from "./skill-ai.js";
import { strikeWith } from "./skill-strike.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */

/**
 * 固有の戦い方を持つ仲間の番（スキルを使う設定のときだけ）。番を使ったら true。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @returns {boolean}
 */
export function allyStyleTurn(draft, rng, a) {
  if (!a.useSkills || (a.charge ?? 0) > 0) return false;
  const style = styleOf(a);
  if (style !== "dash" && style !== "snipe" && style !== "bomb") return false;
  const foes = draft.monsters.filter(allyMayHit);
  const near = foes.filter((m) => distance(a, m) <= 1);
  if (style === "bomb") return near.length > 0 && a.hp <= allyPower(a).hp * ALLY_STYLES.bomb.at && burst(draft, rng, a, near);
  if (near.length > 0 || (style === "dash" && a.ail.bind > 0)) return false;
  const skill = STYLE_SKILLS[style];
  const target = quarryFirst(draft, foes.filter((m) => inLine(draft, a, m, skill.range ?? 1, draft.monsters)).sort((p, q) => distance(a, p) - distance(a, q)))[0];
  if (!target) return false;
  if (style === "snipe" && a.aim !== draft.turn - 1) { // 1 ターン狙いをつけてから撃つ
    if (a.aim !== draft.turn) pushLog(draft, STYLE_TEXT.aim(unitName(draft, a)));
    a.aim = draft.turn;
    return true;
  }
  a.charge = ALLY_STYLES[style].rest;
  const { hp } = target;
  pushEvent(draft, { kind: "skill", at: centerOf(a), unit: a.id, skill: skill.id });
  strikeWith(draft, rng, a, target, skill, false);
  spendGale(a);
  if (style === "dash" && target.hp < hp) slam(draft, a, target);
  return true;
}

/**
 * 周りの敵を爆発に巻き込む。自分の HP は keep 倍になり、少し眠る（倒れはしない）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {Monster[]} near
 * @returns {true}
 */
function burst(draft, rng, a, near) {
  const { rest, keep, sleep } = ALLY_STYLES.bomb;
  const skill = STYLE_SKILLS.bomb;
  pushLog(draft, STYLE_TEXT.burst(unitName(draft, a)));
  pushEvent(draft, { kind: "skill", at: centerOf(a), unit: a.id, skill: skill.id });
  const hit = new Set(near);
  for (const m of near) if (draft.status === "playing" && draft.monsters.includes(m)) strikeWith(draft, rng, a, m, skill, false, hit);
  spendGale(a);
  a.charge = rest;
  a.hp = Math.max(1, Math.floor(a.hp * keep));
  a.ail.sleep = sleep;
  pushLog(draft, STYLE_TEXT.rest(unitName(draft, a)));
  return true;
}

/**
 * 突進で押した先が壁なら、敵はぶつかって動けなくなる（中ボス・大ボスは平気）。
 * @param {GameState} draft
 * @param {Ally} a
 * @param {Monster} target
 */
function slam(draft, a, target) {
  if (!draft.monsters.includes(target) || isStrongFoe(target)) return;
  const v = bearing(a, target);
  if (canStepBody(draft.map, target, { x: target.x + v.x, y: target.y + v.y })) return;
  target.sleep = Math.max(target.sleep, ALLY_STYLES.dash.stun);
  pushLog(draft, STYLE_TEXT.crash(unitName(draft, target)));
  pushEvent(draft, { kind: "crash", at: centerOf(target) });
}
