// 能力の変化の表（GD 35.1）: 1 つの能力は 1 行で、列がそろい、折り返さない
import assert from "node:assert/strict";
import { test } from "node:test";
import { STAT_COLUMNS, createStatChanges, statCells } from "../src/ui/stat-changes.js";
import { THEME } from "../src/data/view.js";

test("1 つの能力は、3 桁でも列の数ちょうどのマスになり、どのマスも折り返さない", (t) => {
  const g = /** @type {any} */ (globalThis);
  const before = g.document;
  g.document = { createElement: () => ({ style: {}, dataset: {}, textContent: "", children: /** @type {any[]} */ ([]), append(/** @type {any[]} */ ...c) { this.children.push(...c); } }) };
  t.after(() => { g.document = before; });
  const el = /** @type {any} */ (createStatChanges([{ label: "最大 HP", before: 998, after: 1105 }, { label: "運", before: 3, after: 6 }, { label: "攻撃", before: 144, after: 126 }]));
  assert.equal(el.style.gridTemplateColumns, `repeat(${STAT_COLUMNS}, max-content)`);
  assert.equal(el.children.length, STAT_COLUMNS * 3);
  assert.ok(el.children.every((/** @type {any} */ c) => c.style.whiteSpace === "nowrap"));
  assert.deepEqual(el.children.map((/** @type {any} */ c) => c.textContent), ["最大 HP", "998", "→", "1105", "+107", "運", "3", "→", "6", "+3", "攻撃", "144", "→", "126", "−18"]);
  assert.deepEqual([4, 14].map((i) => el.children[i].style.color), [THEME.success, THEME.danger]);
});

test("変わらない能力は、今の値だけを出す", () => {
  assert.deepEqual(statCells({ label: "防御", before: 135, after: 135 }), ["防御", "", "", "135", ""]);
});
