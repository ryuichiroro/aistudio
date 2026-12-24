import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSprite, spriteSize } from "@kit/pixel";
import { HERO_CHOICES } from "../src/data/hero-preview.js";

test("主人公の試作は異なる2つの32×32の絵で、全ドットの色が定義済み", () => {
  assert.deepEqual(HERO_CHOICES.map(c => c.id), ["A", "B", "C"]);
  assert.notDeepEqual(HERO_CHOICES[0].sprite.rows, HERO_CHOICES[1].sprite.rows);
  for (const { sprite } of HERO_CHOICES) {
    assert.deepEqual(checkSprite(sprite.rows, sprite.palette), []);
    assert.deepEqual(spriteSize(sprite.rows), { width: 32, height: 32 });
  }
});
