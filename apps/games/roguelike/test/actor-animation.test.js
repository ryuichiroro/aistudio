import assert from "node:assert/strict";
import test from "node:test";
import { DIRECTIONS } from "@kit/grid";
import { checkSprite, toColors } from "@kit/pixel";
import { actorClips, actorFrame, CLIP_TIMING, paletteFor } from "../src/data/actor-animation.js";
import { HERO_CHOICES } from "../src/data/hero-look.js";
import { SPECIES } from "../src/data/monsters.js";
import { NUSHI_PAD, NUSHI_TINT } from "../src/data/nushi-look.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { chooseActorFrame, heroAnimation, monsterAnimation } from "../src/ui/actor-motion.js";

/** @param {ReturnType<typeof heroAnimation>} animation @param {string} label */
function checkClips(animation, label) {
  const { clips, palette } = animation;
  assert.deepEqual(Object.keys(clips), Object.keys(CLIP_TIMING), label);
  for (const [name, clip] of Object.entries(clips)) {
    for (const frame of clip.frames) {
      assert.ok(Number.isInteger(frame.durationMs) && frame.durationMs > 0, `${label}/${name}`);
      assert.deepEqual(checkSprite(frame.rows, palette), [], `${label}/${name}`);
      assert.deepEqual(Object.keys(frame.anchors), ["head", "hand", "foot"], `${label}/${name}`);
      for (const { x, y } of Object.values(frame.anchors)) {
        assert.ok(Number.isInteger(x) && x >= 0 && x < [...frame.rows[0]].length, `${label}/${name} x`);
        assert.ok(Number.isInteger(y) && y >= 0 && y < frame.rows.length, `${label}/${name} y`);
      }
    }
  }
}

test("全キャラに6種のアニメの型がそろい、コマ時間と付け位置を使える", () => {
  const equipment = { weapon: "greatsword", armor: null, accessory: null };
  for (const { id } of HERO_CHOICES) for (const dir of DIRECTIONS) {
    const animation = heroAnimation(equipment, dir, id);
    checkClips(animation, `${id}/${dir}`);
    const frame = chooseActorFrame(animation, 140, 0, false);
    assert.equal(frame, animation.clips.walk.frames[1]);
    assert.equal(frame.rows.length, 32);
  }
  for (const { id } of SPECIES) checkClips(monsterAnimation({ species: id }), id);

  const normal = monsterAnimation({ species: "mokori" });
  const nushi = monsterAnimation({ species: "mokori", nushi: true });
  checkClips(nushi, "通常のぬし");
  assert.equal(nushi.clips.idle.frames[0].anchors.foot.x, normal.clips.idle.frames[0].anchors.foot.x + NUSHI_PAD.side);
  assert.equal(nushi.clips.idle.frames[0].anchors.foot.y, normal.clips.idle.frames[0].anchors.foot.y + NUSHI_PAD.top);
  const boss = monsterAnimation({ species: "ooguro" });
  assert.equal(actorFrame(boss.clips.attack, 69).rows, MONSTER_SPRITES.ooguro.frames[0]);
  assert.equal(actorFrame(boss.clips.attack, 70).rows, MONSTER_SPRITES.ooguro.attack);
  assert.equal(actorFrame(boss.clips.fallen, 500).rows, MONSTER_SPRITES.ooguro.down);

  const a = { rows: ["x..", "..."], anchors: { hand: { x: 0, y: 0 } }, durationMs: 30 };
  const b = { rows: ["...", "..x"], durationMs: 90 };
  const { idle, attack } = actorClips({ idle: [a, b], attack: [a, { ...a, durationMs: 25 }, b, b] }, { flip: true });
  assert.equal(actorFrame(idle, 29), idle.frames[0]);
  assert.equal(actorFrame(idle, 30), idle.frames[1]);
  assert.equal(actorFrame(idle, 120), idle.frames[0]);
  assert.deepEqual(idle.frames[0].rows, ["..x", "..."]);
  assert.deepEqual(idle.frames[0].anchors.hand, { x: 2, y: 0 });
  assert.equal(actorFrame(attack, 55), attack.frames[2]);
  assert.equal(actorFrame(attack, 1000), attack.frames[3]);
  const custom = { ...boss, clips: { ...boss.clips, attack } };
  assert.equal(chooseActorFrame(custom, 0, 0, false, { kind: "attack", elapsed: 69 }), attack.frames[1]);
  assert.equal(chooseActorFrame(custom, 0, 0, false, { kind: "attack", elapsed: 70 }), attack.frames[2]);
  for (const [right, left] of [["ne", "nw"], ["se", "sw"]]) {
    const r = heroAnimation(equipment, /** @type {import("@kit/grid").Dir} */ (right), "A").clips.attack.frames[1];
    const l = heroAnimation(equipment, /** @type {import("@kit/grid").Dir} */ (left), "A").clips.attack.frames[1];
    assert.deepEqual(l.anchors.hand, { x: 31 - r.anchors.hand.x, y: r.anchors.hand.y });
  }
});

