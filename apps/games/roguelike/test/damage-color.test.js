// ダメージの数字の色（GD 87 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { COLOR } from "@kit/styles";
import { damageColor } from "../src/ui/combat-fx.js";

test("通常は白、主人公被弾は赤、会心は金", () => {
  assert.equal(damageColor(1, false), COLOR.text);
  assert.equal(damageColor("player", false), COLOR.danger);
  assert.equal(damageColor(1, true), COLOR.accent);
  assert.equal(damageColor("player", true), COLOR.accent);
});
