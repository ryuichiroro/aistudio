import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/core/reduce.js";
import { createGameSound } from "../src/ui/sound.js";

/** 何を呼んでも何もしない、音の部品と DOM の部品の代わり @returns {any} */
const blank = () => new Proxy(/** @type {any} */ (function () {}), {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? undefined : blank()), set: () => true, apply: () => blank(),
});

test("別タブから戻って正常に鳴っているとき、何度クリックしても、作り直さず曲も流し直さない（SOUND2）", (t) => {
  let now = 0;
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  t.mock.method(performance, "now", () => now);
  /** @type {any[]} */
  const made = [];
  class FakeAudio {
    state = "running"; currentTime = 0; sampleRate = 8; destination = {}; calls = /** @type {string[]} */ ([]);
    constructor() {
      made.push(this);
      return new Proxy(this, { get: (o, key) => (key in o ? /** @type {any} */ (o)[key] : blank()), set: (o, key, v) => Reflect.set(o, key, v) });
    }
    createBuffer() { return { getChannelData: () => new Float32Array(8) }; }
    resume() { this.calls.push("resume"); this.state = "running"; return Promise.resolve(); }
    suspend() { this.calls.push("suspend"); this.state = "suspended"; return Promise.resolve(); }
    close() { this.calls.push("close"); this.state = "closed"; return Promise.resolve(); }
  }
  /** @type {Record<string, ((e: object) => void)[]>} */
  const listeners = {};
  const listen = (/** @type {string} */ type, /** @type {any} */ f) => { (listeners[type] ??= []).push(f); };
  const fire = (/** @type {string} */ type) => { for (const f of listeners[type] ?? []) f({ type, isTrusted: true }); };
  const element = () => ({ style: { setProperty() {}, removeProperty() {} }, dataset: {}, append() {}, replaceChildren() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {} });
  const doc = { visibilityState: "visible", hasFocus: () => doc.visibilityState === "visible", addEventListener: listen, createElement: element, createTextNode: () => ({}) };
  const globals = { document: doc, window: { addEventListener: listen }, location: { search: "" }, AudioContext: FakeAudio };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }
  const pass = (/** @type {number} */ ms) => {
    for (let i = 0; i < ms; i += 50) { now += 50; for (const c of made) if (c.state === "running") c.currentTime += 0.05; t.mock.timers.tick(50); }
  };
  const click = () => { for (const type of ["pointerdown", "pointerup", "touchend", "click"]) fire(type); };

  const root = /** @type {any} */ ({ ...element(), ownerDocument: { addEventListener() {} } });
  const sound = createGameSound(root, { onClose() {} });
  sound.update(createGame(5), true, false);
  click();
  assert.equal(made.length, 1);
  for (const away of [200, 60000]) {
    pass(2000);
    doc.visibilityState = "hidden"; fire("visibilitychange"); fire("blur");
    assert.equal(made[0].state, "suspended", "裏では止まる");
    pass(away);
    doc.visibilityState = "visible"; fire("visibilitychange"); fire("focus");
    assert.equal(made[0].state, "running", "戻ると続きから鳴る");
    const calls = made[0].calls.length;
    for (let i = 0; i < 10; i++) { click(); pass(150); }
    assert.equal(made.length, 1, "作り直さない");
    assert.equal(made[0].calls.length, calls, "再開も停止もしない");
  }
});