test("通常・色違い・ぬしの配色差し替えが元の画像と透明を保つ", () => {
  const base = Object.freeze({ ".": null, a: "#112233", b: "#8899aa", t: null });
  const rows = Object.freeze([".ab", "t.a"]);
  const before = toColors(rows, base);
  const variants = { base, shiny: { a: "#aabbcc", ".": "#ffffff" }, nushi: { a: "#000000", t: "#ffffff", unknown: "#ffffff" } };
  const shiny = paletteFor(variants, { shiny: true });
  const combined = paletteFor(variants, { shiny: true, nushi: true });
  assert.deepEqual(toColors(rows, shiny), [[null, "#aabbcc", "#8899aa"], [null, null, "#aabbcc"]]);
  assert.deepEqual(toColors(rows, combined), [[null, "#000000", "#8899aa"], [null, null, "#000000"]]);
  assert.equal(Object.hasOwn(combined, "unknown"), false);
  assert.deepEqual(toColors(rows, base), before);

  const sprite = MONSTER_SPRITES.mokori;
  const oldRows = sprite.frames[0].slice();
  const oldColors = { ...sprite.palette }, oldShiny = { ...sprite.shinyPalette };
  const colorKey = Object.keys(sprite.palette).find(k => typeof sprite.palette[k] === "string" && sprite.palette[k] !== sprite.shinyPalette[k]);
  assert.ok(colorKey);
  const normal = monsterAnimation({ species: "mokori" });
  const alternate = monsterAnimation({ species: "mokori", shiny: true });
  const nushi = monsterAnimation({ species: "mokori", nushi: true });
  const alternateNushi = monsterAnimation({ species: "mokori", shiny: true, nushi: true });
  /** @param {string} hex */
  const tint = hex => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * NUSHI_TINT.keep + parseInt(NUSHI_TINT.color.slice(i, i + 2), 16) * (1 - NUSHI_TINT.keep)).toString(16).padStart(2, "0")).join("");
  assert.equal(normal.palette[colorKey], oldColors[colorKey]);
  assert.equal(alternate.palette[colorKey], oldShiny[colorKey]);
  assert.equal(nushi.palette[colorKey], tint(/** @type {string} */ (oldColors[colorKey])));
  assert.equal(alternateNushi.palette[colorKey], tint(/** @type {string} */ (oldShiny[colorKey])));
  for (const animation of [normal, alternate, nushi, alternateNushi]) assert.equal(animation.palette["."], null);
  assert.equal(alternate.clips.idle.frames[0].rows, sprite.frames[0]);
  assert.equal(alternateNushi.clips.idle.frames[0].rows, nushi.clips.idle.frames[0].rows);
  assert.deepEqual(sprite.frames[0], oldRows);
  assert.deepEqual(sprite.palette, oldColors);
  assert.deepEqual(sprite.shinyPalette, oldShiny);
});
