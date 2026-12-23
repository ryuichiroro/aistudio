// 装備欄の「外す」（GD 228 章）
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { createGearList } from "../src/ui/gear-list.js";
import { El, installDom, removeDom } from "./fake-dom.js";

beforeEach(installDom);
afterEach(removeDom);
const el = (/** @type {unknown} */ e) => /** @type {El} */ (e);

for (const across of [false, true]) test(`装備欄の行を押しても外れず「外す」が目立ち、「外す」で外れる（${across ? "横" : "縦"}に並べる）`, () => {
  const calls = /** @type {string[]} */ ([]);
  const root = new El();
  root.append(...[createGearList({ weapon: "greatsword", armor: null, accessory: "nushicore" }, (slot) => calls.push(slot), across)].flat().map(el));
  const [weapon, accessory] = root.querySelectorAll();
  assert.match(weapon.style.minHeight, /^calc\(44 \* var\(--px/, "画面を縮めても 44px を保つ");
  /** @type {El} */ (accessory.parent).children[0].click();
  /** @type {El} */ (weapon.parent).children[0].click();
  assert.deepEqual([calls, weapon.dataset.emphasis, accessory.dataset.emphasis], [[], "true", "false"]);
  weapon.click();
  assert.deepEqual(calls, ["weapon"]);
});
