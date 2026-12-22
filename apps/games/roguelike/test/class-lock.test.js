// クラスのロックと、実績「小さなパレード」での解放（GD 220 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { emptyDex } from "../src/core/dex.js";
import { recordsOf } from "../src/core/achievements.js";
import { rollRecruit } from "../src/core/allies.js";
import { deferLearn } from "../src/core/ally-class.js";
import { lockClasses, unlockStep } from "../src/core/class-lock.js";
import { hurtParty } from "../src/core/actions.js";
import { allyPower } from "../src/core/effective.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
import { spitOut } from "../src/core/midboss-guard.js";
import { intoDungeon } from "../src/core/new-game.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { bringBack } from "../src/core/revive.js";
import { isSavedGame } from "../src/core/save.js";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { ALLY_SKILL_LEVEL } from "../src/data/ally-skills.js";
import { CLASSES, CLASS_TEXT } from "../src/data/classes.js";
import { MOVED_KEYS, PLAY_KEYS, SAVE_KEYS } from "../src/data/save-keys.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { createRunSave } from "../src/input/run-save.js";
import { hasPlayed } from "../src/ui/control-settings.js";
import { cheerRow } from "../src/ui/achievements.js";
import { fromAscii, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const IVS = { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 };
const FIELD = ["##########", "#@.......#", "#........#", "#........#", "##########"];
const offer = (/** @type {string} */ species) => ({ species, level: 6, ivs: { ...IVS }, shiny: false, x: 4, y: 1, skills: [] });
const join = (/** @type {GameState} */ s, /** @type {string} */ species) => reduce({ ...s, offer: offer(species) }, { type: "recruit", accept: true });
const field = () => lockClasses(fromAscii(FIELD, { rooms: [{ x: 1, y: 1, w: 8, h: 3 }] }));

function memory(/** @type {Record<string, string>} */ data = {}) {
  return { data, getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
}

/** ページを開いたとき（main.js と同じ順） @param {ReturnType<typeof memory>} storage */
function open(storage) {
  const played = hasPlayed(storage, PLAY_KEYS);
  const run = createRunSave(true, storage);
  const { saved, runIds } = run.load();
  const flow = createAchievements({ store: createAchievementStore(storage), records: recordsOf(emptyExpeditions(), [], emptyDex(), saved), enabled: true, played, runIds });
  return { run, flow, saved: saved && flow.equip(saved) };
}

test("新しい保存データ: 2 体まではクラスを尋ねず残りの数をログに出し、3 体目で解放して 3 体分を順番に尋ねる", () => {
  let s = join(field(), "mokori");
  assert.equal(s.allyPick ?? null, null);
  assert.ok(s.log.includes(CLASS_TEXT.locked(3, 2)));
  s = join(s, "tsunousa");
  assert.deepEqual([s.allyPick ?? null, s.classLocked, s.allies.map((a) => a.role)], [null, true, [undefined, undefined]]);
  assert.ok(s.log.includes(CLASS_TEXT.locked(3, 1)));
  s = join(s, "karatoge");
  assert.equal(s.classLocked, undefined);
  for (const [i, role] of ["tank", "attacker", "support"].entries()) {
    assert.deepEqual([s.allyPick?.kind, s.allyPick?.who, unlockStep(s)], ["class", s.allies[i].id, { step: i + 1, all: 3 }]);
    assert.equal(reduce(s, { type: "wait" }), s, "選び終わるまで進まない");
    s = reduce(s, { type: "allyPick", index: CLASSES.findIndex((c) => c.id === role) });
  }
  assert.deepEqual([s.allyPick ?? null, unlockStep(s), s.allies.map((a) => a.role)], [null, null, ["tank", "attacker", "support"]]);
});

test("あとから選んでも、能力は最初からそのクラスだったのと同じ。減った HP は割合のまま", () => {
  let late = field();
  let early = fromAscii(FIELD, { rooms: [{ x: 1, y: 1, w: 8, h: 3 }] });
  for (const species of ["mokori", "tsunousa", "karatoge"]) {
    late = join(late, species);
    early = reduce(join(early, species), { type: "allyPick", index: 0 });
    if (late.allies.length === 1) late.allies[0].hp = Math.floor(late.allies[0].hp / 2);
  }
  for (let i = 0; i < 3; i++) late = reduce(late, { type: "allyPick", index: 0 });
  assert.deepEqual(late.allies.map(allyPower), early.allies.map(allyPower));
  assert.deepEqual(late.allies.map((a) => a.skills), early.allies.map((a) => a.skills));
  assert.deepEqual(late.allies.slice(1).map((a) => a.hp), early.allies.slice(1).map((a) => a.hp));
  const rate = late.allies[0].hp / allyPower(late.allies[0]).hp;
  assert.ok(rate > 0.35 && rate <= 0.5, String(rate));
});

test("ロック中に見送ったクラスの技の選択は、解放したあとで同じ数だけ選べる", () => {
  const learned = (/** @type {boolean} */ locked, /** @type {number} */ seed) => {
    const s = fromAscii(["#######", "#@MUK.#", "#######"]);
    if (locked) s.classLocked = true;
    const [ally] = s.allies;
    if (!locked) ally.role = "tank";
    Object.assign(ally, { level: ALLY_SKILL_LEVEL, skills: ["whirl", "clearwater"].map((id) => ({ id, cd: 0 })) });
    deferLearn(s, createRng(seed), ally);
    return { s, ally };
  };
  let owed = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const late = learned(true, seed), early = learned(false, seed);
    assert.equal((late.ally.picks ?? 0) + (late.ally.owedPicks ?? 0), early.ally.picks ?? 0, `シード ${seed}`);
    owed += late.ally.owedPicks ?? 0;
  }
  assert.ok(owed > 0, "種族の候補だけでは足りない回がある");
});

test("中断と再開: 1 体だけ選んで閉じても、残りの 2 体から選べる", () => {
  const storage = memory();
  const first = open(storage);
  let s = first.flow.fresh(settle(createGame(3)));
  assert.equal(s.classLocked, true);
  for (const species of ["mokori", "tsunousa", "karatoge"]) s = first.flow.check(join(s, species));
  s = reduce(s, { type: "allyPick", index: 0 });
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
  first.run.save(s, first.flow.earned());
  let { saved } = open(storage);
  assert.ok(saved);
  assert.deepEqual([saved.allyPick?.who, unlockStep(saved)], [saved.allies[1].id, { step: 2, all: 3 }]);
  for (let i = 0; i < 2; i++) saved = reduce(saved, { type: "allyPick", index: 1 });
  assert.deepEqual(saved.allies.map((a) => a.role), ["tank", "attacker", "attacker"]);
});

test("解放は保存に残る: 開き直しても次の冒険は 1 体目から選べ、解放前の道しるべからやり直しても残りの仲間を選べる", () => {
  const storage = memory();
  const { flow, run } = open(storage);
  let s = flow.fresh(settle(createGame(3)));
  run.save(s, []);
  assert.equal(open(storage).flow.classLocked(), true, "遊び始めてから開き直しても、まだロック中");
  s = flow.check(join(s, "mokori"));
  const before = s;
  for (const species of ["tsunousa", "karatoge"]) s = flow.check(join(s, species));
  assert.equal(flow.classLocked(), false);
  assert.ok(flow.done().includes("fullParty"));
  const again = open(storage).flow;
  const next = join(again.fresh(settle(createGame(4))), "mokori");
  assert.equal(next.allyPick?.kind, "class");
  const back = again.equip(before);
  assert.deepEqual([back.classLocked, back.allyPick?.who], [undefined, back.allies[0].id]);
});

test("遊んだ記録があれば解放済み。開いただけ・設定だけの人はロック中。途中セーブの仲間のクラスは変わらない", () => {
  for (const key of PLAY_KEYS) {
    for (const k of [key, /** @type {Record<string, string>} */ (MOVED_KEYS)[key]]) assert.equal(hasPlayed(memory({ [k]: "{}" }), PLAY_KEYS), true, k);
  }
  assert.equal(open(memory({ [SAVE_KEYS.controls]: "{}", [SAVE_KEYS.guide]: "{}" })).flow.classLocked(), true);
  const storage = memory();
  const old = createGame(5);
  old.allies.push({ ...fromAscii(["####", "#@M#", "####"]).allies[0], id: 900, role: "support" });
  createRunSave(true, storage).save(old, []);
  const { flow, saved } = open(storage);
  assert.deepEqual([flow.classLocked(), saved?.classLocked, saved?.allies.map((a) => a.role), saved?.allyPick ?? null], [false, undefined, ["support"], null]);
  assert.ok(!flow.done().includes("fullParty"), "実績は別に判定する");
});

test("ロック中は、ふつうの敵なら必ず申し出る。断ったあと・仲間が倒れたあとも。ぬし・色違い・中ボスは今の確率のまま", () => {
  const roll = (/** @type {number} */ seed, /** @type {boolean} */ locked, /** @type {object} */ extra, allies = 0) => {
    const s = fromAscii(["#######", "#@m.MU#", "#######"]);
    s.allies = s.allies.slice(0, allies);
    if (locked) s.classLocked = true;
    const rng = createRng(seed);
    rollRecruit(s, rng, { ...s.monsters[0], ...extra });
    return { offered: s.offer !== null, rng: rng.getState(), s };
  };
  let missed = 0;
  for (let seed = 1; seed <= 60; seed++) {
    for (const allies of [0, 1, 2]) assert.ok(roll(seed, true, {}, allies).offered, `シード ${seed}・仲間 ${allies} 体`);
    const { s } = roll(seed, true, {}, 2);
    const declined = reduce(s, { type: "recruit", accept: false });
    assert.equal(declined.offer, null);
    hurtParty(declined, declined.allies[0], 9999);
    rollRecruit(declined, createRng(seed), declined.monsters[0]);
    assert.ok(declined.offer, "断り、仲間が倒れたあと");
    for (const extra of [{ nushi: true, title: 0 }, { shiny: true }, { home: { x: 2, y: 1 } }]) {
      const on = roll(seed, true, extra), off = roll(seed, false, extra);
      assert.deepEqual([on.offered, on.rng], [off.offered, off.rng], JSON.stringify(extra));
      if (!on.offered) missed += 1;
    }
  }
  assert.ok(missed > 0);
  assert.ok(Array.from({ length: 60 }, (_, i) => roll(i + 1, false, {}).offered).includes(false), "解放後は今の確率");
});

test("ロック中によみがえっても尋ねず、よみがえって 3 体そろえば解放する。同じ手で 1 体倒れても残りは選べる", () => {
  const s = lockClasses(fromAscii(["########", "#@M....#", "#......#", "########"]));
  const lost = fromAscii(["#####", "#@KU#", "#####"]).allies.map((a, i) => ({ ...a, id: 200 + i }));
  assert.ok(bringBack(s, lost[0], 0.5));
  assert.deepEqual([s.classLocked, s.allyPick ?? null], [true, null]);
  assert.ok(bringBack(s, lost[1], 0.5));
  assert.equal(s.classLocked, undefined);
  hurtParty(s, s.allies[0], 9999);
  const next = reduce({ ...s, allyPick: s.classQueue?.[0] ?? null, classQueue: s.classQueue?.slice(1) }, { type: "allyPick", index: 0 });
  assert.equal(next.allies[0].role, "tank");
});

test("中ボスに飲まれた仲間: 戻って 3 体そろえば解放し、飲まれている間に解放されていれば戻ってから選ぶ", () => {
  const swallow = () => {
    const s = lockClasses(fromAscii(["########", "#@mMUK.#", "#......#", "########"]));
    const [ally] = s.allies.splice(0, 1);
    s.monsters[0].swallowed = { ally, turns: 1 };
    return { s, id: ally.id };
  };
  const { s } = swallow();
  spitOut(s, s.monsters[0]);
  assert.deepEqual([s.classLocked, s.allyPick?.kind, s.classQueue?.length], [undefined, "class", 2]);
  const { s: base, id } = swallow();
  let t = reduce({ ...base, nextId: 50, offer: { ...offer("hibachi"), x: 5, y: 2 } }, { type: "recruit", accept: true });
  for (let i = 0; i < 3; i++) t = reduce(t, { type: "allyPick", index: 0 });
  assert.equal(t.allyPick, null);
  spitOut(t, t.monsters[0]);
  assert.equal(t.allyPick?.who, id);
});

test("ストックからの出発: ロック中は選ばずに出発し、解放後は選ぶ。ダンジョンを選んでもロックは続く", () => {
  const entry = { id: 1, species: "mokori", ivs: IVS, shiny: false, name: "モコリ" };
  for (const locked of [true, false]) {
    const store = createExpeditionStore(memory());
    store.save({ stock: [entry], clears: [], nextId: 2 });
    /** @type {GameState | null} */
    let started = null;
    const flow = createExpeditionFlow({ store, state: () => createGame(1), redraw() {}, enabled: true, classLocked: () => locked });
    flow.beforeNew((prepare) => { started = prepare?.(locked ? lockClasses(createGame(1)) : createGame(1)) ?? null; return started !== null; });
    flow.pickDeparture(1);
    assert.equal(flow.view().panel?.kind, locked ? "departure" : "class");
    if (!locked) flow.depart("tank");
    flow.depart();
    const [ally] = /** @type {GameState} */ (/** @type {unknown} */ (started)).allies;
    assert.equal(ally.role, locked ? undefined : "tank");
  }
  assert.equal(intoDungeon(lockClasses(createGame(1)), "hard").classLocked, true);
  assert.equal(intoDungeon(createGame(1), "hard").classLocked, undefined);
});

test("達成のログ・バナーに、クラスの解放と称号が出る", () => {
  const a = ACHIEVEMENTS.find((x) => x.id === "fullParty");
  const row = cheerRow("fullParty");
  for (const text of [a?.log, `${row?.reward}${row?.title?.title}`]) {
    assert.match(text ?? "", /クラスが解放された/u);
    assert.match(text ?? "", /小さな隊長/u);
  }
});
