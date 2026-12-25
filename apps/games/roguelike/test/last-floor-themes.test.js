// 5 階に足した 2 景色と 2 曲（GD 267 章）: 絵と曲が受け取ったときのままか、選ばれ方・敵・曲・飾りの置き方・壁当て。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRng } from "@kit/rng";
import { heroPush } from "../src/core/hero-push.js";
import { walkDistances } from "../src/core/midboss-place.js";
import { speciesForFloor } from "../src/core/monster.js";
import { createGame } from "../src/core/reduce.js";
import { pickTheme } from "../src/core/scenery.js";
import { TILE, WALKABLE_TILES } from "../src/data/dungeon.js";
import { speciesById } from "../src/data/monsters.js";
import { NORMAL_SONGS } from "../src/data/music/index.js";
import { FLOORS } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { themeById, themesForFloor } from "../src/data/themes/index.js";
import { chooseMusic } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";

const sha = (/** @type {unknown} */ v) => createHash("sha256").update(JSON.stringify(v)).digest("hex");

/** gearKeep は、蒸気の炉の帯を明るくしたあとの値 */
const ART = {
  starShrine: "7f16589e9c8e230fb858b5474aa8c4ab5dde8a48f7c62c92c090574862bced80",
  gearKeep: "e01f3b51290a39430c2eccaaa7acd574d0b6868db4ebf327c5aeaabcfa92a70b",
};
const SONGS = {
  starwheel: "dd932e4b8987282d816a6cacaff861538888c52053c549c9c1d2ddadf5b8bba1",
  ironclock: "542c55441856eaa2ad06b24f106e44ad909bfa9b3b1da19897633cc2becdce04",
};
const IDS = Object.keys(ART);

test("足した 2 景色の絵と色、2 曲は、決めたときのまま", () => {
  for (const [id, want] of Object.entries(ART)) {
    const t = themeById(id);
    assert.equal(t.id, id);
    assert.equal(sha([t.palettes.lit, t.palettes.seen, t.floor, t.wall, t.decos.map((d) => d.rows)]), want, id);
  }
  for (const [name, want] of Object.entries(SONGS)) assert.equal(sha(NORMAL_SONGS[name]), want, name);
});

test("5 階では 3 つの景色がどれも選ばれ、1〜4 階には足した 2 つが出ない", () => {
  const last = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const rng = createRng(seed);
    /** @type {string[]} */
    const past = [];
    for (let f = 1; f < FLOORS.last; f++) past.push(pickTheme(rng, f, false, past));
    assert.ok(!past.some((id) => IDS.includes(id)), past.join(","));
    last.add(pickTheme(rng, FLOORS.last, true, past));
  }
  assert.deepEqual([...last].sort(), ["gearKeep", "oldCastle", "starShrine"]);
  for (let f = 1; f < FLOORS.last; f++) assert.ok(!themesForFloor(f, false).some((t) => IDS.includes(t.id)), `${f}F`);
});

test("足した 2 景色は、その景色の敵が 9 種以上いて、専用の曲が流れる", () => {
  for (const id of IDS) {
    const n = speciesForFloor(FLOORS.last, id).filter((s) => speciesById(s).themes?.includes(id)).length;
    assert.ok(n >= 9, `${id}: ${n}`);
  }
  const songs = IDS.map((theme) => chooseMusic(null, createGame(3, { startFloor: FLOORS.last, theme }), true, null));
  assert.deepEqual(songs, [{ kind: "normal", song: "starwheel" }, { kind: "normal", song: "ironclock" }]);
});

test("足した 2 景色: 飾りを置いても歩けるマスが全部つながり、大ボスの部屋の中に飾りがない", () => {
  for (const theme of IDS) for (let seed = 1; seed <= 25; seed++) {
    const { map, player, bossRoom } = createGame(seed, { startFloor: FLOORS.last, theme });
    const at = `${theme} シード ${seed}`;
    const reached = walkDistances(map, player).filter((d) => d >= 0).length;
    assert.equal(reached, map.tiles.filter((t) => WALKABLE_TILES.includes(t)).length, at);
    assert.ok(map.tiles.includes(TILE.block), `${at}: 飾りがある`);
    assert.ok(bossRoom, at);
    for (let y = bossRoom.y; y < bossRoom.y + bossRoom.h; y++) for (let x = bossRoom.x; x < bossRoom.x + bossRoom.w; x++) {
      assert.notEqual(map.tiles[y * map.width + x], TILE.block, at);
    }
  }
});

test("敵を景色の通れない飾りへ押すと、壁と同じ壁当てになる", () => {
  /** 主人公の 3 マス先が stop のとき、敵を押したあと @param {string} theme @param {number} stop */
  const pushed = (theme, stop) => {
    const s = fromAscii(["########", "#@m....#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
    s.theme = theme;
    s.map.tiles[s.map.width + 4] = stop;
    s.player.passives = ["slam"];
    s.monsters[0].hp = 999;
    heroPush(s, createRng(5), s.monsters[0], skillById("shove"));
    return s;
  };
  for (const theme of IDS) {
    const [deco, wall] = [pushed(theme, TILE.block), pushed(theme, TILE.wall)];
    assert.ok(deco.events.some((e) => e.kind === "crash" && e.into === "wall"), theme);
    assert.ok(deco.monsters[0].x === 3 && deco.monsters[0].hp < 999 && deco.monsters[0].ail.bind > 0, theme);
    assert.deepEqual([deco.monsters, deco.events, deco.log], [wall.monsters, wall.events, wall.log], theme);
  }
});
