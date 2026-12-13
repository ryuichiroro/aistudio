import { test } from "node:test";
import assert from "node:assert/strict";
import { bossBar, foeBar } from "../src/ui/foe-hp.js";
import { monsterPower } from "../src/core/effective.js";
import { fromAscii } from "./helpers.js";

/** 敵 1 体だけの盤面 @param {string} c @param {object} [extra] */
function withFoe(c, extra = {}) {
  const s = fromAscii(["######", `#@.${c}.#`, "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }], level: 5 });
  const m = s.monsters[0];
  Object.assign(m, extra);
  return { s, m, max: monsterPower(m).hp };
}

test("雑魚とぬし: 傷ついたときだけ出し、3 割以下で危険の色", () => {
  for (const extra of [{}, { nushi: true }]) {
    const { s, m, max } = withFoe("m", extra);
    assert.equal(foeBar(s, m), null, "満タン");
    m.hp = max - 1;
    assert.equal(foeBar(s, m)?.danger, false);
    m.hp = 1;
    assert.deepEqual([foeBar(s, m)?.danger, (foeBar(s, m)?.percent ?? 0) > 0], [true, true]);
  }
});

test("中ボスとぬし専用モンスター: 戦いが始まれば満タンでも出す", () => {
  const mid = withFoe("m", { home: { x: 3, y: 1 } });
  assert.equal(foeBar(mid.s, mid.m), null, "まだ気づいていない");
  mid.m.alert = 1;
  assert.equal(foeBar(mid.s, mid.m)?.percent, 100);
  const lord = withFoe("m", { lair: { x: 1, y: 1, w: 4, h: 1 }, still: true });
  assert.equal(foeBar(lord.s, lord.m), null, "休んでいる");
  lord.m.still = false;
  assert.equal(foeBar(lord.s, lord.m)?.percent, 100);
});

test("隠れている敵には出さず、影は本体と同じバーで見分けがつかない", () => {
  const { s, m, max } = withFoe("m", { home: { x: 3, y: 1 }, alert: 0 });
  m.hp = Math.ceil(max / 2);
  assert.equal(foeBar(s, { ...m, disguised: true }), null);
  assert.equal(foeBar(s, { ...m, under: 2 }), null);
  const shade = { ...m, id: 99, home: null, shade: true, by: m.id, hp: 1, scale: 0.5 };
  s.monsters.push(shade);
  assert.deepEqual(foeBar(s, shade), foeBar(s, m));
});

test("大ボス: 見てから大きいバーに出し、関門の目盛りと守りの状態が付く。細いバーは出さない", () => {
  const { s, m, max } = withFoe("B");
  assert.equal(bossBar(s), null, "まだ見ていない");
  m.metTurn = 3;
  assert.equal(bossBar(s)?.percent, 100);
  assert.deepEqual(bossBar(s)?.gates.map(Math.round), [67, 33]);
  m.hp = Math.ceil((max * 2) / 3);
  m.locked = true;
  assert.equal(bossBar(s)?.locked, true);
  assert.equal(foeBar(s, m), null);
  m.species = "mayunonushi";
  assert.deepEqual(bossBar(s)?.gates, [50, 25], "ボスごとの関門");
  s.monsters = [];
  assert.equal(bossBar(s), null, "倒した");
});
