// 新しく始める人の初期設定と、敵・仲間・申し出中の印（GD 219 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createControlSettingsStore, hasPlayed, startControlSettings } from "../src/ui/control-settings.js";
import { unitMark } from "../src/ui/board-marks.js";
import { MOVED_KEYS, SAVE_KEYS } from "../src/data/save-keys.js";
import { ALLY_RING, OFFER_HEART } from "../src/data/board-view.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { createBoard } from "../src/ui/board.js";
import { fromAscii } from "./helpers.js";

/** @param {Record<string, string>} [data] */
function open(data = {}) {
  const storage = { getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
  const { itemStep, bumpAttack } = startControlSettings(createControlSettingsStore(storage), storage);
  return { data, now: [itemStep, bumpAttack] };
}
const FRESH = ["auto", true], BEFORE = ["ask", false];

test("新しい保存データでは「自動で拾う」「ぶつかると攻撃」ON。遊び始めたあとに開き直しても変わらない", () => {
  const first = open();
  assert.deepEqual(first.now, FRESH);
  assert.deepEqual(open({ ...first.data, [SAVE_KEYS.save]: "{}", [SAVE_KEYS.guide]: "{}" }).now, FRESH);
  assert.deepEqual(open({ [SAVE_KEYS.sound]: "{}" }).now, FRESH, "音の設定だけなら、まだ遊んでいない");
});

test("遊んだ記録がある人は、設定を変えていなくても今までのまま", () => {
  const keys = [...Object.values(SAVE_KEYS).filter((k) => k !== SAVE_KEYS.sound), ...Object.values(MOVED_KEYS)];
  for (const key of keys) assert.deepEqual(open({ [key]: JSON.stringify({ v: 1, data: null }) }).now, BEFORE, key);
  const stored = (/** @type {object} */ data) => open({ [SAVE_KEYS.controls]: JSON.stringify({ v: 1, data }) }).now;
  assert.deepEqual(stored({ showPad: true }), BEFORE, "前の版の設定に足りない項目");
  assert.deepEqual(stored({ showPad: false, itemStep: "leave", bumpAttack: true }), ["leave", true]);
  assert.equal(hasPlayed({ getItem() { throw new Error("触れない"); } }), false);
});

test("敵には印が付かず、仲間には輪、申し出中にはハートだけが付く", () => {
  const s = fromAscii(["#####", "#@mM#", "#m..#", "#####"]);
  s.offer = /** @type {any} */ ({ ...s.monsters[0], id: undefined, x: 2, y: 2 });
  assert.deepEqual([s.monsters[0], s.allies[0], s.offer, s.player].map((u) => unitMark(s, /** @type {object} */ (u))), [null, "ally", "offer", null]);
});

test("魅了されて主人公側を攻撃する仲間には輪が付かず、魅了が解けると戻る。魅了された敵にも付かない", () => {
  const s = fromAscii(["######", "#@Mm.#", "######"]);
  s.allies[0].ail.enchant = 2;
  s.monsters[0].ail.enchant = 2;
  assert.deepEqual([unitMark(s, s.allies[0]), unitMark(s, s.monsters[0])], [null, null]);
  s.allies[0].ail.enchant = 0;
  assert.equal(unitMark(s, s.allies[0]), "ally");
});

/** 盤面を描いて、輪・駒の絵・ハートを描いた順に記録する @param {import("node:test").TestContext} t @param {import("../src/core/reduce.js").GameState} state */
function drawn(t, state) {
  /** @type {{ kind: "ring" | "actor" | "heart", y: number, bottom: number }[]} */
  const log = [];
  const ctx = new Proxy(/** @type {any} */ ({
    createRadialGradient: () => ({ addColorStop() {} }),
    stroke() { if (this.strokeStyle === ALLY_RING.color) log.push({ kind: "ring", y: 0, bottom: 0 }); },
    drawImage(/** @type {unknown[]} */ ...args) { if (args.length === 5) log.push({ kind: "actor", y: Number(args[2]), bottom: Number(args[2]) + Number(args[4]) }); },
    fillRect(/** @type {number} */ _x, /** @type {number} */ y, /** @type {number} */ _w, /** @type {number} */ h) { if (this.fillStyle === OFFER_HEART.color) log.push({ kind: "heart", y, bottom: y + h }); },
  }), { get: (obj, key) => Reflect.get(obj, key) ?? (() => {}) });
  const blank = new Proxy({}, { get: () => () => {}, set: () => true }); // 絵の下描き用の canvas は記録しない
  let canvases = 0;
  const globals = {
    document: { createElement: () => ({ style: {}, dataset: {}, clientWidth: 640, clientHeight: 640, append() {}, addEventListener() {}, getContext: () => (canvases++ === 0 ? ctx : blank) }) },
    ResizeObserver: class { observe() {} },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }
  createBoard(() => {}).draw(state, 0, null, "s", true, false);
  return log;
}

test("緑の輪は、どの駒の絵よりも先に描く。申し出中はハートだけで、絵より上に出る", (t) => {
  const s = fromAscii(["#######", "#.MmM.#", "#..@..#", "#.....#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 3 }] });
  s.items = [];
  const rings = drawn(t, s);
  assert.deepEqual(rings.map((d) => d.kind), ["ring", "ring", "actor", "actor", "actor"], "輪は仲間の 2 体だけ");
  s.allies[0].ail.enchant = 2;
  assert.equal(drawn(t, s).filter((d) => d.kind === "ring").length, 1, "魅了された仲間には出さない");
  const asking = { ...s, allies: [], monsters: [], offer: /** @type {any} */ ({ ...s.monsters[0], id: undefined, x: 3, y: 3 }) };
  const log = drawn(t, asking), [actor] = log.filter((d) => d.kind === "actor");
  assert.equal(log.some((d) => d.kind === "ring"), false);
  const heart = log.filter((d) => d.kind === "heart"), rows = MONSTER_SPRITES[s.monsters[0].species].frames[0];
  const face = actor.y + (rows.findIndex((r) => /[^.]/u.test(r)) / rows.length) * (actor.bottom - actor.y);
  assert.ok(heart.length > 0);
  assert.ok(heart.every((d) => d.bottom <= face), "顔に重ならない");
});
