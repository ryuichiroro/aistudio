import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS } from "@kit/grid";
import { distance } from "../src/core/body.js";
import { CATALOG, DEFAULTS, FORMS, GROUPS, STAGE } from "../src/data/fx-lab/config.js";
import { buildScene, createSceneFx } from "../src/fx-lab/scene.js";

test("G00 通常攻撃と全スキルを本編の演出・効果音で再生し、終了時刻と巻き戻しを確認", () => {
  for (const { id } of CATALOG) {
    const scene = buildScene({ ...DEFAULTS, skill: id });
    const fx = createSceneFx(scene);
    assert.ok(scene.cues.length && scene.cues.every(c => c.delay < scene.duration), id);
    const first = fx.frame(0);
    assert.ok(fx.busy(scene.duration - 1));
    assert.ok(!fx.busy(scene.duration));
    fx.frame(scene.duration);
    assert.deepEqual(createSceneFx(scene).frame(0), first, id);
  }
});

test("G00 全登場キャラクターで攻撃者と標的を選べ、主人公同士や大物の複数指定も扱える", () => {
  for (const { id } of Object.values(GROUPS).flat()) {
    for (const result of ["defeat", "heal"]) {
      const scene = buildScene({ ...DEFAULTS, attacker: id, target: id, targets: 5, result });
      assert.equal(new Set(scene.actors.map(a => a.id)).size, 6, id);
      assert.equal(Number.isFinite(scene.defeatAt), result === "defeat" && id !== "player");
    }
  }
});

test("G00 8方向・各配置の端で大物を重ねず、全員を枠内に置く", () => {
  for (const formation of Object.keys(FORMS)) for (const direction of DIRECTIONS) for (const gap of [1, 6]) {
    const { actors } = buildScene({ ...DEFAULTS, attacker: DEFAULTS.target, targets: 5, distance: gap, direction, formation });
    for (const a of actors) {
      assert.ok(a.x >= 0 && a.y >= 0 && (a.x + a.size) * STAGE.cell <= STAGE.width && (a.y + a.size) * STAGE.cell <= STAGE.height);
      assert.ok(actors.every(b => b === a || distance(a, b) > 0));
    }
  }
});

test("G00 指定した数値、ミス、無効、回復、範囲攻撃をプレビューに反映", () => {
  for (const result of ["hit", "critical", "miss", "blocked", "heal", "blast"]) {
    const scene = buildScene({ ...DEFAULTS, skill: "", amount: 739, result });
    const [event] = scene.events;
    if (result === "heal") assert.ok(event.kind === "heal" && event.amount === 739);
    else if (result === "blast") {
      assert.equal(event.kind, "blast");
      assert.ok(createSceneFx(scene).frame(10).flash > 0);
    } else {
      assert.equal(event.kind, "attack");
      assert.equal(event.hit, result !== "miss");
      assert.equal(event.damage, result === "hit" || result === "critical" ? 739 : 0);
    }
  }
});
