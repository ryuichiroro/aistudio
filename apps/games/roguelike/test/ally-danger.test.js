// 仲間が知らないうちに倒れないようにする（GD 216 章）: 巻き込まない・予告をよける・危ない知らせ・倒れた原因・守り方のヒント。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { ALLY_DANGER, ALLY_DANGER_TEXT } from "../src/data/ally-danger.js";
import { GUIDE_PAGES } from "../src/data/guide.js";
import { SKILLS, skillById } from "../src/data/skills.js";
import { TIPS } from "../src/data/tips.js";
import { allyTurn } from "../src/core/ai.js";
import { causeText, watchAllies } from "../src/core/ally-danger.js";
import { helpStep } from "../src/core/ally-gimmick.js";
import { distance } from "../src/core/body.js";
import { strikeCells } from "../src/core/boss-danger.js";
import { hurtParty } from "../src/core/actions.js";
import { allyPower } from "../src/core/effective.js";
import { createMidBoss, monsterName } from "../src/core/monster.js";
import { reduce } from "../src/core/reduce.js";
import { createTips } from "../src/input/tips.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const room = (/** @type {string[]} */ rows) => fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
const WAIT = /** @type {const} */ ({ type: "wait" });
const cells = (/** @type {number[][]} */ list) => list.map(([x, y]) => ({ x, y }));

test("味方が範囲に入る場所で技を使っても、仲間は主人公とほかの仲間に当てない", () => {
  let used = 0, area = 0;
  for (const skill of Object.values(SKILLS)) {
    for (const rows of [["#######", "#..m..#", "#.@mM.#", "#..K..#", "#######"], ["########", "#......#", "#MK@.m.#", "#......#", "########"]]) {
      const s = room(rows);
      for (const m of s.monsters) m.hp = 9999;
      const user = s.allies.find((a) => a.species === "mokori"), other = s.allies.find((a) => a.species === "karatoge");
      assert.ok(user && other);
      user.skills = [{ id: skill.id, cd: 0 }];
      user.hp = Math.ceil(user.hp / 2);
      const before = structuredClone([s.player, other]);
      allyTurn(s, createRng(3), user, 0);
      if (s.events.some((e) => e.kind === "skill" && e.unit === user.id)) { used += 1; if (skillById(skill.id).kind === "area") area += 1; }
      assert.ok(!s.events.some((e) => e.kind === "attack" && e.attacker === user.id && (e.target === "player" || e.target === other.id)), skill.id);
      [s.player, other].forEach((u, i) => {
        assert.ok(u.hp >= before[i].hp, `${skill.id}: HP が減らない`);
        assert.deepEqual([u.ail.sleep, u.ail.bind, u.ail.poison], [0, 0, 0], `${skill.id}: 状態異常が付かない`);
      });
    }
  }
  assert.ok(used > 50 && area > 5, `実際に技を使っている（${used}・範囲 ${area}）`);
});

test("予告の範囲から出られる仲間は、敵の種類・作戦・HP によらず出る。出た先は赤くない", () => {
  for (const species of ["mokori", "nagihara", "haratsuzumi"]) for (const tactic of /** @type {const} */ (["together", "follow", "free"])) for (const low of [false, true]) {
    const s = room(["#########", "#.......#", "#.@.M...#", "#.....m.#", "#.......#", "#########"]);
    const a = s.allies[0], red = cells([[3, 2], [4, 2], [5, 2], [4, 1], [4, 3]]);
    Object.assign(s.monsters[0], { species, hp: 999, skills: [], omen: { cells: red, turn: s.turn - 1 } });
    Object.assign(a, { tactic, hp: low ? 1 : a.hp });
    allyTurn(s, createRng(1), a, 0);
    assert.ok(!red.some((c) => c.x === a.x && c.y === a.y), `${species}・${tactic}・${low}`);
  }
});

test("予告から出られないときも止まらず、隣の敵を攻撃する", () => {
  const s = room(["#######", "#@Mm..#", "#######"]);
  s.monsters[0].hp = 999;
  s.monsters[0].omen = { cells: cells([[1, 1], [2, 1], [4, 1], [5, 1]]), turn: s.turn - 1 };
  assert.equal(helpStep(s, s.allies[0]), null);
  assert.equal(allyTurn(s, createRng(1), s.allies[0], 0), "acted");
  assert.ok(s.events.some((e) => e.kind === "attack" && e.attacker === s.allies[0].id));
});

test("予告のすぐ外では、「戦う」はその場で攻撃し、「ついて」は攻撃せず、赤いマスへも入らない", () => {
  const make = () => {
    const s = room(["########", "#@.....#", "#..Mm..#", "#......#", "########"]);
    s.monsters[0].hp = 999;
    s.monsters[0].omen = { cells: cells([[2, 1], [2, 2], [1, 2], [2, 3]]), turn: s.turn - 1 };
    return s;
  };
  const fight = make();
  assert.equal(allyTurn(fight, createRng(1), fight.allies[0], 0), "acted");
  const follow = make();
  follow.allies[0].tactic = "follow";
  assert.equal(allyTurn(follow, createRng(1), follow.allies[0], 0), "idle");
  assert.equal(follow.events.filter((e) => e.kind === "attack").length, 0);
  assert.ok(!follow.monsters[0].omen?.cells.some((c) => c.x === follow.allies[0].x && c.y === follow.allies[0].y));
});

