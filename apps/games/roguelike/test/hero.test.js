import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSprite, spriteSize, attachLayer } from "@kit/pixel";
import { ITEMS } from "../src/data/items.js";
import { EQUIP_SLOTS } from "../src/data/rules.js";
import { PLAYER, WORN_GEAR, SPRITE_SIZE, HERO_TIMING, IDLE_FRAME_MS } from "../src/data/sprites/index.js";
import { heroImage, heroFrame, nextMotion } from "../src/ui/hero.js";

const GEAR = ITEMS.filter((it) => it.effect === "equip");
const FRAMES = Object.entries(PLAYER.poses).flatMap(([pose, frames]) => frames.map((_, index) => ({ pose: /** @type {"idle" | "walk" | "attack"} */ (pose), index })));
const NONE = { weapon: null, armor: null, accessory: null };

test("全装備に主人公へ重ねる絵があり、付け根の向きに default がある", () => {
  for (const it of GEAR) {
    const worn = WORN_GEAR[it.id];
    assert.ok(worn, `${it.id} の重ね絵がない`);
    assert.ok(worn.art.poses.default, it.id);
    for (const [name, p] of Object.entries(worn.art.poses)) assert.deepEqual(checkSprite(p.rows, worn.art.palette), [], `${it.id}.${name}`);
  }
});

test("すべてのコマに、重ね絵が使う取り付け位置がある", () => {
  const names = new Set(Object.values(WORN_GEAR).map((w) => w.anchor));
  for (const pose of Object.keys(PLAYER.poses)) {
    const p = /** @type {"idle" | "walk" | "attack"} */ (pose);
    assert.equal(PLAYER.anchors[p].length, PLAYER.poses[p].length, pose);
    PLAYER.anchors[p].forEach((a, i) => {
      for (const n of names) assert.ok(a[n] && Number.isInteger(a[n].x) && Number.isInteger(a[n].y), `${pose}[${i}].${n}`);
    });
  }
});

test("装備を 1 つ着けた絵は、すべてのコマ・向きで 16×16 に収まり、重ね絵の全ドットが取り付け位置に付いてくる", () => {
  for (const it of GEAR) {
    const worn = WORN_GEAR[it.id];
    const equipment = { ...NONE, [/** @type {string} */ (it.slot)]: it.id };
    for (const { pose, index } of FRAMES) {
      const img = heroImage(equipment, pose, index, "right");
      assert.deepEqual(checkSprite(img.rows, img.palette), [], `${it.id} ${pose}${index}`);
      assert.deepEqual(spriteSize(img.rows), { width: SPRITE_SIZE, height: SPRITE_SIZE });
      const layer = attachLayer(worn.art, PLAYER.anchors[pose][index][worn.anchor]);
      layer.rows.forEach((row, y) => [...row].forEach((sym, x) => {
        if (worn.art.palette[sym] === null) return;
        const gx = x + (layer.x ?? 0), gy = y + (layer.y ?? 0);
        assert.ok(gx >= 0 && gx < SPRITE_SIZE && gy >= 0 && gy < SPRITE_SIZE, `${it.id} ${pose}${index} がはみ出す (${gx},${gy})`);
        assert.equal([...img.rows[gy]][gx], sym, `${it.id} ${pose}${index} (${gx},${gy})`);
      }));
      const left = heroImage(equipment, pose, index, "left");
      assert.deepEqual(left.rows, img.rows.map((r) => [...r].reverse().join("")));
    }
  }
});

test("全部の組み合わせで合成でき、同じ組み合わせには同じ絵を返す", () => {
  const choices = Object.fromEntries(EQUIP_SLOTS.map((s) => [s, [null, ...GEAR.filter((it) => it.slot === s).map((it) => it.id)]]));
  for (const weapon of choices.weapon) for (const armor of choices.armor) for (const accessory of choices.accessory) {
    for (const { pose, index } of FRAMES) heroImage({ weapon, armor, accessory }, pose, index, "right");
  }
  assert.equal(heroImage(NONE, "idle", 0, "right"), heroImage({ ...NONE }, "idle", 0, "right"));
  assert.deepEqual(heroImage(NONE, "walk", 1, "right").rows, PLAYER.poses.walk[1]);
});

test("向きは横に動いた・踏み込んだ方へ変わり、縦だけなら前の向きのまま", () => {
  let m = nextMotion(null, { x: 5, y: 5 }, 0, 0);
  assert.equal(m.facing, "right");
  m = nextMotion(m, { x: 4, y: 5 }, 100, 0);
  assert.deepEqual([m.facing, m.movedAt], ["left", 100]);
  m = nextMotion(m, { x: 4, y: 6 }, 200, 0);
  assert.deepEqual([m.facing, m.movedAt], ["left", 200]);
  m = nextMotion(m, { x: 4, y: 6 }, 300, 1);
  assert.deepEqual([m.facing, m.movedAt], ["right", 200]);
});

test("ポーズは攻撃中なら攻撃、動いた直後は歩き、しばらく止まると待機", () => {
  const m = { x: 0, y: 0, facing: /** @type {const} */ ("right"), movedAt: 1000 };
  assert.deepEqual(heroFrame(m, 1010, true), { pose: "attack", index: 0 });
  assert.equal(heroFrame(m, 1000 + HERO_TIMING.walkHoldMs - 1, false).pose, "walk");
  assert.equal(heroFrame(m, 1000 + HERO_TIMING.walkHoldMs, false).pose, "idle");
  assert.equal(heroFrame(m, 5000 + IDLE_FRAME_MS, false).index, Math.floor((5000 + IDLE_FRAME_MS) / IDLE_FRAME_MS) % 2);
});
