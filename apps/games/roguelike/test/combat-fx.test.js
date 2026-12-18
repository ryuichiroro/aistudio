import { test } from "node:test";
import assert from "node:assert/strict";
import { buildScene, createSceneFx } from "../src/fx-lab/scene.js";
import { DEFAULTS } from "../src/data/fx-lab/config.js";
import { COMBAT, FX_COLORS } from "../src/data/fx.js";
import { createFx } from "../src/ui/fx.js";
import { criticalHits, visibleAt } from "../src/ui/combat-fx.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

const config = { ...DEFAULTS, skill: "", distance: 1, target: "enemy:mokori" };
test("8方向の被弾は描画だけ。強度と軽量・OFF", () => {
  for (const direction of /** @type {const} */ (["e","w","n","s","ne","nw","se","sw"])) {
    const scene = buildScene({ ...config, direction });
    const before = structuredClone(scene.actors);
    const normal = createSceneFx(scene).frame(100);
    const light = createSceneFx(scene, "light").frame(100);
    const weak = createSceneFx(buildScene({ ...config, direction, amount: 1 })).frame(100);
    const [a,b] = scene.actors;
    const p = normal.recoil[1];
    assert.equal(Math.sign(p.x), Math.sign(b.x - a.x));
    assert.equal(Math.sign(p.y), Math.sign(b.y - a.y));
    for (const f of [light,weak]) assert.ok(Math.hypot(p.x,p.y) > Math.hypot(f.recoil[1].x,f.recoil[1].y));
    assert.deepEqual(scene.actors, before);
    assert.equal(createSceneFx(scene,"off").busy(0), false);
  }
});

test("本編の会心判定と演出が一致し、乱数と座標を変更しない", () => {
  const base = fromAscii(["#####","#@m.#","#####"]);
  base.player.equipment.weapon = "thunderspear";
  let seen = false;
  for (let seed = 1; seed <= 200 && !seen; seed++) {
    const prev = { ...base, rngState: seed };
    const next = reduce(prev, { type: "attack", dir: "e" });
    const crit = next.log.some(line => line.includes("会心"));
    assert.equal(criticalHits(next,prev).size > 0,crit);
    if (!crit) continue;
    seen = true;
    const before = structuredClone(next);
    const fx = createFx({ reduced: () => false, visibility: visibleAt });
    fx.play(next,0,1,prev);
    const frame = fx.frame(100);
    assert.ok(frame.overlays.some(o => o.effect.kind === "popup" && o.effect.color === COMBAT.gold && o.effect.critical));
    assert.ok(frame.overlays.some(o => o.effect.kind === "strike" && o.effect.critical));
    assert.ok(Math.hypot(frame.shake.x,frame.shake.y) > 0);
    assert.deepEqual(next, before);
  }
  assert.ok(seen);
});

test("3体の撃破は同時に始まり、それぞれの絵を保持する", () => {
  const scene = buildScene({ ...config, targets: 3, result: "defeat" });
  assert.ok(scene.actors.slice(1).every(a => a.defeatAt === scene.defeatAt));
  const frame = createSceneFx(scene).frame(scene.defeatAt + 10);
  assert.equal(frame.overlays.filter(o => o.effect.kind === "particles" && o.effect.ghost?.species === "mokori").length,3);
});

test("視界外の攻撃は出さず、同じ位置の数字は別の高さに固定する", () => {
  const state = fromAscii(["########","#@.#..m#","########"]);
  const at = {x:1,y:1};
  const fx = createFx({ reduced: () => false, visibility: visibleAt });
  fx.play({ ...state,events:[{kind:"attack",attacker:1,target:"player",from:{x:6,y:1},to:at,hit:true,damage:3}] },0,1);
  assert.equal(fx.busy(0),false);
  fx.play({ ...state,events:[{kind:"heal",unit:"player",amount:7},{kind:"heal",unit:"player",amount:8}] },0,1);
  const labels = fx.frame(90).overlays.map(o => o.effect).filter(e => e.kind === "popup");
  assert.equal(labels.length,2);
  assert.notEqual(labels[0].lane,labels[1].lane);
  assert.equal(labels[1].color, FX_COLORS.heal);
  const last = fx.frame(540).overlays[0].effect;
  assert.ok(last.kind === "popup" && last.lane === labels[1].lane);
});
