// 「初めて」の実績 11 件（GD 245 章）: 条件・数え方・前の記録からの復元・ぬしの部屋で待つバナー。
import assert from "node:assert/strict";
import { test } from "node:test";
import { recordsOf } from "../src/core/achievements.js";
import { hurtParty } from "../src/core/actions.js";
import { retry } from "../src/core/checkpoint.js";
import { emptyDex, updateDex } from "../src/core/dex.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
import { nushiHere } from "../src/core/nushi-notice.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { ACHIEVEMENTS, BIG_HIT, CRIT_STREAK, FUSE_GOALS, NUSHI_GOAL } from "../src/data/achievements.js";
import { ACHIEVEMENT_CHAINS } from "../src/data/achievement-chains.js";
import { MORE_STEPS } from "../src/data/achievement-steps.js";
import { ITEMS } from "../src/data/items.js";
import { SPECIES } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { NO_CHEER, addCheers, stepCheers } from "../src/ui/achievement-queue.js";
import { runAchievementSummary } from "../src/ui/achievements.js";
import { fromAscii, onOpenStairs, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/** @typedef {import("../src/core/log.js").GameEvent} GameEvent */

const FIRSTS = ["firstFuse", "shinyMet", "nushiMet", "lordMet", "shinyAlly", "nushiAlly", "epicItem", "lastFloor", "bigHit", "critStreak", "lordAlly"];
const LORD = /** @type {{ id: string }} */ (SPECIES.find((s) => s.lord)).id;
const EPIC = /** @type {{ id: string }} */ (ITEMS.find((i) => i.rarity === "epic" && !i.slot)).id;
const ivs = { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 };
const ROOM = { x: 1, y: 1, w: 6, h: 2 };
const room = () => fromAscii(["########", "#@.....#", "#......#", "########"], { rooms: [ROOM] });

function memory() {
  const data = new Map();
  return { getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => void data.set(k, v) };
}

/** 図鑑もいっしょに進める流れ */
function open(records = recordsOf(emptyExpeditions(), [], emptyDex()), storage = memory()) {
  /** @type {string[]} */
  const told = [];
  const flow = createAchievements({ store: createAchievementStore(storage), records, enabled: true, onEarned: (ids) => told.push(...ids) });
  let dex = emptyDex();
  return { flow, told, has: (/** @type {string} */ id) => flow.done().includes(id), check: (/** @type {GameState} */ prev, /** @type {GameState} */ next) => { dex = updateDex(dex, prev, next); return flow.check(next, dex); } };
}

/** before では未達成、after のターンに 1 回だけ達成 @param {string} id @param {GameState} before @param {GameState} after */
function earns(id, before, after) {
  const o = open();
  o.check(before, before);
  assert.ok(!o.has(id), `${id}: 満たす前`);
  const state = o.check(before, after);
  assert.ok(o.has(id), id);
  assert.ok(state.log.includes(ACHIEVEMENTS.find((a) => a.id === id)?.log ?? "なし"));
  o.check(state, state);
  assert.equal(o.told.filter((x) => x === id).length, 1, `${id}: 1 回だけ`);
  assert.ok(runAchievementSummary(o.flow.earned()).some((r) => r.title?.id === id));
  return o;
}

/** 申し出を受ける前と後 @param {object} extra */
function joining(extra) {
  const before = room();
  before.offer = { species: "karatoge", level: 1, ivs, shiny: false, x: 3, y: 1, skills: [], ...extra };
  return /** @type {const} */ ([before, reduce(before, { type: "recruit", accept: true })]);
}

/** 敵を 1 体置く @param {object} extra */
function facing(extra) {
  const s = fromAscii(["########", "#@..m..#", "#......#", "########"], { rooms: [ROOM] });
  Object.assign(s.monsters[0], extra);
  return s;
}

test("足した 11 件は、息を合わせてのあとに決めた順で並び、ごほうびは称号だけ。そのあとに「ひとりが好き」。あとから足した段は、前の段のすぐ後ろ。全部で 46 件", () => {
  assert.equal(ACHIEVEMENTS.length, 46);
  const more = Object.values(MORE_STEPS).flat();
  const first = ACHIEVEMENTS.filter((a) => !more.includes(a)), from = first.findIndex((a) => a.id === "allySupport") + 1;
  for (const { steps } of ACHIEVEMENT_CHAINS) for (const [i, id] of steps.entries()) if (i > 0 && more.some((a) => a.id === id)) assert.equal(ACHIEVEMENTS[ACHIEVEMENTS.findIndex((a) => a.id === id) - 1].id, steps[i - 1]);
  assert.equal(ACHIEVEMENTS[ACHIEVEMENTS.findIndex((a) => a.id === "heroDuo") - 1].id, "lordAlly");
  assert.deepEqual(first.slice(from, from + 13).map((a) => a.id), [...FIRSTS, "loner", "firstClear"]);
  for (const a of first.slice(from, from + 11)) {
    assert.ok(a.heroTitle && !a.condition.includes(a.heroTitle) && !a.brief.includes(a.heroTitle), a.id);
    assert.ok(!a.reward && !a.passive && !a.unlocks && !a.feature, a.id);
  }
  const lastTitle = ACHIEVEMENTS.filter((a) => a.heroTitle).slice(-2).map((a) => a.id);
  assert.deepEqual(lastTitle, ["heroMax", "soloClear"]);
});

test("合成: 仲間どうし・申し出の個体・入れ替えのどれでも 1 回で達成。上の実績が達成済みなら達成済み", () => {
  const plan = { iv: null, skill: null, forget: null };
  const two = fromAscii(["#######", "#@MK..#", "#######"]);
  earns("firstFuse", two, reduce(two, { type: "fuse", base: 100, material: 101, plan }));
  const offer = { species: "karatoge", level: 1, ivs, shiny: false, x: 5, y: 1, skills: [] };
  const offered = { ...two, offer };
  earns("firstFuse", offered, reduce(offered, { type: "fuse", base: 100, material: "offer", plan }));
  const full = { ...fromAscii(["#######", "#@MKU.#", "#######"]), offer };
  earns("firstFuse", full, reduce(full, { type: "recruit", accept: true, replace: 100 }));
  for (const id of ["fuseMaster", "fuseExpert", "fusePeak"]) {
    const storage = memory();
    createAchievementStore(storage).save({ done: [id] });
    const o = open(undefined, storage);
    assert.ok(o.has("firstFuse"), id);
    assert.deepEqual([o.told, o.flow.earned()], [[], []]);
  }
  assert.equal(FUSE_GOALS.first, 1);
});

test("色違い・ぬし・ぬし専用との遭遇: 姿ごとに分け、壁の向こうや対面の窓を読む前は数えない", () => {
  const none = facing({});
  const shiny = earns("shinyMet", none, facing({ shiny: true }));
  assert.ok(!shiny.has("nushiMet") && !shiny.has("shinyAlly"));
  const nushi = earns("nushiMet", none, facing({ nushi: true, title: 0 }));
  assert.ok(!nushi.has("lordMet") && !nushi.has("nushiAlly"));
  const lord = { species: LORD, nushi: true, lair: ROOM };
  const met = earns("lordMet", facing(lord), facing({ ...lord, told: "met" }));
  assert.ok(!met.has("nushiMet") && !met.has("lordAlly"));
});

test("色違い・ぬし・ぬし専用の仲間: 取り違えず、ぬし専用でも「ぬし使い」の累計は増える", () => {
  const shiny = earns("shinyAlly", ...joining({ shiny: true }));
  assert.ok(shiny.has("shinyMet") && !shiny.has("nushiAlly"));
  const nushi = earns("nushiAlly", ...joining({ nushi: true, title: 0 }));
  assert.ok(!nushi.has("lordAlly") && !nushi.has("lordMet"));
  const storage = memory();
  for (let i = 1; i <= NUSHI_GOAL; i++) {
    const o = open(undefined, storage);
    o.check(...joining({ species: LORD, nushi: true, title: 0 }));
    assert.equal(createAchievementStore(storage).load().nushi, i);
    assert.ok(o.has("lordAlly") && !o.has("nushiAlly") && !o.has("nushiMet"));
    assert.equal(o.has("nushiTamer"), i >= NUSHI_GOAL);
  }
  earns("lordAlly", ...joining({ species: LORD, nushi: true, title: 0 }));
});

test("エピックは手に入れたターン、最深部は最後の階に着いたターン", () => {
  const before = room();
  before.items = [{ kind: EPIC, x: 2, y: 1 }];
  earns("epicItem", before, reduce(before, { type: "move", dir: "e" }));
  const above = onOpenStairs({ ...createGame(7), floor: FLOORS.last - 1 });
  const bottom = reduce(above, { type: "descend" });
  assert.equal(bottom.floor, FLOORS.last);
  earns("lastFloor", above, bottom);
});

test("渾身の一撃: 499 では未達成、500 で達成。仲間も、そのターンに倒れた仲間も数える", () => {
  const s = fromAscii(["########", "#@Mm...#", "########"]);
  const at = { x: 1, y: 1 };
  const hit = (/** @type {object} */ e) => /** @type {GameEvent} */ ({ kind: "attack", from: at, to: at, attacker: "player", target: 1, hit: true, damage: BIG_HIT, ...e });
  const got = (/** @type {GameEvent[]} */ ...events) => { const o = open(); o.check(s, { ...s, events }); return o.has("bigHit"); };
  assert.equal(BIG_HIT, 500);
  earns("bigHit", { ...s, events: [hit({ damage: 499 })] }, { ...s, events: [hit({})] });
  assert.ok(got(hit({ attacker: 100 })));
  assert.ok(!got(hit({ attacker: 1, target: "player" })), "敵から受けた");
  assert.ok(!got(hit({ attacker: 1, target: 100 })));
  assert.ok(!got(hit({ attacker: 1, target: 2 })), "魅了された敵");
  assert.ok(!got(hit({ target: 100 })), "同士討ち");
  assert.ok(!got(hit({ damage: 300, skill: "whirl" }), hit({ damage: 300, skill: "whirl", target: 2 })), "範囲の技の合計");
  assert.ok(!got({ kind: "damage", at, target: 1, amount: 900, again: { unit: "player", from: at, to: at } }), "追い打ち");
  assert.ok(!got({ kind: "venom", at, unit: 1, amount: 900 }));
  const fallen = structuredClone(s);
  fallen.events = [hit({ attacker: 100 })];
  hurtParty(fallen, fallen.allies[0], 9999);
  assert.equal(fallen.allies.length, 0);
  const o = open();
  o.check(s, fallen);
  assert.ok(o.has("bigHit"), "倒れた仲間");
  const strong = { ...duel(), boost: { turns: 5, rate: 1000 } }, after = turn(strong, ATTACK, "hit");
  assert.ok(after.events.some((e) => e.kind === "attack" && e.attacker === "player" && e.damage >= BIG_HIT), "実際のターンの数字");
  earns("bigHit", strong, after);
});

/** 倒れない敵に囲まれ、会心の出やすい主人公 @param {number} [streak] */
function duel(streak) {
  const s = fromAscii(["#####", "#m@m#", "#####"]);
  for (const m of s.monsters) { m.hp = 1e6; m.ail.sleep = 99; }
  s.player.luckUp = 200;
  s.player.hp = 1e6;
  s.player.skills = [{ id: "whirl", cd: 0 }];
  return streak ? { ...s, critStreak: streak } : s;
}
const outcome = (/** @type {GameEvent} */ e) => (e.kind === "attack" && e.attacker === "player" ? [e.critical ? "crit" : e.hit ? "hit" : "miss"] : []);

/** 主人公の攻撃の結果が want になる乱数を探して 1 ターン進める @param {GameState} s @param {Action} action @param {string[]} want */
function turn(s, action, ...want) {
  for (let rngState = 1; rngState < 20000; rngState++) {
    const next = reduce({ ...s, rngState }, action);
    if (String(next.events.flatMap(outcome)) === String(want)) return next;
  }
  return assert.fail(`出ない: ${want}`);
}
const ATTACK = /** @type {Action} */ ({ type: "attack", dir: "e" });
const WHIRL = /** @type {Action} */ ({ type: "skill", slot: 0 });

test("会心の嵐: 4 発では未達成、5 発で達成。攻撃しないターンでは続き、普通の命中と外れで 0 に戻る", () => {
  let s = duel();
  for (let i = 1; i < CRIT_STREAK; i++) s = reduce(turn(s, ATTACK, "crit"), { type: "wait" });
  assert.equal(s.critStreak, 4);
  earns("critStreak", s, turn(s, ATTACK, "crit"));
  for (const end of ["hit", "miss"]) {
    const broken = turn({ ...s, player: { ...s.player, ail: { ...s.player.ail, haze: end === "miss" ? 9 : 0 } } }, ATTACK, end);
    assert.ok(!("critStreak" in broken), end);
    const o = open();
    o.check(s, broken);
    o.check(broken, turn(broken, ATTACK, "crit"));
    assert.ok(!o.has("critStreak"), end);
  }
  const stairs = { ...onOpenStairs(createGame(7)), critStreak: 3 };
  assert.equal(reduce(stairs, { type: "descend" }).critStreak, 3, "階を移っても続く");
});

test("会心の嵐: 範囲の技は 1 体ごとに数え、途中で届けば、そのあと途切れても達成", () => {
  assert.equal(turn(duel(), WHIRL, "crit", "crit").critStreak, 2);
  const passed = turn(duel(4), WHIRL, "crit", "hit");
  assert.ok(!("critStreak" in passed));
  earns("critStreak", duel(4), passed);
  const short = turn(duel(3), WHIRL, "crit", "hit"), o = open();
  o.check(duel(3), short);
  assert.ok(!o.has("critStreak"));
});

test("会心の嵐: 途中セーブから続きを数え、新しい冒険とやり直しでは 0 から。項目のない前のセーブも読める", () => {
  const game = settle(createGame(7));
  assert.ok(!("critStreak" in game) && isSavedGame(game));
  assert.ok(isSavedGame({ ...game, critStreak: 4 }) && !isSavedGame({ ...game, critStreak: "4" }));
  const saved = JSON.parse(JSON.stringify(duel(4)));
  earns("critStreak", saved, turn(saved, ATTACK, "crit"));
  const dead = /** @type {GameState} */ ({ ...duel(4), status: "dead", checkpoint: duel(3) });
  const again = retry(dead);
  assert.equal(again.status, "playing");
  assert.ok(!("critStreak" in again));
});

test("数えていても、同じシードと操作なら戦闘も乱数も同じ", () => {
  const play = (/** @type {number | undefined} */ streak) => {
    let s = { ...duel(streak), rngState: 87 };
    return Array.from({ length: 12 }, (_, i) => {
      s = reduce(s, i % 5 === 0 ? WHIRL : ATTACK);
      return JSON.parse(JSON.stringify(s, (k, v) => (k === "critStreak" ? undefined : v)));
    });
  };
  assert.deepEqual(play(4), play(undefined));
});

test("前の記録: 図鑑・ハイスコア・ストック・途中セーブから静かに達成済みになる。一撃と会心は数えない", () => {
  const quiet = (/** @type {Parameters<typeof recordsOf>} */ ...args) => {
    const o = open(recordsOf(...args));
    assert.deepEqual([o.told, o.flow.earned()], [[], []]);
    return o.flow.done().filter((id) => FIRSTS.includes(id));
  };
  const zero = { normal: 0, shiny: 0, nushi: 0 };
  const entry = (/** @type {object} */ seen, /** @type {object} */ recruited) => ({ seen: { ...zero, ...seen }, defeated: zero, recruited: { ...zero, ...recruited }, skills: [], bestRank: null });
  const dex = (/** @type {Record<string, any>} */ species, /** @type {string[]} */ items = []) => ({ ...emptyDex(), species, items });
  assert.deepEqual(quiet(emptyExpeditions(), [], dex({ karatoge: entry({ shiny: 1, nushi: 1 }, {}) })), ["shinyMet", "nushiMet"]);
  assert.deepEqual(quiet(emptyExpeditions(), [], dex({ [LORD]: entry({ nushi: 1 }, { nushi: 1 }) }, [EPIC])), ["lordMet", "epicItem", "lordAlly"]);
  assert.deepEqual(quiet(emptyExpeditions(), [{ score: 1, floor: FLOORS.last, level: 1, kills: 0, recruits: 0, cleared: false, seed: 1 }], emptyDex()), ["lastFloor"]);
  const stock = [{ id: 1, species: "karatoge", ivs, shiny: true, name: "カラトゲ" }, { id: 2, species: "karatoge", ivs, shiny: false, nushi: true, name: "カラトゲ" }];
  assert.deepEqual(quiet(/** @type {any} */ ({ ...emptyExpeditions(), stock }), [], emptyDex()), ["shinyMet", "nushiMet", "shinyAlly", "nushiAlly"]);
  const run = facing({ shiny: true });
  run.inventory = [EPIC];
  run.floor = FLOORS.last;
  run.critStreak = 9;
  assert.deepEqual(quiet(emptyExpeditions(), [], emptyDex(), run), ["shinyMet", "epicItem", "lastFloor"]);
});

test("バナー: ぬしと同じ部屋では待ち、部屋を出るか倒すと出る。姿を隠したぬしと、別の部屋のぬしでは待たない", () => {
  const shown = (/** @type {GameState} */ s) => stepCheers(addCheers(NO_CHEER, ["nushiMet"]), { blocked: nushiHere(s), ended: false }, 100).active?.id ?? null;
  for (const extra of [{ nushi: true }, { species: LORD, nushi: true, lair: ROOM }]) {
    const s = facing(extra);
    assert.equal(shown(s), null);
    assert.equal(shown({ ...s, monsters: [] }), "nushiMet", "倒した");
    assert.equal(shown({ ...s, map: { ...s.map, rooms: [{ ...ROOM, x: 4, w: 3 }] } }), "nushiMet", "部屋の外");
  }
  assert.equal(shown(facing({})), "nushiMet", "ふつうの敵");
  for (const hidden of [{ disguised: true }, { under: 2 }, { shade: true }]) assert.equal(shown(facing({ nushi: true, ...hidden })), "nushiMet");
});
