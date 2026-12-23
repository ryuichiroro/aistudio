// 主人公ごとの戦い方（GD 249 章）: 斬り込み・弱点の倍率、踏み込み斬り、専用技の枠、最初の技、前の途中セーブ、やり直し。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { backersOf, forgetSlots, heroKitRate } from "../src/core/hero-kit.js";
import { stanceBack } from "../src/core/foe-guard.js";
import { firstSkillChoice } from "../src/core/first-skill.js";
import { rollOptions } from "../src/core/level-choice.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { intoDungeon } from "../src/core/new-game.js";
import { retry } from "../src/core/checkpoint.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { skillReach } from "../src/core/skill-choice.js";
import { forgetAt } from "../src/core/skills.js";
import { FIRST_SKILL } from "../src/data/first-skill.js";
import { HERO_KITS, heroKit } from "../src/data/heroes.js";
import { SAVE } from "../src/data/rules.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { asksFoot } from "../src/input/foot.js";
import { slashEffect } from "../src/ui/fx-slash.js";
import { decide } from "../scripts/bot.js";
import { fromAscii } from "./helpers.js";

const STEP = "stepslash";
const swordsman = (/** @type {string[]} */ rows, /** @type {Parameters<typeof fromAscii>[1]} */ options) => {
  const s = fromAscii(rows, options);
  s.hero = "A";
  s.player.skills = [{ id: STEP, cd: 0 }];
  for (const m of s.monsters) m.hp = 999;
  return s;
};
/** 図の全体を 1 つの部屋にする（部屋の外では、隣までしか見えない） @param {string[]} rows */
const inRoom = (rows) => swordsman(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
const rate = (/** @type {ReturnType<typeof fromAscii>} */ s, /** @type {string} */ skill = "") => Number(heroKitRate(s, s.player, s.monsters[0], skill ? skillById(skill) : undefined).toFixed(4));

test("斬り込み: 届く仲間 1 体ごとに +10%、3 体まで。主人公の攻撃だけに効く", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 5, h: 3 }] };
  const rows = [["#######", "#.....#", "#.@k..#", "#.....#", "#######"], ["#######", "#..M..#", "#.@k..#", "#.....#", "#######"], ["#######", "#..MU.#", "#.@k..#", "#.....#", "#######"], ["#######", "#..MU.#", "#.@kK.#", "#.....#", "#######"], ["#######", "#..MU.#", "#.@kK.#", "#..M..#", "#######"]];
  assert.deepEqual(rows.map((r) => rate(swordsman(r, room))), [1, 1.1, 1.2, 1.3, 1.3]);
  const s = swordsman(rows[1], room);
  assert.equal(heroKitRate(s, s.allies[0], s.monsters[0]), 1);
  assert.equal(rate({ ...s, hero: undefined }), 1);
  assert.equal(rate({ ...s, hero: "B" }), 1);
});