test("出口が 1 つしかない仲間に、先に動く仲間がその出口をゆずる", () => {
  const s = room(["#######", "#..M..#", "###.###", "#..K..#", "#@....#", "#######"]);
  // M（先に動く）は左上・右上へも出られるが、下の (3,2) を使うと K が出られない
  s.monsters = [{ ...fromAscii(["m@"]).monsters[0], x: 5, y: 4, omen: { cells: cells([[3, 1], [3, 3], [2, 3], [4, 3], [2, 4], [3, 4], [4, 4]]), turn: s.turn - 1 } }];
  const [m, k] = s.allies;
  allyTurn(s, createRng(1), m, 0);
  allyTurn(s, createRng(1), k, 1);
  assert.ok(!s.monsters[0].omen?.cells.some((c) => [m, k].some((a) => a.x === c.x && a.y === c.y)), `${m.x},${m.y} ${k.x},${k.y}`);
});

test("太鼓の近くの輪が光っている間に、遠くの輪から出にくい角の仲間は先にずれる", () => {
  const s = room(["############", "#@.........#", "#..........#", "#..........#", "#..........#", "#.......M..#", "#..........#", "############"]);
  const m = createMidBoss(createRng(3), { id: 50, species: "haratsuzumi", floor: 1, x: 5, y: 2 });
  m.size = 2;
  m.omen = { cells: [], turn: s.turn - 1, at: s.turn, then: "again" };
  s.monsters = [m];
  const a = s.allies[0];
  assert.equal(distance(a, m), 2);
  const next = helpStep(s, a);
  assert.ok(next && next !== "hold");
  a.x = 5; a.y = 5; // 辺の前なら、ふところへ出る道が 2 つ以上ある
  assert.equal(helpStep(s, a), null, "ずれずに戦う");
});

test("危ない知らせは 3 割以下になったときに 1 回だけ出て、回復してからまた下がると再び出る", () => {
  let s = room(["#####", "#@M.#", "#####"]);
  const max = allyPower(s.allies[0]).hp;
  const set = (/** @type {number} */ hp) => { s = { ...s, log: [], allies: s.allies.map((a) => ({ ...a, hp })) }; };
  const told = () => { s = reduce(s, WAIT); return s.events.filter((e) => e.kind === "allyDanger").length; };
  set(Math.floor(max * ALLY_DANGER.ratio) + 1);
  assert.equal(told(), 0);
  set(Math.floor(max * ALLY_DANGER.ratio));
  assert.equal(told(), 1);
  assert.ok(s.log.includes(ALLY_DANGER_TEXT.log(monsterName(s.allies[0]), s.allies[0].hp, max)));
  assert.equal(told(), 0);
  set(1);
  assert.equal(told(), 0, "さらに減っても繰り返さない");
  s = JSON.parse(JSON.stringify(s));
  assert.equal(told(), 0, "途中セーブから再開しても繰り返さない");
  set(max);
  assert.equal(told(), 0);
  assert.equal(s.allies[0].warned, undefined);
  set(1);
  assert.equal(told(), 1);
});

test("倒れたログの相手と技は、実際に打った敵と技に一致する", () => {
  const hits = { attack: 0, skill: 0 };
  for (let seed = 1; seed <= 12; seed++) for (const skills of [[], [{ id: "needle", cd: 0 }]]) {
    let s = fromAscii(["#######", "#@.Mm.#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }], rngState: seed, level: 5 });
    s.allies[0].hp = 1;
    s.monsters[0].skills = skills;
    for (let i = 0; i < 10 && s.allies.length > 0; i++) s = reduce(s, WAIT);
    const down = s.events.find((e) => e.kind === "allyDown");
    if (down?.kind !== "allyDown") continue;
    const blow = s.events.findLast((e) => e.kind === "attack" && e.target === down.id);
    assert.ok(blow?.kind === "attack" && down.cause);
    assert.equal(down.cause.by, blow.attacker);
    assert.equal(down.cause.skill, blow.skill);
    assert.ok(s.log.some((l) => l.includes(causeText(/** @type {any} */ (down).cause)) && l.includes("倒れて")));
    hits[blow.skill ? "skill" : "attack"] += 1;
  }
  assert.ok(hits.attack > 0 && hits.skill > 0, JSON.stringify(hits));
});

test("予告攻撃と毒で倒れたときも、原因をログに出す", () => {
  const s = room(["######", "#@Mm.#", "######"]);
  s.allies[0].hp = 1;
  strikeCells(s, createRng(1), s.monsters[0], cells([[2, 1]]), 3);
  assert.ok(s.log.some((l) => l.includes(`${monsterName(s.monsters[0])}の予告攻撃で倒れて`)));
  const p = room(["######", "#@M..#", "######"]);
  hurtParty(p, p.allies[0], 999, { how: "poison" });
  assert.ok(p.log.some((l) => l.includes("毒で倒れて")));
});

test("守り方のヒントは、どの階でも初めて危なくなったときに 1 回だけ出る。遊び方からも読める", () => {
  const data = new Map();
  const storage = { getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data.set(k, v); } };
  const v = /** @type {import("../src/ui/render.js").ViewState} */ ({ started: true, help: null, aiming: null, skillAim: null, equipPick: null });
  let clock = 0;
  const tip = createTips(storage, () => clock);
  const s = { ...room(["#####", "#@M.#", "#####"]), floor: 3 };
  assert.equal(tip(s, v, true), TIPS.support, "仲間がいれば、先に援護の案内");
  s.allies[0].hp = 1;
  watchAllies(s);
  assert.equal(tip(s, v, true), TIPS.guard);
  s.turn += 99;
  clock += 99999;
  assert.equal(tip(s, v, true), null);
  assert.equal(createTips(storage)(s, v, true), null);
  assert.ok(GUIDE_PAGES.some((c) => c.items.some(({ title }) => title === "守る")));
});
