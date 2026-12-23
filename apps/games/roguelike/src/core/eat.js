// 仲間を食べる（GD 48 章）: 攻略の最終手段。HP と満腹度が戻るが、低い確率で倒れる。draft を書き換える。
import { heroName } from "./hero-name.js";
import { EAT_ALLY, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { returnEquipment } from "./equipment.js";
import { playerPower } from "./effective.js";
import { unitName } from "./unit-name.js";
import { reviveHero } from "./revive.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * id の仲間を食べる。仲間はいなくなり（墓は立たず、帰り鈴でも戻らない）、装備は持ち物へ戻る。
 * EAT_ALLY.deathRate の確率で HP が 0 になる（命つなぎの灯があれば立ち上がる）。それ以外は HP と満腹度が最大の割合だけ回復する。
 * @param {GameState} draft
 * @param {import("@kit/rng").Rng} rng 1 回進む
 * @param {number} id いる仲間の id
 */
export function eatAlly(draft, rng, id) {
  const index = draft.allies.findIndex((a) => a.id === id);
  if (index < 0) return;
  const [ally] = draft.allies.splice(index, 1);
  pushLog(draft, MESSAGES.ateAlly(heroName(draft), unitName(draft, ally)));
  pushEvent(draft, { kind: "effect", at: { x: ally.x, y: ally.y }, effect: "warp" });
  returnEquipment(draft, ally);
  const p = draft.player;
  if (rng.chance(EAT_ALLY.deathRate)) {
    p.hp = 0;
    pushLog(draft, MESSAGES.ateBad);
    if (reviveHero(draft)) return;
    draft.status = "dead";
    pushLog(draft, MESSAGES.playerDown(heroName(draft)));
    return;
  }
  const max = playerPower(draft).hp;
  const amount = Math.max(0, Math.min(max - p.hp, Math.floor(max * EAT_ALLY.hp)));
  const before = p.satiety;
  p.hp += amount;
  p.satiety = Math.min(SATIETY.max, p.satiety + Math.floor(SATIETY.max * EAT_ALLY.satiety));
  pushLog(draft, MESSAGES.ateWell(amount, p.satiety - before));
  pushEvent(draft, { kind: "heal", unit: "player", amount });
}
