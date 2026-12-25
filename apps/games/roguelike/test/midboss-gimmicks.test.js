import { test } from "node:test";
import assert from "node:assert/strict";
import { distance, sizeOf } from "../src/core/body.js";
import { isWalkable } from "../src/core/map.js";
import { burrowTurn, riseCells } from "../src/core/midboss-burrow.js";
import { chebyshev } from "@kit/grid";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { createMidBoss, monsterStats } from "../src/core/monster.js";
import { setupMidBoss } from "../src/core/midboss-guard.js";
import { stairsSealed } from "../src/core/units.js";
import { UNIQUE_MIDBOSSES, uniqueMidBoss } from "../src/data/midbosses.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/monster.js").Monster} Monster */

const ROOM = ["############", "#@.........#", "#..........#", "#..........#", "#..........#", "############"];
const ROOM_ALLY = ["############", "#@M........#", "#..........#", "#..........#", "#..........#", "############"];

/**
 * 部屋に中ボスを置いた state（主人公は左上、HP は多め。スキルは使わせない）。setup で置いたときの支度（化ける・影）もする。
 * @param {string} species
 * @param {{ x: number, y: number }} at
 * @param {{ rows?: string[], alert?: boolean }} [options]
 * @returns {GameState}
 */
function withBoss(species, at, { rows = ROOM, alert = true } = {}) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  const m = createMidBoss(createRng(3), { id: 50, species, floor: 3, x: at.x, y: at.y });
  m.skills = [];
  if (alert) m.alert = 0;
  s.monsters = [m];
  s.nextId = 60;
  Object.assign(s.player, { level: 6, hp: 999 }); // 3F に着くころの Lv（Lv 1 だと中ボスが 2 回動く）
  setupMidBoss(s, m);
  return s;
}
const heal = (/** @type {GameState} */ s) => ({ ...s, player: { ...s.player, hp: 999 }, allies: s.allies.map((a) => ({ ...a, hp: 999 })) });
const boss = (/** @type {GameState} */ s) => /** @type {Monster} */ (s.monsters.find((m) => m.home));
const style = (/** @type {string} */ id) => /** @type {NonNullable<ReturnType<typeof uniqueMidBoss>>} */ (uniqueMidBoss(id));
const log = (/** @type {GameState} */ s) => s.log.join("\n");

test("糸: interval ターンごとに相手の近くへ張る。乗ると糸は切れ、次のターンは動けない", () => {
  const u = style("itomakigumo");
  let s = withBoss("itomakigumo", { x: 9, y: 3 });
  for (let i = 0; i < u.interval - 1; i++) s = heal(reduce(s, { type: "wait" }));
  assert.ok(!s.marks?.length, "まだ張らない");
  s = heal(reduce(s, { type: "wait" }));
  assert.equal(s.marks?.filter((k) => k.kind === "web").length, u.count);
  assert.ok(s.marks?.every((k) => chebyshev(k, { x: 9, y: 3 }) <= 2 + (u.radius ?? 0)), "持ち場の近く");
  s.marks = [{ kind: "web", x: 2, y: 1, t: 0 }];
  s.monsters[0].sleep = 99;
  s = reduce(s, { type: "move", dir: "e" });
  assert.equal(s.player.x, 2);
  assert.equal(s.marks?.length, 0, "糸は切れる");
  assert.match(log(s), /糸に絡まった/);
  const stuck = reduce(s, { type: "move", dir: "e" });
  assert.equal(stuck.player.x, 2, "次のターンは動けない");
  assert.equal(reduce(stuck, { type: "move", dir: "e" }).player.x, 3, "その次は動ける");
});

test("化ける: 置いたときはアイテムに化け、離れていれば動かず気づかない。隣に来るか攻撃すると正体を現す", () => {
  let s = withBoss("tsuzurabake", { x: 5, y: 1 }, { alert: false });
  assert.equal(boss(s).disguised, true);
  for (let i = 0; i < 3; i++) s = reduce(s, { type: "wait" });
  assert.equal(boss(s).disguised, true);
  assert.equal(boss(s).alert, undefined, "化けている間は気づかない");
  assert.deepEqual([boss(s).x, boss(s).y], [5, 1], "動かない");
  s.player = { ...s.player, x: 4, y: 1 };
  s = reduce(s, { type: "wait" });
  assert.ok(!boss(s).disguised);
  assert.match(log(s), /アイテムだと思ったら/);
  const hit = withBoss("tsuzurabake", { x: 2, y: 1 }, { alert: false });
  hit.player.level = 30;
  hit.monsters[0].hp = 9999;
  assert.ok(!boss(reduce(hit, { type: "move", dir: "e" })).disguised, "攻撃しても正体を現す");
});

