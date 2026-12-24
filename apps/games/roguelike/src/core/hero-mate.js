// 主人公が最初から連れている仲間（GD 249.4）。冒険の乱数は進めないので、同じシードの地図と敵は変わらない。値は data/heroes.js の mate。
import { MESSAGES } from "../data/messages.js";
import { allyFromOffer, freeCellNear, recruitLevel } from "./allies.js";
import { askClass } from "./class-lock.js";
import { pushLog } from "./log.js";
import { monsterName } from "./monster.js";
import { uniformIvs } from "./stats.js";

/**
 * 始めたばかりの冒険に、最初の仲間を加える。仲間がいた冒険になる（実績「孤高のパレード」の対象外）。
 * @param {import("./reduce.js").GameState} draft
 * @param {import("../data/heroes.js").Mate} mate
 */
export function joinMate(draft, mate) {
  const at = freeCellNear(draft, draft.player);
  if (!at) return;
  const ivs = uniformIvs(mate.iv);
  const ally = allyFromOffer(draft, { species: mate.species, level: recruitLevel(draft.player.level), ivs, shiny: false, x: at.x, y: at.y, skills: [] });
  ally.joinedIvs = { ...ivs };
  draft.allies.push(ally);
  draft.nextId += 1;
  draft.hadAlly = true;
  pushLog(draft, MESSAGES.recruitJoin(monsterName(ally)));
  askClass(draft, { who: ally.id, kind: "class" });
}
