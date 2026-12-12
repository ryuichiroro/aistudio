// キラキラ（GD 41 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { SPARKLE } from "../src/data/sparkle.js";
import { ITEMS, RARITY_RATES, itemById } from "../src/data/items.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { itemSparkle, sparkleStars } from "../src/ui/sparkle.js";

test("キラキラ: どの時刻も絵の中に収まり、瞬いて、同じ時刻なら同じ。個体ごとにずれる", () => {
  for (const kind of /** @type {const} */ (["shiny", "rare", "epic"])) {
    const counts = new Set();
    for (let t = 0; t < SPARKLE.cycleMs * 3; t += 40) {
      const stars = sparkleStars(kind, 7, t, false);
      assert.deepEqual(stars, sparkleStars(kind, 7, t, false));
      assert.ok(stars.length <= SPARKLE.kinds[kind].count);
      for (const s of stars) assert.ok(s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1 && s.alpha >= 0 && s.alpha <= 1 && s.size <= SPARKLE.arm);
      counts.add(JSON.stringify(stars));
    }
    assert.ok(counts.size > 20, "変わり続ける");
  }
  assert.notDeepEqual(sparkleStars("epic", 1, 500, false), sparkleStars("epic", 2, 500, false));
});

test("キラキラ: 動きを減らすときは瞬かず、数はそろっている", () => {
  const at = (/** @type {number} */ t) => sparkleStars("shiny", 3, t, true);
  assert.deepEqual(at(0), at(777));
  assert.equal(at(0).length, SPARKLE.kinds.shiny.count);
});

test("キラキラするアイテムはレアととてもレアだけ。化けた中ボスは、その階に出るふつうのアイテムに見える", () => {
  for (const it of ITEMS) assert.equal(itemSparkle(it.rarity) !== null, it.rarity === "rare" || it.rarity === "epic", it.id);
  for (const u of UNIQUE_MIDBOSSES) {
    if (!u.disguise) continue;
    const item = itemById(u.disguise);
    assert.ok((item.minFloor ?? 1) <= u.floors.min && itemSparkle(item.rarity) === null && RARITY_RATES[u.floors.min - 1][0] > 0, u.species);
  }
});
