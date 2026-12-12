// ぬしの見た目（GD 88 章）: もとの絵から作る、どす黒い色・古傷・角。
import { test } from "node:test";
import assert from "node:assert/strict";
import { SPECIES } from "../src/data/monsters.js";
import { LINEAGES } from "../src/data/lineages.js";
import { HORNS, LINEAGE_HORNS, NUSHI_COLORS, NUSHI_PAD } from "../src/data/nushi-look.js";
import { MONSTER_SPRITES, SPRITE_SIZE } from "../src/data/sprites/index.js";
import { monsterLook, nushiLook } from "../src/ui/nushi-look.js";

const ZAKO = SPECIES.filter((s) => !s.boss && !s.unique);
const light = (/** @type {string} */ hex) => [1, 3, 5].reduce((n, i) => n + parseInt(hex.slice(i, i + 2), 16), 0);

test("どの系統にも角の形がある", () => {
  for (const l of LINEAGES) assert.ok(HORNS[LINEAGE_HORNS[l.id]], l.id);
});

test("どの雑魚も、ぬしの絵は角と傷があり、大きさがそろい、色が暗い", () => {
  for (const s of ZAKO) {
    const look = nushiLook(s.id);
    const base = MONSTER_SPRITES[s.id];
    assert.equal(look.frames.length, base.frames.length, s.id);
    for (const rows of look.frames) {
      assert.equal(rows.length, SPRITE_SIZE + NUSHI_PAD.top, s.id);
      assert.ok(rows.every((r) => r.length === SPRITE_SIZE + NUSHI_PAD.side * 2), s.id);
      const all = rows.join("");
      assert.ok([...all].every((c) => c in look.palette), s.id);
      assert.ok(all.includes("先") && all.includes("角"), `${s.id} 角`);
      assert.ok((all.match(/[傷痕]/g) ?? []).length >= 3, `${s.id} 傷`);
    }
    for (const [of, to] of [[base.palette, look.palette], [base.shinyPalette, look.shinyPalette]]) {
      for (const [k, v] of Object.entries(of)) {
        assert.ok(!(k in NUSHI_COLORS), `${s.id} ${k}`);
        if (v && light(v) > 120) assert.ok(light(/** @type {string} */ (to[k])) < light(v), `${s.id} ${k}`);
      }
    }
  }
});

test("ぬしでなければもとの絵のまま。色違いのぬしは色違いの色をもとにする。同じ絵を使い回す", () => {
  const base = MONSTER_SPRITES.mokori;
  assert.equal(monsterLook({ species: "mokori" }).frames, base.frames);
  assert.equal(monsterLook({ species: "mokori", shiny: true }).palette, base.shinyPalette);
  const nushi = monsterLook({ species: "mokori", nushi: true });
  assert.notDeepEqual(nushi.palette, monsterLook({ species: "mokori", nushi: true, shiny: true }).palette);
  assert.equal(nushi.frames, monsterLook({ species: "mokori", nushi: true }).frames);
});
