// 案内文（ゲーム内の「遊び方」と docs/DUNGEON-PARADE-BASICS.md）の件数が、実際のデータと同じかの検査。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { BOSS_CHOICES } from "../src/data/bosses.js";
import { GUIDE_PAGES, guideText } from "../src/data/guide.js";
import { SPECIES } from "../src/data/monsters.js";
import { NUSHI_GEAR } from "../src/data/nushi-gear.js";

const basics = readFileSync(new URL("../../../../docs/DUNGEON-PARADE-BASICS.md", import.meta.url), "utf8");
const guide = new Map(GUIDE_PAGES.flatMap((p) => p.items.map((i) => [i.title, guideText(i)])));

test("遊び方: ぬしの装備の種類の数がデータと同じで、倒れたときの説明が道しるべに触れている", () => {
  assert.match(guide.get("ぬし") ?? "", new RegExp(`、${Object.keys(NUSHI_GEAR).length} 種類ある`));
  assert.match(guide.get("めざすもの") ?? "", /道しるべに触れていれば 1 回だけ/);
  assert.doesNotMatch(guide.get("めざすもの") ?? "", /最初からやり直し/);
});

test("BASICS: 実績の件数と一覧がデータと同じ", () => {
  assert.equal(Number(/実績は全 (\d+) 件/.exec(guide.get("実績") ?? "")?.[1]), ACHIEVEMENTS.length);
  assert.equal(Number(/実績は全(\d+)件/.exec(basics)?.[1]), ACHIEVEMENTS.length);
  const table = basics.slice(basics.indexOf("| 実績 | 達成条件"));
  const names = table.slice(0, table.indexOf("\n\n")).split("\n").slice(2).map((row) => row.split("|")[1].trim());
  assert.deepEqual(names, ACHIEVEMENTS.map((a) => a.name));
});

test("BASICS: 大ボスの種類、弾の数、1 弾の体数がデータと同じ", () => {
  const found = /大ボスは(\d+)種類いる。.*第1〜(\d+)弾の新しいモンスターが(\d+)体ずつ/.exec(basics);
  assert.ok(found);
  const [, bosses, waves, each] = found.map(Number);
  assert.equal(bosses, BOSS_CHOICES.length);
  assert.equal(waves, Math.max(...SPECIES.map((s) => s.bossUnlock ?? 0)));
  for (let wave = 1; wave <= waves; wave++) assert.equal(SPECIES.filter((s) => s.bossUnlock === wave).length, each, `第${wave}弾`);
  assert.equal([...basics.matchAll(/第(\d+)弾「[^」]+」の(\d+)体が出現/g)].filter(([, w, n]) => Number(w) <= waves && Number(n) === each).length, waves);
});
