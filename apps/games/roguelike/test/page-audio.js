// 音のテスト用の偽物のページ: 手で進める時計、AudioContext、見え方の切り替えだけを再現して createGameSound を動かす。
import { createGameSound } from "../src/ui/sound.js";

/** 何を呼んでも何もしない、音の部品と DOM の部品の代わり @returns {any} */
const blank = () => new Proxy(/** @type {any} */ (function () {}), {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? undefined : blank()), set: () => true, apply: () => blank(),
});

/** @param {import("node:test").TestContext} t @param {{ onSong?: (id: string) => void }} [handlers] */
export function pageSound(t, handlers = {}) {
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
  /** @type {any[]} */
  const elements = [];
  const element = () => { const e = { style: { setProperty() {}, removeProperty() {} }, dataset: {}, append() {}, replaceChildren() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {} }; elements.push(e); return e; };
  const doc = { visibilityState: "visible", hasFocus: () => doc.visibilityState === "visible", addEventListener: listen, createElement: element, createTextNode: () => ({}) };
  const globals = { document: doc, window: { addEventListener: listen }, location: { search: "?audiodebug" }, AudioContext: FakeAudio };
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
  const sound = createGameSound(root, { onClose() {}, ...handlers });
  return {
    sound, made, pass, click,
    /** ほかのタブへ移る */
    hide() { doc.visibilityState = "hidden"; fire("visibilitychange"); fire("blur"); },
    /** 戻ってくる */
    show() { doc.visibilityState = "visible"; fire("visibilitychange"); fire("focus"); },
    /** 流れている曲の名前（確認用の表示 ?audiodebug から読む） @returns {string} */
    song() {
      t.mock.timers.tick(0);
      const text = elements.find((e) => "audioDebug" in e.dataset).textContent;
      return /曲 (.*)/.exec(text)?.[1] ?? "";
    },
  };
}