test("斬り込みは、一直線の援護と部屋の外の曲がった列を数え、壁の角越しは数えない", () => {
  assert.equal(rate(swordsman(["######", "#M@k.#", "######"])), 1.1);
  assert.equal(rate(swordsman(["######", "#M.k.#", "#..@.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 2 }] })), 1, "間に味方がいない");
  const bent = ["####", "##U#", "##@k", "####"]; // U から k への斜めは、壁の角でふさがれている
  assert.equal(rate(swordsman(bent)), 1.1);
  assert.equal(rate(swordsman(bent, { rooms: [{ x: 2, y: 1, w: 2, h: 2 }] })), 1);
});

test("斬り込みは、狙った敵で数える。眠っている敵にも数え、眠った仲間と「ついてきて」の仲間は数えない", () => {
  const s = swordsman(["#######", "#mM@k.#", "#######"]);
  assert.deepEqual(s.monsters.map((m) => m.species === "karatoge" ? backersOf(s, m) : 1), [1, 1], "別の敵が隣にいても、向こうの敵へ援護できる");
  const foe = s.monsters[1];
  foe.sleep = 5;
  foe.ail.sleep = 5;
  assert.equal(backersOf(s, foe), 1);
  s.allies[0].tactic = "follow";
  assert.equal(backersOf(s, foe), 0);
  s.allies[0].tactic = "together";
  s.allies[0].ail.sleep = 2;
  assert.equal(backersOf(s, foe), 0);
});

test("弱点: 仲間がいる間の、2 マス以上離れた敵への技だけ −15%", () => {
  const far = swordsman(["#######", "#M@.k.#", "#######"]);
  assert.equal(rate(far, "windblade"), 0.85);
  assert.equal(rate(far), 1, "技でなければ減らない");
  assert.equal(rate(far, STEP), 1, "踏み込み斬りは除く");
  assert.equal(rate({ ...far, allies: [] }, "windblade"), 1);
  assert.equal(rate(swordsman(["########", "#M.@k..#", "########"]), "windblade"), 1, "隣なら減らない");
});

test("踏み込み斬り: 2 マス先なら手前まで詰め、隣ならその場で斬る。斬り込みは詰めた位置で数える", () => {
  const s = inRoom(["#######", "#M@.k.#", "#######"]);
  s.rngState = 5;
  const next = reduce(s, { type: "skill", slot: 0, dir: "e" });
  assert.deepEqual([next.player.x, next.player.y, next.player.skills[0].cd > 0], [3, 1, true]);
  assert.deepEqual(next.trail[0], { x: 2, y: 1 }, "跡が残り、仲間の追従が続く");
  assert.equal(next.allies[0].x, 2);
  const hit = next.events.find((e) => e.kind === "attack" && e.attacker === "player");
  assert.ok(hit && hit.kind === "attack");
  assert.deepEqual([hit.from, hit.skill, hit.backers], [{ x: 3, y: 1 }, STEP, undefined], "詰めた直後は、離れた仲間は届かない");
  const near = reduce(inRoom(["######", "#M@k.#", "######"]), { type: "skill", slot: 0, dir: "e" });
  const blow = near.events.find((e) => e.kind === "attack" && e.attacker === "player");
  assert.equal(near.player.x, 2);
  assert.ok(blow && blow.kind === "attack" && (!blow.hit || blow.backers === 1));
});

test("踏み込み斬り: 壁・壁の角・仲間・3 マス先は使えず、足止め中は隣だけ", () => {
  const moves = (/** @type {ReturnType<typeof fromAscii>} */ s, /** @type {import("@kit/grid").Dir} */ dir) => reduce(s, { type: "skill", slot: 0, dir }).turn > s.turn;
  assert.equal(moves(inRoom(["######", "#@#k.#", "######"]), "e"), false);
  assert.equal(moves(inRoom(["######", "#@Mk.#", "######"]), "e"), false);
  assert.equal(moves(inRoom(["######", "#@..k#", "######"]), "e"), false);
  assert.equal(moves(inRoom(["#####", "#@#.#", "#...#", "#..k#", "#####"]), "se"), false);
  assert.equal(moves(inRoom(["#####", "#@..#", "#...#", "#..k#", "#####"]), "se"), true);
  const bound = inRoom(["######", "#@.k.#", "######"]);
  bound.player.ail.bind = 3;
  assert.equal(moves(bound, "e"), false);
  const beside = inRoom(["######", "#@k..#", "######"]);
  beside.player.ail.bind = 3;
  assert.equal(moves(beside, "e"), true);
});

test("踏み込み斬り: 大きい敵にも手前のマスで止まる。表示は詰める先を示す", () => {
  const s = inRoom(["#######", "#@.k..#", "#.....#", "#######"]);
  Object.assign(s.monsters[0], { size: 2 });
  assert.deepEqual(skillReach(s, 0, "e").landings, [{ x: 2, y: 1 }]);
  assert.equal(skillReach(s, 0, "e").hits.length, 1);
  assert.equal(reduce(s, { type: "skill", slot: 0, dir: "e" }).player.x, 2);
  assert.equal(skillReach(inRoom(["#####", "#@k.#", "#####"]), 0, "e").landings, undefined);
});

test("踏み込み斬り: 詰めたマスの足元は、歩いて入ったときと同じ", () => {
  const s = inRoom(["######", "#@.k.#", "######"]);
  s.items = [{ kind: "herb", x: 2, y: 1 }];
  const act = /** @type {const} */ ({ type: "skill", slot: 0, dir: "e" });
  assert.deepEqual(reduce(s, act).inventory, ["herb"]);
  const left = reduce(s, { ...act, pickup: false });
  assert.deepEqual([left.inventory, left.items.length], [[], 1]);
  assert.equal(asksFoot(s, left, act, "ask"), true);
  assert.equal(reduce(inRoom(["######", "#@>k.#", "######"]), act).stairsPrompt, true);
});

test("踏み込み斬りは隣を打つ技: 反撃の構えには返される", () => {
  const s = inRoom(["######", "#@.k.#", "######"]);
  s.monsters[0].stance = 3;
  const probe = structuredClone(s);
  probe.player.x = 2;
  const back = stanceBack(probe, createRng(1), probe.monsters[0], probe.player, 1);
  const next = reduce(s, { type: "skill", slot: 0, dir: "e" });
  assert.equal(next.player.x, 2);
  assert.notEqual(back, null);
  assert.equal(next.events.some((e) => e.kind === "attack" && e.attacker === "player"), false);
});

test("専用技は最初から 1 枠にあり、忘れられず、候補にも出ない。旅人は今までどおり", () => {
  for (const kit of Object.values(HERO_KITS)) {
    assert.equal(HERO_SKILLS.learn.some((s) => s.id === kit.skill.id), false);
    assert.ok(kit.first.every((id) => FIRST_SKILL.roles.some((r) => r.skills.includes(id))));
  }
  const s = createGame(3, { hero: "A" });
  assert.deepEqual(s.player.skills, [{ id: STEP, cd: 0 }]);
  for (let seed = 1; seed <= 60; seed++) for (const level of [2, 5, 9]) assert.ok(rollOptions(s, createRng(seed), level).every((o) => o.id !== STEP));
  const full = { ...s, levelChoice: null, player: { ...s.player, skills: [STEP, "rockbreak", "whirl", "shove", "glare", "shell"].map((id) => ({ id, cd: 0 })) }, skillOffer: { who: /** @type {const} */ ("player"), skill: "windblade" } };
  assert.deepEqual(forgetSlots(full.player.skills), [1, 2, 3, 4, 5]);
  assert.equal(reduce(full, { type: "learn", forget: 0 }), full, "受け付けない");
  assert.deepEqual([forgetAt(full, 0), forgetAt(full, 5)], [1, null]);
  const next = reduce(full, { type: "learn", forget: 1 });
  assert.deepEqual(next.player.skills.map((k) => k.id), [STEP, "windblade", "whirl", "shove", "glare", "shell"]);
  assert.equal(heroKit("B"), null);
  const { hero, ...traveler } = createGame(3, { hero: "B" });
  assert.equal(hero, "B");
  assert.deepEqual(traveler, createGame(3), "旅人の性能と最初の技の候補は変更前と同じ");
});

test("最初の技: 剣士には合う技が必ず 1 つ入り、残りは使い方が違う", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const ids = firstSkillChoice(seed, "A").options.map((o) => o.id);
    const roles = ids.map((id) => FIRST_SKILL.roles.findIndex((r) => r.skills.includes(id)));
    assert.equal(new Set(roles).size, FIRST_SKILL.choices);
    assert.equal(ids.filter((id) => heroKit("A")?.first.includes(id)).length, 1, `シード ${seed}`);
    ids.forEach((id) => seen.add(id));
    assert.deepEqual(firstSkillChoice(seed, "B"), firstSkillChoice(seed));
  }
  assert.equal(seen.size, FIRST_SKILL.roles.flatMap((r) => r.skills).length, "どの技も出る");
});

test("同じシードなら、主人公によらず地図・敵・アイテム・乱数が同じ", () => {
  for (const seed of [1, 77, 4096]) for (const dungeon of /** @type {const} */ (["normal", "hard"])) {
    const [none, a, b] = [undefined, /** @type {const} */ ("A"), /** @type {const} */ ("B")].map((hero) => createGame(seed, { dungeon, hero }));
    for (const s of [a, b]) for (const key of /** @type {const} */ (["map", "monsters", "items", "rngState", "inventory", "nextId"])) assert.deepEqual(s[key], none[key], key);
  }
});

test("主人公はダンジョン選び・行動・やり直し・再開で変わらない。前の版の途中セーブは主人公なしのまま続く", () => {
  const s = createGame(8, { hero: "A" });
  assert.equal(intoDungeon(s, "hard").hero, "A");
  assert.equal(intoDungeon(s, "normal"), s);
  assert.deepEqual([intoDungeon(s, "normal", "B").hero, intoDungeon(s, "normal", "B").player.skills], ["B", []]);
  const walked = reduce(reduce(s, { type: "choose", index: 0 }), { type: "wait" });
  assert.equal(walked.hero, "A");
  assert.equal(retry({ ...walked, status: "dead", checkpoint: { ...walked, checkpoint: null } }).hero, "A");
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(walked))));
  assert.equal(isSavedGame({ ...walked, hero: "Z" }), false);
  const old = JSON.parse(JSON.stringify(createGame(8)));
  assert.equal(SAVE.version, 17);
  const kept = migrateSavedGame(old, 16);
  assert.deepEqual(kept, old);
  assert.ok(isSavedGame(kept));
  assert.equal(heroKitRate(/** @type {any} */ (kept), /** @type {any} */ (kept).player, /** @type {any} */ (kept).monsters[0]), 1);
});

