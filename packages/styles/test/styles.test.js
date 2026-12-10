import { test } from "node:test";
import assert from "node:assert/strict";
import { COLOR, FONT, RADIUS } from "@kit/styles";

test("色は #rrggbb か rgba(...) の文字列", () => {
  for (const [name, value] of Object.entries(COLOR)) {
    assert.match(value, /^(#[0-9a-f]{6}|rgba\(\d+, \d+, \d+, [\d.]+\))$/, name);
  }
});

test("トークンは書き換えられない", () => {
  assert.ok(Object.isFrozen(COLOR) && Object.isFrozen(FONT) && Object.isFrozen(RADIUS));
});

test("角丸は 0 以上の整数", () => {
  for (const v of Object.values(RADIUS)) assert.ok(Number.isInteger(v) && v >= 0);
});
