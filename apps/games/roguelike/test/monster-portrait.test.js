import { test } from "node:test";
import assert from "node:assert/strict";
import { allyFromOffer } from "../src/core/allies.js";
import { createMonsterCard } from "../src/ui/monster-card.js";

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

test("オーラが付いてもモンスターカードの名前の位置が変わらない", (t) => {
  const env = /** @type {any} */ (globalThis);
  const { document, matchMedia } = env;
  env.document = { createElement: () => new TestElement() };
  env.matchMedia = () => ({ matches: true });
  t.after(() => { env.document = document; env.matchMedia = matchMedia; });

  const offer = { species: "nehori", name: "相棒", x: 0, y: 0, level: 1, skills: [], shiny: false,
    ivs: { hp: 1, atk: 1, def: 1, spd: 1, luk: 1 } };
  const plain = allyFromOffer({ nextId: 1 }, offer);
  const ss = allyFromOffer({ nextId: 2 }, { ...offer, shiny: true, nushi: true, ivs: { hp: 15, atk: 15, def: 15, spd: 15, luk: 15 } });
  const tooltip = /** @type {any} */ ({ attach() {} });

  /** @param {typeof plain} ally */
  function nameLayout(ally) {
    const card = /** @type {TestElement} */ (/** @type {unknown} */ (createMonsterCard(ally, tooltip)));
    const head = portraitRow(card);
    assert.ok(head);
    const [portrait, titles] = head.children;
    assert.equal(titles.children[0].children[0].textContent, "相棒");
    assert.match(portrait.style.width, /^\d+px$/);
    assert.equal(portrait.style.flex, "none");
    assert.equal(portrait.style.overflow, "hidden");
    assert.equal(portrait.children[0].style.position, "absolute");
    const [rowGap, columnGap] = head.style.gap.split(" ").map(px => Number.parseInt(px, 10));
    return { nameColumn: Number.parseInt(portrait.style.width, 10) + columnGap, portraitRow: Number.parseInt(portrait.style.height, 10) + rowGap };
  }

  assert.deepEqual(nameLayout(ss), nameLayout(plain));
});