test("鏡: 正面からの攻撃ははね返り、横や後ろからなら当たる。向きは interval ターンごとに相手へ向け直す", () => {
  let s = withBoss("utsushimi", { x: 2, y: 1 });
  s.player.level = 30;
  s.monsters[0].sleep = 1; // 1 ターン目は動かない（向きは西のまま）
  s.monsters[0].facing = "w";
  const front = reduce(s, { type: "move", dir: "e" });
  assert.equal(front.monsters[0].hp, s.monsters[0].hp, "正面からは効かない");
  assert.ok(front.player.hp < 999, "はね返る");
  assert.match(log(front), /はね返した/);
  s.monsters[0].facing = "e";
  s.monsters[0].hp = 9999;
  let back = s;
  for (let i = 0; i < 20 && back.monsters[0].hp === s.monsters[0].hp; i++) back = heal(reduce({ ...back, monsters: back.monsters.map((m) => ({ ...m, facing: "e", sleep: 1 })) }, { type: "move", dir: "e" }));
  assert.ok(back.monsters[0].hp < 9999, "後ろからは当たる");
  let turn = withBoss("utsushimi", { x: 8, y: 3 });
  turn = reduce(turn, { type: "wait" });
  assert.equal(turn.monsters[0].facing, "nw", "気づいたら相手へ向く");
});

test("食べる: 隣のアイテムを食べて回復し強くなる。隣の仲間を飲み込み、turns ターンで吐き出す。倒せばすぐ戻る", () => {
  const u = style("marunomigame");
  let s = withBoss("marunomigame", { x: 8, y: 3 });
  const m = s.monsters[0];
  m.hp = 5;
  s.items = [{ kind: "fruit", x: 9, y: 3 }];
  const scale = m.scale;
  s = reduce(s, { type: "wait" });
  assert.equal(s.items.length, 0, "食べた");
  assert.ok(s.monsters[0].scale > scale && s.monsters[0].hp > 5);
  let a = withBoss("marunomigame", { x: 3, y: 1 }, { rows: ROOM_ALLY });
  a.allies[0].tactic = "follow";
  a = reduce(a, { type: "wait" });
  assert.equal(a.allies.length, 0, "飲み込まれた");
  assert.match(log(a), /飲み込んだ/);
  const freed = structuredClone(a);
  for (let i = 0; i < u.turns + 1 && freed.allies.length === 0; i++) Object.assign(freed, heal(reduce(freed, { type: "wait" })));
  assert.equal(freed.allies.length, 1, "吐き出す");
  const kill = structuredClone(a);
  kill.player.level = 30;
  kill.monsters[0] = { ...kill.monsters[0], x: 2, y: 1, hp: 1 };
  let k = kill;
  for (let i = 0; i < 20 && k.monsters.length > 0; i++) k = heal(reduce({ ...k, monsters: k.monsters.map((x) => ({ ...x, hp: 1, x: 2, y: 1 })) }, { type: "move", dir: "e" }));
  assert.equal(k.allies.length, 1, "倒すと戻る");
});

test("花の芽: 気づくと周りに count 個。毎ターン育ち、咲くと回復する。踏むと摘める", () => {
  const u = style("hanamori");
  let s = withBoss("hanamori", { x: 7, y: 3 });
  s = reduce(s, { type: "wait" });
  const buds = s.marks?.filter((k) => k.kind === "bud") ?? [];
  assert.equal(buds.length, u.count);
  assert.ok(buds.every((b) => chebyshev(b, s.monsters[0]) <= 2));
  s.monsters[0].hp = 3;
  for (let i = 0; i < u.turns; i++) s = heal(reduce({ ...s, monsters: s.monsters.map((m) => ({ ...m, x: 7, y: 3 })) }, { type: "wait" }));
  assert.ok(s.monsters[0].hp > 3, "咲くと回復");
  assert.match(log(s), /花が咲き/);
  const b = /** @type {NonNullable<GameState["marks"]>} */ (s.marks)[0];
  s.player = { ...s.player, x: b.x - 1, y: b.y };
  s.monsters[0].sleep = 99;
  s = reduce(s, { type: "move", dir: "e" });
  assert.equal(s.marks?.length, (u.count ?? 0) - 1, "摘んだ");
});

