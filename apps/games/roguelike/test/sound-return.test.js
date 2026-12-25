import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { EVENT_SONGS } from "../src/data/music/index.js";
import { floorSong, themeById } from "../src/data/themes/index.js";
import { songMs } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";
import { pageSound } from "./page-audio.js";

test("別タブから戻って正常に鳴っているとき、何度クリックしても、作り直さず曲も流し直さない（SOUND2）", (t) => {
  const { sound, made, pass, click, hide, show } = pageSound(t);
  sound.update(createGame(5), true, false);
  click();
  assert.equal(made.length, 1);
  for (const away of [200, 60000]) {
    pass(2000);
    hide();
    assert.equal(made[0].state, "suspended", "裏では止まる");
    pass(away);
    show();
    assert.equal(made[0].state, "running", "戻ると続きから鳴る");
    const calls = made[0].calls.length;
    for (let i = 0; i < 10; i++) { click(); pass(150); }
    assert.equal(made.length, 1, "作り直さない");
    assert.equal(made[0].calls.length, calls, "再開も停止もしない");
  }
});

/** 仲間を食べて、食べたときの曲を流し始める @param {ReturnType<typeof pageSound>} page */
function eat(page) {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  page.sound.update(s, true, false);
  page.click();
  page.pass(1000);
  const action = /** @type {const} */ ({ type: "eat", id: s.allies[0].id });
  const next = reduce(s, action);
  page.sound.effects(s, next, action, 1);
  page.sound.update(next, true, false);
  return { next, floor: floorSong(themeById(s.theme), s.floor) };
}

test("食べたときの曲は音の時計で 1 周流れて階の曲に戻る。別タブにいる間は進まない（BGMFIX）", (t) => {
  const page = pageSound(t);
  const { floor } = eat(page);
  const lap = songMs(EVENT_SONGS.darkMeal);
  page.pass(3000);
  page.hide();
  page.pass(60000);
  page.show();
  page.pass(500);
  assert.equal(page.song(), "darkMeal", "裏にいた時間は数えない");
  page.pass(lap - 3500 - 300);
  assert.equal(page.song(), "darkMeal", "1 周の終わりまで続く");
  page.pass(700);
  assert.equal(page.song(), floor);
});

test("食べたときの曲の間に階を移ったら、次の階が同じ曲でもすぐ階の曲に替わり、あとで流し直さない（BGMFIX）", (t) => {
  const page = pageSound(t);
  const { next, floor } = eat(page);
  page.pass(2000);
  assert.equal(page.song(), "darkMeal");
  page.sound.update({ ...next, turn: next.turn + 1 }, true, false);
  page.pass(300);
  assert.equal(page.song(), "darkMeal", "同じ階では続ける");
  const below = { ...next, floor: next.floor + 2, turn: next.turn + 2 };
  assert.equal(floorSong(themeById(below.theme), below.floor), floor, "同じ曲の階");
  page.sound.update(below, true, false);
  page.pass(300);
  assert.equal(page.song(), floor);
  page.pass(20000);
  assert.equal(page.song(), floor);
});

test("食べて倒れたら、食べたときの曲が終わってから止まる", (t) => {
  const page = pageSound(t);
  const { next } = eat(page);
  page.sound.update({ ...next, status: "dead" }, true, false);
  page.pass(5000);
  assert.equal(page.song(), "darkMeal");
  page.pass(10000);
  assert.equal(page.song(), "なし");
});
