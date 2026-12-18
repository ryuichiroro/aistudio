import { test } from "node:test";
import assert from "node:assert/strict";
import { buildScene, createSceneFx } from "../src/fx-lab/scene.js";
import { DEFAULTS } from "../src/data/fx-lab/config.js";
import { COMBAT, CRITICAL_FX, FX, FX_COLORS } from "../src/data/fx.js";
import { createFx } from "../src/ui/fx.js";
import { visibleAt } from "../src/ui/combat-fx.js";
import { drawCritical } from "../src/ui/combat-draw.js";
import { drawOverlays } from "../src/ui/fx-draw.js";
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
    assert.equal(next.events.some(e => e.kind === "attack" && e.attacker === "player" && e.critical),crit);
    if (!crit) continue;
    seen = true;
    const before = structuredClone(next);
    const fx = createFx({ reduced: () => false, visibility: visibleAt });
    fx.play({ ...next, log: [] },0,1,prev);
    const frame = fx.frame(100);
    assert.ok(frame.overlays.some(o => o.effect.kind === "popup" && o.effect.color === COMBAT.gold && o.effect.critical));
    assert.ok(frame.overlays.some(o => o.effect.kind === "critical"));
    assert.ok(frame.overlays.some(o => o.effect.kind === "blood"));
    assert.deepEqual(frame.shake, { x: 0, y: 0 });
    assert.deepEqual(next, before);
  }
  assert.ok(seen);
});

test("会心の斬光には縦と斜めの筋、攻撃方向の帯があり、軽量表示では火花が減る", () => {
  function draw(t, angle, light) {
    const dots = [];
    const ctx = {
      beginPath() {}, fill() {}, arc() {}, stroke() {}, fillRect() {},
      rect(x, y, w, h) { dots.push([x + w / 2, y + h / 2]); },
    };
    const sparks = drawCritical(ctx, { kind: "critical", at: { x: 0, y: 0 }, angle, seed: 5, light }, t, 32);
    return { dots, sparks };
  }
  const early = draw(0.1, 0, false);
  const full = draw(0.4, 0, false);
  const west = draw(0.4, Math.PI, false);
  const light = draw(0.4, 0, true);
  const extent = (dots) => Math.max(...dots.map(([x, y]) => Math.hypot(x, y)));
  assert.ok(extent(full.dots) > extent(early.dots));
  assert.ok(light.dots.some(([x, y]) => Math.abs(x) < 2 && y < -8));
  assert.ok(light.dots.some(([x, y]) => x > 8 && y < -8));
  assert.ok(full.dots.some(([x, y]) => x > 35 && Math.abs(y) < 2));
  assert.ok(west.dots.some(([x, y]) => x < -35 && Math.abs(y) < 2));
  assert.ok(light.sparks < full.sparks);
});

test("会心の盤面は命中から60ms止まり、早送り・動きの軽減・通常攻撃に対応する", () => {
  const critical = buildScene({ ...config, result: "critical" });
  const hit = FX.lunge.duration / 2;
  const resume = hit + CRITICAL_FX.stop;
  const fx = createSceneFx(critical);
  assert.equal(fx.boardTime(hit - 1), hit - 1);
  assert.deepEqual(fx.frame(hit).offsets, fx.frame(resume - 1).offsets);
  assert.equal(fx.boardTime(resume - 1), hit);
  assert.equal(fx.boardTime(resume), resume);
  assert.ok(fx.frame(resume + 25).shake.x > 0);
  assert.deepEqual(fx.frame(resume + CRITICAL_FX.shake.duration).shake, { x: 0, y: 0 });
  assert.equal(fx.busy(hit + CRITICAL_FX.duration), false);

  for (const current of [createSceneFx(critical, "light"), createSceneFx(critical, "normal", true), createSceneFx(buildScene(config))]) {
    assert.equal(current.boardTime(hit + 10), hit + 10);
    assert.deepEqual(current.frame(resume + 25).shake, { x: 0, y: 0 });
  }

  const fast = createFx({ reduced: () => false });
  const speed = FX.fastForward.speed;
  const state = fromAscii(["#####", "#@m.#", "#####"]);
  fast.play({ ...state, events: critical.events }, 0, speed);
  assert.equal(fast.boardTime((resume - 1) / speed), hit / speed);
  assert.equal(fast.boardTime(resume / speed), resume / speed);
  assert.equal(fast.busy((hit + CRITICAL_FX.duration) / speed), false);
});

test("本編の会心の火花と血しぶきはG00の粒子速度3倍と同じ位置に描く", () => {
  const fx = createSceneFx(buildScene({ ...config, result: "critical" }));
  const overlays = fx.frame(150).overlays.filter(({ effect }) => effect.kind === "critical" || effect.kind === "blood");
  function dots(velocity) {
    const positions = [];
    const ctx = {
      save() {}, restore() {}, translate() {}, beginPath() {}, rect() {}, fill() {},
      fillRect(x, y, w, h) { positions.push([x, y, w, h]); },
    };
    drawOverlays(ctx, overlays, 32, velocity === undefined ? undefined : { count: 1, velocity });
    return positions;
  }
  assert.deepEqual(dots(undefined), dots(3));
  assert.notDeepEqual(dots(undefined), dots(1));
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