test("斬撃は踏み込み斬りだけに出て、届く仲間が 3 体なら太い", () => {
  const e = /** @type {any} */ ({ kind: "attack", from: { x: 1, y: 1 }, to: { x: 2, y: 1 }, attacker: "player", target: 1, hit: true, damage: 5 });
  assert.equal(slashEffect(e, 0, false), null);
  assert.equal(slashEffect({ ...e, skill: "rockbreak" }, 0, false), null);
  assert.equal(slashEffect({ ...e, skill: STEP, backers: 2 }, 0, false)?.wide, false);
  assert.equal(slashEffect({ ...e, skill: STEP, backers: 3 }, 0, true)?.wide, true);
});

test("自動プレイは、2 マス先の敵に踏み込み斬りを使い、専用技を忘れない", () => {
  const s = inRoom(["######", "#@.k.#", "######"]);
  assert.deepEqual(decide(s), { type: "skill", slot: 0, dir: "e" });
  assert.notEqual(decide({ ...s, hero: undefined, player: { ...s.player, skills: [] } }).type, "skill");
  s.player.skills = [STEP, "rockbreak", "whirl", "shove", "glare", "shell"].map((id) => ({ id, cd: 0 }));
  s.skillOffer = { who: "player", skill: "windblade" };
  assert.deepEqual(decide(s), { type: "learn", forget: 1 });
});