test("潜る: up ターンで潜り、その間は攻撃が届かない。浮かぶ前のターンにマスを予告し、次のターンにそこへ出る", () => {
  const u = style("ashimoguri");
  let s = withBoss("ashimoguri", { x: 6, y: 3 });
  s.player = { ...s.player, x: 3, y: 3 };
  for (let i = 0; i < 10 && !s.monsters[0].under; i++) s = heal(reduce({ ...s, player: { ...s.player, x: 3, y: 3 } }, { type: "wait" }));
  assert.ok(s.monsters[0].under, "潜った");
  const under = { ...s, player: { ...s.player, x: s.monsters[0].x - 1, y: s.monsters[0].y, level: 30 } };
  const tried = reduce(under, { type: "move", dir: "e" });
  assert.match(log(tried), /攻撃が届かない/);
  const omens = [];
  let t = heal(s);
  for (let i = 0; i < u.down + 1 && t.monsters[0].under; i++) {
    t = heal(reduce(t, { type: "wait" }));
    if (t.events.some((e) => e.kind === "omen")) omens.push(i);
  }
  assert.equal(omens.length, 1, "1 回予告する");
  assert.ok(!t.monsters[0].under, "浮かび上がった");
  assert.equal(chebyshev(t.monsters[0], t.player), 1, "相手の隣に出る");
  assert.match(log(t), /足もとから飛び出した/);
});

test("飛び出しの一撃は、予告で赤くしたマスにいる相手だけに当たる。浮かぶマスをふさいでも同じ。予告がなければ打たない（GD 127 章）", () => {
  const u = /** @type {import("../src/data/midbosses.js").UniqueMidBoss} */ (uniqueMidBoss("ashimoguri"));
  const base = withBoss("ashimoguri", { x: 6, y: 3 });
  base.allies = [];
  Object.assign(base.monsters[0], { under: 1, rise: { x: 5, y: 3 }, alert: 0 });
  const red = riseCells(base, base.monsters[0]);
  const size = sizeOf(base.monsters[0]);
  assert.ok(red.length > size * size, "まわりも赤い");
  const struck = (/** @type {boolean} */ omen, /** @type {{ x: number, y: number }} */ at) => {
    for (let seed = 1; seed <= 20; seed++) { // 外れることもある
      const d = structuredClone(base);
      Object.assign(d.player, at);
      if (!omen) delete d.monsters[0].rise;
      burrowTurn(d, createRng(seed), d.monsters[0], u, [d.player]);
      assert.ok(!d.monsters[0].under && !d.monsters[0].rise);
      if (d.events.some((e) => e.kind === "attack")) return true;
    }
    return false;
  };
  for (let y = 0; y < base.map.height; y++) for (let x = 0; x < base.map.width; x++) {
    if (!isWalkable(base.map, { x, y })) continue;
    assert.equal(struck(true, { x, y }), red.some((c) => c.x === x && c.y === y), `${x},${y}`);
  }
  assert.equal(struck(false, { x: 5, y: 3 }), false);
});

