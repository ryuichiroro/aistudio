// 大きい地図の拡大と印の押し方（GD 61・257 章）: スクロールと二本指で拡大、なぞって動かす、押したらワープの確認だけ。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";
import { MAP_VIEW } from "../src/data/map-view.js";
import { createMapViews } from "../src/ui/map-view.js";

before(installDom);
after(removeDom);

const STAIRS = { x: 18, y: 2 }, LAMP = { x: 2, y: 2 }, BOX = { x: 18, y: 7 };
/** 画面での地図の左上 */
const ORIGIN = { left: 30, top: 50 };
const px = (/** @type {string} */ text) => Number.parseFloat(text);

/** 地図を開いた画面。canvas の位置は ORIGIN に決めておく @param {boolean} phone */
function open(phone) {
  const s = fromAscii(["#######################", ...Array(8).fill("#..@..................#"), "#######################"].map((r, y) => (y === 1 ? r : r.replace("@", "."))));
  const state = { ...s, seen: s.seen.map(() => 1), waypoints: [{ ...LAMP, lit: false }], chests: [{ ...BOX }, { ...STAIRS }], reached: [STAIRS, LAMP, BOX] };
  const board = Object.assign(new El(), phone ? { clientWidth: 390, clientHeight: 500 } : { clientWidth: 900, clientHeight: 420 });
  /** @type {import("@kit/grid").Point[]} */
  const asked = [];
  let closed = 0;
  const maps = createMapViews(/** @type {any} */ (board), { onOpen() {}, onClose() { closed++; }, onWarp() {}, onSpot: (at) => asked.push({ x: at.x, y: at.y }) });
  const full = /** @type {any} */ (maps.element);
  for (const el of [full, ...full.all()]) Object.assign(el, { offsetHeight: 0, offsetTop: 0, setPointerCapture() {} });
  const canvas = full.all().find((/** @type {any} */ el) => el.style.imageRendering === "pixelated");
  canvas.getBoundingClientRect = () => {
    const [width, height] = [px(canvas.style.width), px(canvas.style.height)];
    return { ...ORIGIN, width, height, right: ORIGIN.left + width, bottom: ORIGIN.top + height };
  };
  maps.update(state, true, phone);
  const kind = phone ? "touch" : "mouse";
  /** 地図の上の出来事を、親まで伝える @param {string} type @param {object} more */
  const send = (type, more) => {
    let stopped = false;
    const e = { target: canvas, pointerType: kind, pointerId: 1, isPrimary: true, button: 0, buttons: 1, detail: 1, deltaMode: 0, ...more, preventDefault() {}, stopPropagation() { stopped = true; } };
    for (let el = canvas; el && !stopped; el = el.parent) for (const f of el.handlers[type] ?? []) f(e);
  };
  const touch = (/** @type {string} */ type, /** @type {number} */ id, /** @type {number} */ x, /** @type {number} */ y) => send(type, { pointerId: id, isPrimary: id === 1, clientX: x, clientY: y });
  const spot = (/** @type {import("@kit/grid").Point} */ at) => { const r = maps.spotRect(at); return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, cell: r.right - r.left }; };
  return {
    asked, closed: () => closed, send, touch, spot, cell: () => spot(LAMP).cell,
    /** 押して離す。その間に slip だけずれる @param {number} x @param {number} y @param {number} [slip] */
    press(x, y, slip = 0) { touch("pointerdown", 1, x, y); touch("pointermove", 1, x + slip, y); touch("pointerup", 1, x + slip, y); send("click", { clientX: x + slip, clientY: y }); },
    /** 1 本指かマウスでなぞる @param {number} dx @param {number} dy */
    drag(dx, dy) { touch("pointerdown", 1, 200, 120); touch("pointermove", 1, 200 + dx / 2, 120 + dy / 2); touch("pointermove", 1, 200 + dx, 120 + dy); touch("pointerup", 1, 200 + dx, 120 + dy); send("click", { clientX: 200 + dx, clientY: 120 + dy }); },
    wheel: (/** @type {number} */ deltaY, x = 200, y = 120) => send("wheel", { deltaY, clientX: x, clientY: y }),
    /** 二本指の間を from から to にする（中心は 200,120） @param {number} from @param {number} to */
    pinch(from, to) {
      touch("pointerdown", 1, 200 - from / 2, 120); touch("pointerdown", 2, 200 + from / 2, 120);
      for (let i = 1; i <= 4; i++) { const d = (from + ((to - from) * i) / 4) / 2; touch("pointermove", 1, 200 - d, 120); touch("pointermove", 2, 200 + d, 120); }
      touch("pointerup", 2, 200 + to / 2, 120); touch("pointerup", 1, 200 - to / 2, 120);
      send("click", { clientX: 200 - to / 2, clientY: 120 });
    },
  };
}

