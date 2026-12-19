import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSprite, spriteSize, attachLayer } from "@kit/pixel";
import { ITEMS } from "../src/data/items.js";
import { DIRECTIONS } from "@kit/grid";
import { PLAYER, WORN_GEAR, SPRITE_SIZE, HERO_TIMING, HERO_FACING, IDLE_FRAME_MS } from "../src/data/sprites/index.js";
import { heroImage, heroFrame, nextMotion } from "../src/ui/hero.js";

const WEAPONS = ITEMS.filter(it => it.slot === "weapon");
const VIEWS = /** @type {(keyof typeof PLAYER.views)[]} */ (Object.keys(PLAYER.views));
const POSES = /** @type {const} */ (["idle", "walk", "attack"]);
const FRAMES = POSES.flatMap((pose) => PLAYER.views.side.poses[pose].map((_, index) => ({ pose, index })));
const NONE = { weapon: null, armor: null, accessory: null };

test("全武器に主人公へ重ねる絵があり、付け根の向きに default がある", () => {
  for (const it of WEAPONS) {
    const worn = WORN_GEAR[it.id];
    assert.ok(worn, `${it.id} の重ね絵がない`);
    assert.ok(worn.art.poses.default, it.id);
    for (const [name, p] of Object.entries(worn.art.poses)) assert.deepEqual(checkSprite(p.rows, worn.art.palette), [], `${it.id}.${name}`);
  }
});

test("描く向きは 5 種類で、どれも待機 2・歩き 2・攻撃 1 コマ。8 方向はどれかの向き（と左右反転）に対応する", () => {
  assert.deepEqual(VIEWS.sort(), ["down", "downSide", "side", "up", "upSide"]);
  for (const v of VIEWS) assert.deepEqual(POSES.map((p) => PLAYER.views[v].poses[p].length), [2, 2, 1], v);
  for (const d of DIRECTIONS) assert.ok(PLAYER.views[HERO_FACING[d].view], d);
  assert.deepEqual(DIRECTIONS.filter((d) => HERO_FACING[d].flip).sort(), ["nw", "sw", "w"]);
});

test("すべての向きのすべてのコマに、重ね絵が使う取り付け位置がある", () => {
  for (const v of VIEWS) for (const p of POSES) {
    const art = PLAYER.views[v];
    assert.equal(art.anchors[p].length, art.poses[p].length, `${v}.${p}`);
    art.anchors[p].forEach((a, i) => {
      assert.ok(a.hand && Number.isInteger(a.hand.x) && Number.isInteger(a.hand.y), `${v}.${p}[${i}].hand`);
    });
  }
});

test("武器を持つ絵は、8 方向のすべてのコマで 16×16 に収まり、重ね絵の全ドットが取り付け位置に付いてくる", () => {
  for (const it of WEAPONS) for (const v of VIEWS) {
    const worn = WORN_GEAR[it.id];
    const equipment = { ...NONE, weapon: it.id };
    const right = /** @type {import("@kit/grid").Dir} */ (DIRECTIONS.find((d) => HERO_FACING[d].view === v && !HERO_FACING[d].flip));
    const left = DIRECTIONS.find((d) => HERO_FACING[d].view === v && HERO_FACING[d].flip);
    for (const { pose, index } of FRAMES) {
      const img = heroImage(equipment, right, pose, index);
      assert.deepEqual(checkSprite(img.rows, img.palette), [], `${it.id} ${v} ${pose}${index}`);
      assert.deepEqual(spriteSize(img.rows), { width: SPRITE_SIZE, height: SPRITE_SIZE });
      const layer = attachLayer(worn.art, PLAYER.views[v].anchors[pose][index][worn.anchor]);
      layer.rows.forEach((row, y) => [...row].forEach((sym, x) => {
        if (worn.art.palette[sym] === null) return;
        const gx = x + (layer.x ?? 0), gy = y + (layer.y ?? 0);
        assert.ok(gx >= 0 && gx < SPRITE_SIZE && gy >= 0 && gy < SPRITE_SIZE, `${it.id} ${v} ${pose}${index} がはみ出す (${gx},${gy})`);
        assert.equal([...img.rows[gy]][gx], sym, `${it.id} ${v} ${pose}${index} (${gx},${gy})`);
      }));
      if (!left) continue;
      assert.deepEqual(heroImage(equipment, left, pose, index).rows, img.rows.map((r) => [...r].reverse().join("")));
    }
  }
});

test("全武器と全コマを合成でき、同じ組み合わせには同じ絵を返す", () => {
  for (const weapon of [null, ...WEAPONS.map(it => it.id)]) {
    for (const d of DIRECTIONS) for (const { pose, index } of FRAMES) heroImage({ ...NONE, weapon }, d, pose, index);
  }
  assert.equal(heroImage(NONE, "e", "idle", 0), heroImage({ ...NONE }, "e", "idle", 0));
  assert.deepEqual(heroImage(NONE, "e", "walk", 1).rows, PLAYER.views.side.poses.walk[1]);
  assert.deepEqual(heroImage(NONE, "n", "attack", 0).rows, PLAYER.views.up.poses.attack[0]);
});

test("動いた時刻は位置が変わったときだけ更新する", () => {
  let m = nextMotion(null, { x: 5, y: 5 }, 0);
  assert.equal(m.movedAt, -Infinity);
  m = nextMotion(m, { x: 4, y: 5 }, 100);
  assert.equal(m.movedAt, 100);
  m = nextMotion(m, { x: 4, y: 5 }, 300);
  assert.equal(m.movedAt, 100);
});

test("ポーズは攻撃中なら攻撃、動いた直後は歩き、しばらく止まると待機", () => {
  const m = { x: 0, y: 0, movedAt: 1000 };
  assert.deepEqual(heroFrame(m, 1010, true), { pose: "attack", index: 0 });
  assert.equal(heroFrame(m, 1000 + HERO_TIMING.walkHoldMs - 1, false).pose, "walk");
  assert.equal(heroFrame(m, 1000 + HERO_TIMING.walkHoldMs, false).pose, "idle");
  assert.equal(heroFrame(m, 5000 + IDLE_FRAME_MS, false).index, Math.floor((5000 + IDLE_FRAME_MS) / IDLE_FRAME_MS) % 2);
});