test("影: 本体と影の 2 体で出る。影は持ち場を持たず倒せず、攻撃すると散って interval ターンで本体の隣に戻る。仲間は影を狙わない", () => {
  const u = style("futatsukage");
  let s = withBoss("futatsukage", { x: 6, y: 3 });
  const shade = /** @type {Monster} */ (s.monsters.find((m) => m.shade));
  assert.ok(shade && shade.home === null && shade.by === 50);
  assert.equal(s.monsters.length, 2);
  s.player.level = 30;
  let h = reduce({ ...s, monsters: s.monsters.map((m) => (m.shade ? { ...m, x: 2, y: 1, sleep: 1 } : { ...m, x: 9, y: 4, sleep: 99 })) }, { type: "move", dir: "e" });
  for (let i = 0; i < 20 && h.monsters.some((m) => m.shade); i++) h = heal(reduce({ ...h, monsters: h.monsters.map((m) => (m.shade ? { ...m, x: 2, y: 1, sleep: 1 } : m)) }, { type: "move", dir: "e" }));
  assert.ok(!h.monsters.some((m) => m.shade), "攻撃すると散る");
  assert.equal(boss(h).hp, boss(s).hp, "本体は無傷");
  assert.match(log(h), /影だった/);
  assert.ok(stairsSealed(h));
  h.monsters = h.monsters.map((m) => ({ ...m, sleep: 0 }));
  for (let i = 0; i < u.interval && !h.monsters.some((m) => m.shade); i++) h = heal(reduce(h, { type: "wait" }));
  const back = h.monsters.find((m) => m.shade);
  assert.ok(back && chebyshev(back, boss(h)) === 1, "本体の隣に戻る");
  const ally = withBoss("futatsukage", { x: 8, y: 3 }, { rows: ROOM_ALLY });
  ally.allies[0].tactic = "together";
  ally.monsters = ally.monsters.map((m) => (m.shade ? { ...m, x: 3, y: 1, sleep: 99 } : { ...m, sleep: 99 }));
  const after = reduce(ally, { type: "wait" });
  assert.ok(!after.events.some((e) => e.kind === "attack" && e.attacker === ally.allies[0].id), "仲間は隣の影を攻撃しない");
});

test("力をためる: 近くに来るとため始め、turns ターンでためきって周り全員を打つ。ためている間に breakAt のダメージでひるむ", () => {
  const u = style("tamezuchi");
  let s = withBoss("tamezuchi", { x: 3, y: 2 }, { rows: ROOM_ALLY });
  s.allies[0].tactic = "follow";
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].charge, 1);
  assert.match(log(s), /力をため始めた/);
  let t = s;
  for (let i = 0; i < 10 && !t.events.some((e) => e.kind === "blast"); i++) t = heal(reduce({ ...t, player: { ...t.player, x: 1, y: 1 } }, { type: "wait" }));
  assert.match(log(t), /鎚を振り下ろした/);
  assert.ok(t.events.some((e) => e.kind === "attack" && e.target === "player"), "主人公も打たれる");
  const f = structuredClone(s);
  f.player = { ...f.player, x: 2, y: 2, level: 40 };
  f.monsters[0].taken = Math.ceil(monsterStats(f.monsters[0]).hp * (u.breakAt ?? 0));
  let g = f;
  for (let i = 0; i < 20 && g.monsters[0].charge !== 0; i++) g = heal(reduce({ ...g, monsters: g.monsters.map((m) => ({ ...m, hp: 9999 })) }, { type: "move", dir: "e" }));
  assert.match(log(g), /ひるんだ/);
  assert.ok(g.monsters[0].sleep > 0 || g.monsters[0].charge === 0, "ためた力が抜ける");
});

test("操る: range 以内の仲間に糸をかけ、主人公を襲わせる。本体を攻撃すると糸が切れる", () => {
  const u = style("ayatsuriko");
  let s = withBoss("ayatsuriko", { x: 5, y: 2 }, { rows: ROOM_ALLY });
  s.allies[0].tactic = "follow";
  for (let i = 0; i < u.interval && !s.allies[0]?.puppet; i++) s = heal(reduce({ ...s, monsters: s.monsters.map((m) => ({ ...m, x: 5, y: 2 })) }, { type: "wait" }));
  assert.ok(s.allies[0].puppet, "操られた");
  let t = s;
  for (let i = 0; i < 6 && !t.events.some((e) => e.kind === "attack" && e.attacker === t.allies[0]?.id && e.target === "player"); i++) t = heal(reduce(t, { type: "wait" }));
  assert.ok(t.events.some((e) => e.kind === "attack" && e.target === "player" && e.attacker === s.allies[0].id), "主人公を襲う");
  const cut = structuredClone(s);
  cut.player = { ...cut.player, x: 4, y: 2, level: 40 };
  let c = cut;
  for (let i = 0; i < 10 && c.allies[0]?.puppet; i++) c = heal(reduce({ ...c, monsters: c.monsters.map((m) => ({ ...m, x: 5, y: 2, hp: monsterStats(m).hp })) }, { type: "move", dir: "e" }));
  assert.ok(!c.allies[0].puppet, "糸が切れた");
  assert.match(log(c), /正気に戻った/);
});

