import { test } from "node:test";
import assert from "node:assert/strict";
import { ELEMENTS, lookOf } from "../src/data/skill-fx.js";
import { ELEMENT_NAMES, SUPPORT, styleOf } from "../src/data/element-fx.js";
import { elementHit } from "../src/ui/element-draw.js";
import { DEFAULTS } from "../src/data/fx-lab/config.js";
import { buildScene, createSceneFx } from "../src/fx-lab/scene.js";

/** @param {import("../src/data/skill-fx.js").Look} look @param {boolean} light */
function record(look, light) {
  const dots = [];
  const ctx = {
    fillStyle: "", globalAlpha: 1,
    fillRect(...args) {
      assert.ok(args.every(Number.isFinite));
      assert.ok(this.globalAlpha >= 0 && this.globalAlpha <= 1);
      dots.push([this.fillStyle, ...args]);
    },
  };
  const count = elementHit(ctx, look, 13, 0.52, 48, { light, count: 1, velocity: 1 });
  return { count, dots };
}

test("属性の描画は同じ種と時刻で一致し、軽量では粒が減る", () => {
  assert.equal(lookOf("future-skill"), ELEMENTS.blade);
  assert.equal(styleOf({ ...ELEMENTS.fire }), undefined);
  const shapes = new Set();
  for (const [name,look] of Object.entries({ ...ELEMENTS, ...SUPPORT })) {
    assert.equal(styleOf(look),name);
    if (name in ELEMENTS) assert.ok(ELEMENT_NAMES[name]);
    if (name === "blade") continue;
    const full = record(look,false);
    const light = record(look,true);
    assert.deepEqual(full,record(look,false));
    assert.ok(light.count < full.count && light.dots.length < full.dots.length,name);
    const shape = JSON.stringify(full.dots.map(d => d.slice(1)));
    assert.ok(!shapes.has(shape),name);
    shapes.add(shape);
  }
});

test("回復・強化・弱体は技名なしでも対象ごとに表示し、OFFなら出さない", () => {
  for (const result of ["heal","boost","weaken"]) {
    const scene = buildScene({ ...DEFAULTS, skill: "", result, targets: 3, target: "enemy:mokori" });
    for (const mode of ["normal","light","off"]) {
      const frame = createSceneFx(scene,mode).frame(200);
      const hits = frame.overlays.map(o => o.effect).filter(e => e.kind === "burst");
      assert.equal(hits.length,mode === "off" ? 0 : 3);
      for (const hit of hits) {
        assert.equal(styleOf(hit.look),result);
        assert.equal(!!hit.light,mode === "light");
      }
    }
  }
});
