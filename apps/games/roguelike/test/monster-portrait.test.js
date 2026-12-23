import { test } from "node:test";
import assert from "node:assert/strict";
import { allyFromOffer } from "../src/core/allies.js";
import { createMonsterCard } from "../src/ui/monster-card.js";
import { allyPortrait } from "../src/ui/monster-portrait.js";

class TestElement {
  style = /** @type {Record<string, string>} */ ({});
  dataset = /** @type {Record<string, string>} */ ({});
  children = /** @type {TestElement[]} */ ([]);
  textContent = "";
  width = 0;
  height = 0;
  get childElementCount() { return this.children.length; }
  /** @param {...TestElement} elements */
  append(...elements) { this.children.push(...elements); }
  setAttribute() {}
  getContext() { return { fillRect() {}, drawImage() {} }; }
}

/** @param {TestElement} el @returns {TestElement | undefined} */
function portraitRow(el) {
  if (el.children.some(child => Object.hasOwn(child.dataset, "monsterPortrait"))) return el;
  for (const child of el.children) {
    const found = portraitRow(child);
    if (found) return found;
  }
}

test("SS・色違い・ぬし・普通のどれでも、絵の入れ物の大きさと名前の位置が同じ", (t) => {
  const env = /** @type {any} */ (globalThis);
  const { document, matchMedia } = env;
  env.document = { createElement: () => new TestElement() };
  env.matchMedia = () => ({ matches: true });
  t.after(() => { env.document = document; env.matchMedia = matchMedia; });

  const ivs = (/** @type {number} */ n) => ({ hp: n, atk: n, def: n, spd: n, luk: n });
  const offer = { species: "nehori", name: "相棒", x: 0, y: 0, level: 1, skills: [], shiny: false, ivs: ivs(1) };
  const kinds = { 普通: {}, SS: { ivs: ivs(15) }, 色違い: { shiny: true }, ぬし: { nushi: true }, 大物のSS: { species: "algadon", ivs: ivs(15) }, 全部: { shiny: true, nushi: true, ivs: ivs(15) } };

  /** @param {HTMLElement} portrait */
  const size = (portrait) => {
    const { style, children: [layer] } = /** @type {TestElement} */ (/** @type {unknown} */ (portrait));
    assert.equal(style.flex, "none");
    assert.equal(layer.style.position, "absolute"); // 光と絵の層は並びに影響しない
    return [style.width, style.height];
  };
  /** @param {object} kind */
  function layout(kind) {
    const ally = allyFromOffer({ nextId: 1 }, { ...offer, ...kind });
    const head = portraitRow(/** @type {TestElement} */ (/** @type {unknown} */ (createMonsterCard(ally, /** @type {any} */ ({ attach() {} })))));
    assert.ok(head);
    const [portrait, titles] = head.children;
    assert.equal(titles.children[0].children[0].textContent, "相棒");
    return { list: size(allyPortrait(ally, 2)), card: size(/** @type {any} */ (portrait)), gap: head.style.gap, name: titles.style };
  }
  const plain = layout(kinds.普通);
  assert.deepEqual(plain.list, ["40px", "40px"]);
  for (const [label, kind] of Object.entries(kinds)) assert.deepEqual(layout(kind), plain, label);
});
