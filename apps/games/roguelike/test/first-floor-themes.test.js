// 1 階に足した 2 景色と 4 曲（GD 242 章）: 絵と曲が受け取ったときのままか、1・2 階の景色・敵・曲。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRng } from "@kit/rng";
import { speciesForFloor } from "../src/core/monster.js";
import { pickTheme } from "../src/core/scenery.js";
import { speciesById } from "../src/data/monsters.js";
import { NORMAL_SONGS } from "../src/data/music/index.js";
import { floorSong, themeById, themesForFloor } from "../src/data/themes/index.js";

const sha = (/** @type {unknown} */ v) => createHash("sha256").update(JSON.stringify(v)).digest("hex");

const ART = {
  gemVault: "db07f91328112361c9378d426d9043671f4164d58c68e5e482cdfd75bb826739",
  palmShore: "e3b2bc116193646358731ff3c097754c05a835649b8613073545e34beaf39252",
};
const SONGS = {
  jewelbox: "7801a5f50d76f8e1f5f3ada3787de3c1aaa89dec7cb9276fffc0910d0d51ebf5",
  goldvein: "f560d0b3414f50b7ad20a7bed56614e4f907b90339ad2e619dc0edc40b07f9b9",
  palmshade: "1cf2f9cc54b1ac9096491852e3403729b61729400b97d23f0a5cfc62f59fed5b",
  coralwave: "7abe5a7a6e7f2550249b644c01808cef735df0538af932721af1a4763a8e428f",
};

test("足した 2 景色の絵と色、4 曲は、受け取ったときのまま", () => {
  for (const [id, want] of Object.entries(ART)) {
    const t = themeById(id);
    assert.equal(t.id, id);
    assert.equal(sha([t.palettes.lit, t.palettes.seen, t.floor, t.wall, t.decos.map((d) => d.rows)]), want, id);
  }
  for (const [name, want] of Object.entries(SONGS)) assert.equal(sha(NORMAL_SONGS[name]), want, name);
});

test("1 階に出る景色は 5 種で、どれも選ばれる。1〜4 階で同じ景色は二度出ない", () => {
  const ids = themesForFloor(1, false).map((t) => t.id);
  assert.deepEqual([...ids].sort(), ["gemVault", "mossCave", "palmShore", "rootHollow", "sunkenRuins"]);
  const first = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const rng = createRng(seed);
    /** @type {string[]} */
    const past = [];
    for (let f = 1; f <= 4; f++) past.push(pickTheme(rng, f, false, past));
    assert.equal(new Set(past).size, 4, past.join(","));
    first.add(past[0]);
  }
  assert.equal(first.size, 5);
});

test("足した 2 景色は 1 階でも 2 階でも、その景色の敵が 9 種以上いる", () => {
  for (const id of Object.keys(ART)) for (const f of [1, 2]) {
    const n = speciesForFloor(f, id).filter((s) => speciesById(s).themes?.includes(id)).length;
    assert.ok(n >= 9, `${id} ${f}F: ${n}`);
  }
});

test("足した 2 景色は 1 階と 2 階で違う曲", () => {
  const songs = (/** @type {string} */ id) => [1, 2].map((f) => floorSong(themeById(id), f));
  assert.deepEqual(songs("gemVault"), ["jewelbox", "goldvein"]);
  assert.deepEqual(songs("palmShore"), ["palmshade", "coralwave"]);
});