test("どのギミックの中ボスでも、倒したら封印が解け、影・印・操り・飲み込みが残らない", () => {
  for (const u of UNIQUE_MIDBOSSES) {
    let s = heal(withBoss(u.species, { x: 3, y: 1 }, { rows: ROOM_ALLY }));
    s.player.level = 40;
    for (let i = 0; i < 6; i++) s = heal(reduce(s, { type: "wait" })); // ギミックを動かしてから
    for (let i = 0; i < 60 && s.monsters.some((m) => m.home); i++) {
      const target = /** @type {Monster} */ (s.monsters.find((m) => m.home));
      s.player = { ...s.player, x: 2, y: 1 };
      s.allies = s.allies.map((a) => ({ ...a, x: 1, y: 2 }));
      s.monsters = s.monsters.map((m) => (m === target ? { ...m, x: 3, y: 1, hp: 1, facing: "n", under: 0, sleep: 1 } : m.home ? { ...m, x: 9, y: 4, sleep: 99 } : m.shade ? { ...m, x: 10, y: 4 } : { ...m, x: 10, y: 3, sleep: 99 }));
      s = heal(reduce(s, { type: "move", dir: "e" }));
    }
    assert.ok(!stairsSealed(s), `${u.species}: 封印が解ける`);
    assert.ok(!s.monsters.some((m) => m.shade), `${u.species}: 影が残らない`);
    assert.ok(!s.marks?.length, `${u.species}: 糸・芽が残らない`);
    assert.ok(s.allies.length === 1 && !s.allies[0].puppet, `${u.species}: 仲間が戻り、操られていない`);
  }
});

test("仲間は、飛び出しの予告のどの赤いマスからも 1 歩で出てよける。外にいれば入らない。作戦が「ついてきて」でも同じ（GD 139 章）", () => {
  const rows = ["############", "#@M........#", "#..........#", "#..........#", "#..........#", "#..........#", "#..........#", "############"];
  const rise = { x: 5, y: 3 };
  const base = withBoss("ashimoguri", { x: 9, y: 5 }, { rows });
  Object.assign(base.monsters[0], { under: 1, rise, alert: 0 });
  const red = riseCells(base, base.monsters[0]);
  const isRed = (/** @type {{ x: number, y: number }} */ p) => red.some((c) => c.x === p.x && c.y === p.y);
  const body = { ...rise, size: sizeOf(base.monsters[0]) };
  for (const tactic of /** @type {const} */ (["follow", "together"])) for (let y = 1; y <= 6; y++) for (let x = 2; x <= 8; x++) {
    if (distance(body, { x, y }) < 1) continue; // 浮かぶマスには、予告のとき誰もいない
    const s = structuredClone(base);
    Object.assign(s.allies[0], { x, y, tactic, hp: 999 });
    const t = reduce(s, { type: "wait" });
    assert.ok(!t.monsters[0].under, "飛び出した");
    assert.ok(!isRed(t.allies[0]), `${tactic} ${x},${y} → ${t.allies[0].x},${t.allies[0].y}`);
    assert.ok(!t.events.some((e) => e.kind === "attack" && e.target === t.allies[0].id), `${x},${y} 打たれない`);
  }
});

test("足止め中の仲間は、予告をよけられない", () => {
  const s = withBoss("ashimoguri", { x: 9, y: 3 }, { rows: ROOM_ALLY });
  Object.assign(s.monsters[0], { under: 1, rise: { x: 5, y: 2 }, alert: 0 });
  Object.assign(s.allies[0], { x: 4, y: 2, hp: 999 });
  s.allies[0].ail.bind = 3;
  const t = reduce(s, { type: "wait" });
  assert.deepEqual([t.allies[0].x, t.allies[0].y], [4, 2]);
});
