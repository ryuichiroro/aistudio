import { BOSS_CHOICES, bossInfo } from "../src/data/bosses.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { chebyshev } from "@kit/grid";
import { createGame, reduce } from "../src/core/reduce.js";
import { roomAt } from "../src/core/vision.js";
import { FLOORS } from "../src/data/rules.js";
import { fromAscii, settle } from "./helpers.js";

const ROOM = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] };

test("階段に乗ると確認が出る。とどまるとターンを使わず階も変えず、そのあと Enter（descend）で進める", () => {
  const s = fromAscii(["#########", "#@>.....#", "#.......#", "#.......#", "#########"], ROOM);
  const on = reduce(s, { type: "move", dir: "e" });
  assert.equal(on.stairsPrompt, true);
  const stayed = reduce(on, { type: "stay" });
  assert.equal(stayed.stairsPrompt, false);
  assert.equal(stayed.turn, on.turn);
  assert.equal(stayed.floor, 1);
  assert.equal(stayed.rngState, on.rngState);
  const down = reduce(stayed, { type: "descend" });
  assert.equal(down.floor, 2);
  assert.equal(down.stairsPrompt, false);
});

test("確認中にほかの行動をすると、確認を閉じてその行動をする。できない行動なら何も変えない", () => {
  const s = fromAscii(["#########", "#@>.....#", "#.......#", "#.......#", "#########"], ROOM);
  const on = reduce(s, { type: "move", dir: "e" });
  const moved = reduce(on, { type: "move", dir: "e" });
  assert.equal(moved.stairsPrompt, false);
  assert.equal(moved.player.x, 3);
  assert.equal(reduce(on, { type: "move", dir: "n" }), on, "壁");
  assert.equal(reduce(s, { type: "stay" }), s, "確認がないときの stay は無効");
});

test("攻撃・撃破・レベルアップ・回復が events に残り、次の reduce で作り直される", () => {
  const s = fromAscii(["#########", "#.......#", "#..@m...#", "#.......#", "#########"], ROOM);
  s.monsters[0].hp = 1;
  s.player.exp = 7;
  s.inventory = ["herb"];
  let after = s;
  for (let r = 1; after.kills === 0; r++) after = reduce({ ...s, rngState: r }, { type: "move", dir: "e" });
  const kinds = after.events.map((e) => e.kind);
  assert.deepEqual(kinds.slice(0, 3), ["attack", "defeat", "levelUp"]);
  const atk = after.events[0];
  assert.ok(atk.kind === "attack" && atk.attacker === "player" && atk.hit && atk.damage > 0);
  assert.deepEqual(atk.kind === "attack" && [atk.from, atk.to], [{ x: 3, y: 2 }, { x: 4, y: 2 }]);
  const calm = { ...settle(after), offer: null };
  const hurt = { ...calm, player: { ...calm.player, hp: 1 } };
  const healed = reduce(hurt, { type: "use", index: 0 });
  assert.ok(healed.events.some((e) => e.kind === "heal" && e.amount > 0));
  assert.ok(!healed.events.some((e) => e.kind === "defeat"));
  assert.deepEqual(JSON.parse(JSON.stringify(healed)), healed);
});

test("最後の階はボス部屋を持ち、初めて入ったときだけ台詞と事実が出る", () => {
  const start = createGame(7, { startFloor: FLOORS.last, nearBoss: true });
  const s = { ...start, monsters: start.monsters.filter((m) => BOSS_CHOICES.includes(m.species) || chebyshev(m, start.player) > 2) };
  assert.ok(s.bossRoom);
  const room = s.bossRoom;
  const boss = s.monsters.find((m) => BOSS_CHOICES.includes(m.species));
  assert.ok(boss && roomAt({ ...s.map, rooms: [room] }, boss));
  assert.equal(roomAt(s.map, s.player), null, "入口（部屋の外）から始まる");
  assert.ok(chebyshev(s.player, { x: Math.min(Math.max(s.player.x, room.x), room.x + room.w - 1), y: Math.min(Math.max(s.player.y, room.y), room.y + room.h - 1) }) === 1);
  const dirs = /** @type {const} */ (["n", "s", "e", "w", "ne", "nw", "se", "sw"]);
  const entered = dirs.map((dir) => reduce(s, { type: "move", dir })).find((n) => n.bossMet);
  assert.ok(entered, "隣の部屋の床へ入れる");
  assert.equal(entered.events.filter((e) => e.kind === "bossRoom").length, 1);
  const line = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo(boss.species)).line;
  assert.equal(entered.log.filter((l) => l.includes(line)).length, 1, "そのボスの台詞");
  const again = reduce(entered, { type: "wait" });
  assert.ok(!again.events.some((e) => e.kind === "bossRoom"));
});

test("ふつうの階にはボス部屋がない", () => {
  const s = createGame(7);
  assert.equal(s.bossRoom, null);
  assert.equal(s.floor, 1);
});
