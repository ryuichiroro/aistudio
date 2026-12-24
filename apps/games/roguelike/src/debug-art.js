// 開発用の ?debug=art-<id>（GD 249.5）: 大技を試すための始め方。値は data/rules.js の DEBUG_ART。
import { createGame } from "./core/reduce.js";
import { joinMate } from "./core/hero-mate.js";
import { revealFrom } from "./core/vision.js";
import { ART_RULES } from "./data/hero-arts.js";
import { HERO_KITS } from "./data/heroes.js";
import { DEBUG_ART } from "./data/rules.js";
import { skillById } from "./data/skills.js";

/** @typedef {import("./data/hero-look.js").HeroId} HeroId */

/** その大技を覚える主人公（大技の id でなければ undefined） @param {string} art @returns {HeroId | undefined} */
export function heroOfArt(art) {
  const found = Object.entries(HERO_KITS).find(([, kit]) => kit.arts.some((a) => a.skill.id === art));
  return /** @type {HeroId | undefined} */ (found?.[0]);
}

/**
 * 仲間を連れて、大技を選ぶところから始める。art が大技の id なら、もう覚えていて、敵に囲まれた受付中から始まる。敵を指してから出す大技（hunt）は受付を開けず、けしかける敵を自分で選ぶ所から。
 * @param {number} seed @param {HeroId} hero @param {string} art
 * @returns {import("./core/reduce.js").GameState}
 */
export function artState(seed, hero, art) {
  const state = createGame(seed, { hero, startFloor: DEBUG_ART.floor, startLevel: DEBUG_ART.level });
  for (const mate of DEBUG_ART.mates) joinMate(state, mate);
  if (heroOfArt(art) !== hero) return state;
  delete state.artChoice;
  state.levelChoice = state.allyPick = null;
  state.player.art = art;
  const room = [...state.map.rooms].sort((a, b) => b.w * b.h - a.w * a.h)[0];
  const at = { x: room.x + (room.w >> 1), y: room.y + (room.h >> 1) };
  Object.assign(state.player, at);
  state.items = [];
  delete state.classQueue;
  for (const a of state.allies) delete a.picks; // 仲間の技の選択で止めない
  state.allies.forEach((a, i) => Object.assign(a, { role: "attacker", x: at.x + DEBUG_ART.mateAt[i][0], y: at.y + DEBUG_ART.mateAt[i][1] }));
  state.monsters = state.monsters.filter((m) => !m.home && (m.size ?? 1) === 1).slice(0, DEBUG_ART.foeAt.length);
  state.monsters.forEach((m, i) => Object.assign(m, { species: DEBUG_ART.foes[i], hp: DEBUG_ART.foeHp, skills: [], x: at.x + DEBUG_ART.foeAt[i][0], y: at.y + DEBUG_ART.foeAt[i][1] }));
  state.seen = revealFrom(state.seen, state.map, state.player);
  if (skillById(art).art?.kind !== "hunt") state.encore = { until: state.turn + ART_RULES.window - 1, ally: state.allies[0]?.id };
  return state;
}
