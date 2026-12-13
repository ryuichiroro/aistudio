// 何かを犠牲にするコモンの装備（GD 151 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { playerPower } from "../src/core/effective.js";
import { critChance, evadeChance, hitChance } from "../src/core/gear-effects.js";
import { itemOdds } from "../src/core/item-place.js";
import { TRADE_GEAR } from "../src/data/gear-more.js";
import { ITEMS, itemById } from "../src/data/items.js";
import { CARD_TEXT } from "../src/data/monster-card.js";
import { TEXT } from "../src/data/view.js";
import { fromAscii } from "./helpers.js";

/** @param {string} [id] */
function wearing(id) {
  const s = fromAscii(["####", "#@.#", "####"]);
  if (id) s.player.equipment[/** @type {"weapon" | "armor" | "accessory"} */ (itemById(id).slot)] = id;
  return s;
}

test("5 つともコモンで、上がる能力と下がる能力がある。補正は能力と説明にそのまま出る", () => {
  assert.equal(TRADE_GEAR.length, 5);
  const bare = playerPower(wearing());
  for (const g of TRADE_GEAR) {
    assert.equal(g.rarity, undefined, g.id);
    const bonus = Object.entries(g.bonus ?? {});
    assert.ok(bonus.some(([, n]) => n > 0) && bonus.some(([, n]) => n < 0), g.id);
    const now = playerPower(wearing(g.id));
    for (const [k, n] of bonus) {
      const key = /** @type {"hp" | "atk" | "def" | "spd" | "luk"} */ (k);
      assert.equal(now[key], bare[key] + n, `${g.id} ${k}`);
      assert.ok(g.description.includes(n < 0 ? `−${-n}` : `+${n}`), `${g.id} ${k}`);
    }
  }
  assert.equal(TEXT.bonusText(itemById("patchcoat").bonus ?? {}), "防御 +3 最大 HP +12 運 −6");
  assert.deepEqual([CARD_TEXT.bonus(3), CARD_TEXT.bonus(-2), CARD_TEXT.bonus(0)], ["(+3)", "(−2)", ""]);
});

test("運が下がると命中が落ちる。会心と回避は 0% より下がらず、速さは 1 より下がらない", () => {
  const [bare, rusty] = [wearing(), wearing("rustsword")];
  assert.ok(hitChance(rusty, rusty.player) < hitChance(bare, bare.player));
  assert.equal(critChance(rusty, rusty.player), 0);
  assert.equal(evadeChance(rusty, rusty.player), 0);
  const heavy = wearing();
  heavy.player.equipment = { weapon: "stonemaul", armor: "platevest", accessory: "weightband" };
  assert.ok(playerPower(heavy).spd >= 1);
  for (const id of ["stonemaul", "platevest", "weightband"]) assert.equal(itemById(id).bonus?.spd, -2);
});

test("1〜2 階だけに出る。コモンの装備全体の量は増えていない（1 階で 15%）", () => {
  for (const g of TRADE_GEAR) for (let f = 1; f <= 5; f++) assert.equal(itemOdds(g, f) > 0, f <= 2, `${g.id} ${f}F`);
  const all = ITEMS.filter((i) => i.effect === "equip" && !i.rarity && i.weight > 0).reduce((n, i) => n + itemOdds(i, 1), 0);
  assert.ok(Math.abs(all - 0.15) < 0.001, `${all}`);
});
