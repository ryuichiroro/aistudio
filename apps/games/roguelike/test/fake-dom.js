// テスト用: 画面のない所で部品を動かすための、最小の要素。実際の大きさはブラウザで確かめる。

/** 見える文字だけにする（折り返しの印を外し、折り返さない空白をふつうの空白に。ui/phrase.js） @param {string | null | undefined} text */
export const seen = (text) => (text ?? "").replace(/[\u200b\u2060]/g, "").replaceAll("\u00a0", " ");

/** 押したことが親へ伝わる、最小の要素 */
export class El {
  constructor() {
    this.style = /** @type {Record<string, any>} */ ({ setProperty() {}, removeProperty() {} });
    this.dataset = /** @type {Record<string, string>} */ ({});
    this.attributes = /** @type {Record<string, string>} */ ({});
    this.children = /** @type {El[]} */ ([]);
    this.parent = /** @type {El | null} */ (null);
    this.handlers = /** @type {Record<string, ((e: any) => void)[]>} */ ({});
    this.own = "";
  }
  get textContent() { return this.own + this.children.map((c) => c.textContent).join(""); }
  set textContent(text) { this.own = text; this.children = []; }
  /** @param {(El | string)[]} items */
  append(...items) { for (const item of items) { const el = typeof item === "string" ? Object.assign(new El(), { own: item }) : item; el.parent = this; this.children.push(el); } }
  /** @param {(El | string)[]} items */
  replaceChildren(...items) { this.children = []; this.own = ""; this.append(...items); }
  /** @param {(El | string)[]} items */
  prepend(...items) { const rest = this.children; this.children = []; this.append(...items, ...rest); }
  /** @param {string} name @param {string} value */
  setAttribute(name, value) { this.attributes[name] = value; }
  /** @param {string} name */
  getAttribute(name) { return this.attributes[name] ?? null; }
  /** @param {string} type @param {(e: any) => void} handler */
  addEventListener(type, handler) { (this.handlers[type] ??= []).push(handler); }
  /** @returns {El[]} */
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  /** 使うのは "button" と、順番のボタン・並べる間のカードだけ @param {string} [selector] */
  querySelectorAll(selector = "button") { const card = selector.match(/^\[data-order-card(?:="(.+)")?\]$/); if (card) return this.all().filter((el) => el.dataset.orderCard !== undefined && (!card[1] || el.dataset.orderCard === card[1])); return this.all().filter((el) => el instanceof ButtonEl && (!selector.includes("data-ally-order") || el.dataset.allyOrder !== undefined)); }
  /** @param {string} [selector] */
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  /** @param {El | null} el @returns {boolean} */
  contains(el) { return el === this || this.children.some((c) => c.contains(el)); }
  focus() { g.document.activeElement = this; }
  closest() { return null; }
  getBoundingClientRect() { return { top: 0, bottom: 0 }; }
  /** 何を描いても受け流す */
  getContext() { return new Proxy(/** @type {Record<string, any>} */ ({}), { get: (own, name) => own[/** @type {string} */ (name)] ?? (() => ({ data: [] })), set: (own, name, value) => { own[/** @type {string} */ (name)] = value; return true; } }); }
  click() {
    let stopped = false;
    const event = { stopPropagation: () => { stopped = true; } };
    for (let el = /** @type {El | null} */ (this); el && !stopped; el = el.parent) for (const handler of el.handlers.click ?? []) handler(event);
  }
}
export class ButtonEl extends El {}

const g = /** @type {any} */ (globalThis);
const saved = { document: g.document, matchMedia: g.matchMedia, HTMLButtonElement: g.HTMLButtonElement, HTMLElement: g.HTMLElement };
/** 画面の代わりを置く */
export function installDom() {
  g.document = { createElement: (/** @type {string} */ tag) => (tag === "button" ? new ButtonEl() : new El()), createTextNode: (/** @type {string} */ text) => text, documentElement: Object.assign(new El(), { clientWidth: 1280, clientHeight: 720 }), activeElement: null };
  g.matchMedia = () => ({ matches: true });
  g.HTMLButtonElement = ButtonEl;
  g.HTMLElement = El;
}
/** 元に戻す */
export function removeDom() { Object.assign(g, saved); }
