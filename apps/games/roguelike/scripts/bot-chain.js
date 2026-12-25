// 自動プレイの技つなぎ（GD 265 章）: パッシブを持つときだけ、強い敵か近くの敵 2 体以上には、使える技がたまってから続けて使う。続けている途中なら、使える技で続ける。
import { distance } from "../src/core/body.js";
import { attackDir } from "../src/core/command.js";
import { heroSkillTargets } from "../src/core/hero-skills.js";
import { isStrongFoe } from "../src/core/monster.js";
import { chainCount } from "../src/core/skill-chain.js";
import { canSee } from "../src/core/vision.js";
import { skillById } from "../src/data/skills.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

/** 続けて使い始める技の数（持っている技がこれより少なければ、全部）と、近いとみなす距離 */
const READY = 3, NEAR = 3;
/** 隣に敵がいるときに使う種類。前にあるものほど先に使う（倍率の乗らない補助から） */
const ORDER = ["buff", "daunt", "status", "area", "ranged", "strike"];

/** 種類の順、同じなら威力の低い順（倍率の高い後ろに、強い技を残す） @param {string} a @param {string} b */
const later = (a, b) => ORDER.indexOf(skillById(a).kind) - ORDER.indexOf(skillById(b).kind) || (skillById(a).power ?? 0) - (skillById(b).power ?? 0);

/**
 * 技つなぎの 1 手。
 * @param {GameState} s
 * @param {readonly (() => Action | null)[]} special 使いどころの決まった技（爆炎・押す技・けしかけ・踏み込み）。続けるときは先に試す
 * @returns {Action | null | undefined} 使う技。null なら技がたまるのを待つ（通常の攻撃をする）。undefined なら、いつもの使い方
 */
export function chainSkill(s, special) {
  const p = s.player;
  if (!p.passives?.includes("chain")) return undefined;
  const near = s.monsters.filter((m) => !m.shade && !m.disguised && !m.under && !m.locked && !m.aloft && distance(m, p) <= NEAR && canSee(s.map, p, m));
  const going = near.length > 0 && chainCount(p, s.turn) > 0;
  if (!going) {
    if (near.length < 2 && !near.some((m) => isStrongFoe(m) || m.nushi)) return undefined;
    const usable = p.skills.filter((k) => ORDER.includes(skillById(k.id).kind) || skillById(k.id).kind === "incite");
    if (usable.filter((k) => k.cd === 0).length < Math.min(READY, usable.length)) return null;
  }
  for (const use of special) {
    const action = use();
    if (action) return action;
  }
  const dir = near.map((m) => attackDir(s, m.id)).find((d) => d) ?? undefined;
  if (!dir) return undefined;
  const slots = p.skills.map((k, slot) => ({ ...k, slot })).filter((k) => k.cd === 0 && ORDER.includes(skillById(k.id).kind) && !skillById(k.id).detonate).sort((a, b) => later(a.id, b.id));
  const next = slots.find((k) => heroSkillTargets(s, k.slot, dir)?.length);
  if (next) return { type: "skill", slot: next.slot, dir };
  const heal = going ? p.skills.findIndex((k) => k.cd === 0 && skillById(k.id).kind === "partyHeal") : -1; // 攻撃の技が切れたら、全員の回復でつなぐ
  return heal >= 0 ? { type: "skill", slot: heal } : undefined;
}
