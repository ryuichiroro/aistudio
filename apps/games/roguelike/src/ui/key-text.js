// キーの表示を含む文言（GD 37.1）。{…} はキーの表示を出すときだけ、{A|B} は出すとき A・隠すとき B。
// 切り替えは root の data-keys と CSS で行うので、画面を作り直さなくてよい。

/** 文言の部分と、出すとき（いつも / キーの表示を出すとき / 隠すとき） @typedef {{ text: string, when: "always" | "on" | "off" }} KeyPart */

/**
 * 印のある文言を部分に分ける。
 * @param {string} text
 * @returns {KeyPart[]}
 */
export function keyParts(text) {
  /** @type {KeyPart[]} */
  const parts = [];
  let end = 0;
  for (const m of text.matchAll(/\{([^{}|]*)(?:\|([^{}|]*))?\}/g)) {
    parts.push({ text: text.slice(end, m.index), when: "always" }, { text: m[1], when: "on" }, { text: m[2] ?? "", when: "off" });
    end = m.index + m[0].length;
  }
  parts.push({ text: text.slice(end), when: "always" });
  return parts.filter((p) => p.text !== "");
}

/**
 * 印を外した文（ツールチップなど、出すときに文字だけ渡すもの）。
 * @param {string} text
 * @param {boolean} shown キーの表示を出すか
 * @returns {string}
 */
export function plainText(text, shown) {
  return keyParts(text).filter((p) => p.when === "always" || (p.when === "on") === shown).map((p) => p.text).join("");
}

/** 要素に最後に入れた文言 @type {WeakMap<HTMLElement, string>} */
const shownText = new WeakMap();

/**
 * 要素の文字を、キーの部分だけ切り替わる形で入れる。同じ文言なら何もしない（押している途中のボタンの中身を作り直さない）。
 * @param {HTMLElement} el
 * @param {string} text
 */
export function setKeyText(el, text) {
  if (shownText.get(el) === text) return;
  shownText.set(el, text);
  el.replaceChildren(...keyParts(text).map((p) => {
    if (p.when === "always") return document.createTextNode(p.text);
    const span = document.createElement("span");
    span.className = p.when === "on" ? "key-on" : "key-off";
    span.textContent = p.text;
    return span;
  }));
}

/**
 * 切り替えの CSS を作り、出すかどうかを root に付ける関数を返す。
 * @param {HTMLElement} root
 * @returns {(shown: boolean) => void}
 */
export function initKeyText(root) {
  const style = document.createElement("style");
  style.textContent = '[data-keys="off"] .key-on, [data-keys="on"] .key-off { display: none; }';
  document.head.append(style);
  root.dataset.keys = "off";
  return (shown) => { root.dataset.keys = shown ? "on" : "off"; };
}

/**
 * 要素のある画面で、今キーの表示を出しているか。
 * @param {HTMLElement} el
 * @returns {boolean}
 */
export function keysShown(el) {
  return /** @type {HTMLElement | null} */ (el.closest("[data-keys]"))?.dataset.keys === "on";
}