test("印を押すと、輪の内側ならどこでも拡大率は変わらずワープの確認が出る。印のない所や 2 回続けて押しても拡大しない", () => {
  for (const phone of [false, true]) {
    const g = open(phone), at = g.spot(STAIRS), cell = g.cell();
    g.press(at.x, at.y);
    g.press(at.x - cell * 1.9, at.y, 3);
    assert.deepEqual([g.asked, g.cell()], [[STAIRS, STAIRS], cell], `phone ${phone}`);
    const none = g.spot({ x: 9, y: 5 });
    g.press(none.x, none.y);
    g.press(none.x, none.y);
    assert.deepEqual([g.asked.length, g.cell(), g.closed()], [2, cell, 0], `phone ${phone}: 印のない所`);
  }
});

test("拡大して動かしたあとも、押した印と選ばれる印が一致する", () => {
  for (const phone of [false, true]) {
    const g = open(phone), first = g.cell();
    if (phone) g.pinch(80, 200); else for (let i = 0; i < 4; i++) g.wheel(-100);
    assert.ok(g.cell() > first * 1.5, `phone ${phone}: 拡大`);
    for (const [name, at, way] of /** @type {const} */ ([["左上", LAMP, 900], ["右上", STAIRS, -900], ["右下", BOX, -900]])) {
      const before = g.spot(at);
      g.drag(way, at === BOX ? -900 : 900);
      if (at !== LAMP) assert.notDeepEqual(g.spot(at), before, `${name}: 動く`);
      const p = g.spot(at);
      g.press(p.x, p.y, 2);
      assert.deepEqual(g.asked.pop(), at, `phone ${phone} ${name}`);
      assert.equal(g.asked.length, 0, "なぞっただけでは出ない");
    }
  }
});

test("スクロールと二本指で、指した所を中心に拡大・縮小し、上限と下限を超えない", () => {
  const pc = open(false), fit = pc.cell(), mark = pc.spot(LAMP);
  pc.wheel(-100, mark.x, mark.y);
  const near = pc.spot(LAMP);
  assert.ok(near.cell > fit && near.cell < fit * MAP_VIEW.maxZoom);
  const right = pc.spot({ x: 11, y: 4 });
  pc.wheel(-100, right.x, right.y);
  const kept = pc.spot({ x: 11, y: 4 });
  assert.ok(Math.hypot(kept.x - right.x, kept.y - right.y) <= 2, "カーソルの下は動かない");
  for (let i = 0; i < 40; i++) pc.wheel(-100);
  assert.equal(pc.cell(), fit * MAP_VIEW.maxZoom);
  for (let i = 0; i < 40; i++) pc.wheel(100);
  assert.deepEqual([pc.cell(), pc.spot(LAMP)], [fit, mark], "全体に戻る");

  const phone = open(true), small = phone.cell();
  phone.pinch(60, 120);
  assert.ok(Math.abs(phone.cell() / small - 2) < 0.1, `${phone.cell() / small}`);
  phone.pinch(20, 380);
  assert.equal(phone.cell(), small * MAP_VIEW.maxZoom);
  phone.pinch(380, 10);
  assert.equal(phone.cell(), small);
});

test("動かしても、地図の外は見えない", () => {
  const g = open(false);
  for (let i = 0; i < 4; i++) g.wheel(-100);
  g.drag(5000, 5000);
  const a = g.spot({ x: 0, y: 0 });
  assert.deepEqual([Math.round(a.x - a.cell / 2), Math.round(a.y - a.cell / 2)], [ORIGIN.left, ORIGIN.top]);
  g.drag(-5000, -5000);
  const b = g.spot({ x: 22, y: 9 });
  assert.ok(b.x > ORIGIN.left && b.x < ORIGIN.left + 900 && b.y > ORIGIN.top && b.y < ORIGIN.top + 420, JSON.stringify(b));
});

test("なぞったあとと二本指を離したあとは、印の上でもワープの確認が出ず、地図も閉じない。次に押せば出る", () => {
  for (const phone of [false, true]) {
    const g = open(phone);
    const slide = () => { const p = g.spot(STAIRS); g.touch("pointerdown", 1, p.x - 60, p.y); g.touch("pointermove", 1, p.x, p.y); g.touch("pointerup", 1, p.x, p.y); g.send("click", { clientX: p.x, clientY: p.y }); };
    slide();
    if (phone) {
      const p = g.spot(STAIRS);
      g.touch("pointerdown", 1, p.x, p.y); g.touch("pointerdown", 2, p.x - 80, p.y);
      g.touch("pointerup", 2, p.x - 80, p.y); g.touch("pointerup", 1, p.x, p.y);
      g.send("click", { clientX: p.x, clientY: p.y });
    }
    assert.deepEqual([g.asked, g.closed()], [[], 0], `phone ${phone}`);
    const p = g.spot(STAIRS);
    g.press(p.x, p.y);
    assert.deepEqual(g.asked, [STAIRS]);
  }
});
