// ダメージの数字の色（GD 87 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { COLOR } from "@kit/styles";
import { damageColor } from "../src/ui/fx.js";

test("ダメージの数字は、30 を超えたら黄色、50 を超えたら赤", () => {
  assert.deepEqual([1, 30, 31, 50, 51, 200].map(damageColor), [COLOR.text, COLOR.text, COLOR.accent, COLOR.accent, COLOR.danger, COLOR.danger]);
});
