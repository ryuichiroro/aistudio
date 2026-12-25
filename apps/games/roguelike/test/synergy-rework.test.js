// つながりの弱かった技とパッシブ 5 つの改修（GD 264 章）: かすみの会心・癒やしの高ぶり・清めの風・早い治り・勝ちどき。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { allyAttack, damageEnemy, enemyAttack, playerAttack } from "../src/core/actions.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { critChance, partyDamage, wardsAilments } from "../src/core/gear-effects.js";
import { offerWeight, pairsFor } from "../src/core/hero-synergy.js";
import { useItem } from "../src/core/items.js";
import { harvest } from "../src/core/passive-effects.js";
import { isSavedGame } from "../src/core/save.js";
import { tickStatus } from "../src/core/skills.js";
import { afflict } from "../src/core/skill-strike.js";
import { useSkill } from "../src/core/skill-ai.js";
import { tickArts } from "../src/core/hero-arts.js";
import { LUCK } from "../src/data/rules.js";
import { EFFECTS } from "../src/data/effects.js";
import { HERO_SYNERGY } from "../src/data/hero-synergy.js";
import { itemById } from "../src/data/items.js";
import { PASSIVE_BRIEFS, SKILL_BRIEFS } from "../src/data/pick-text.js";
import { passiveById } from "../src/data/passives.js";
import { SKILL_RULES, skillById } from "../src/data/skills.js";
import { effectBriefs, effectLines, unitEffects } from "../src/ui/effects.js";
import { passiveRows } from "../src/ui/sheet-text.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 主人公の右に敵、左に仲間 @param {string[]} [skills] @param {string[]} [passives] */
function field(skills = [], passives = []) {
  const s = fromAscii(["#######", "#M@m..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  s.player.level = 20;
  s.player.hp = playerPower(s).hp;
  s.player.skills = skills.map((id) => ({ id, cd: 0 }));
  s.player.passives = passives;
  s.monsters[0].hp = 9999;
  return s;
}
/** @param {number} a @param {number} b @param {string} [why] */
const near = (a, b, why = "") => assert.ok(Math.abs(a - b) < 1e-9, `${why} ${a} ≠ ${b}`);
const copy = (/** @type {GameState} */ s) => /** @type {GameState} */ (JSON.parse(JSON.stringify(s)));
/** 聞かれた確率を順に覚える乱数。どれも当たらない（命中だけ当てる） @returns {{ asked: number[], rng: any }} */
function asking() {
  const asked = /** @type {number[]} */ ([]);
  const base = createRng(1);
  return { asked, rng: { ...base, float: () => 0.5, int: (/** @type {number} */ a) => a, chance: (/** @type {number} */ p) => { asked.push(p); return p > 0.8; } } };
}
/** 0 番目の技を、当たる（hit）か外れる乱数で使う @param {GameState} s @param {boolean} hit */
function useAt(s, hit) {
  for (let seed = 1; seed < 400; seed++) {
    const next = reduce({ ...s, rngState: seed }, { type: "skill", slot: 0, dir: "e" });
    const e = next.events.find((o) => o.kind === "attack" && o.attacker === "player");
    if (e?.kind === "attack" && e.hit === hit) return next;
  }
  throw new Error("見つからない");
}

test("かすみの敵にだけ、主人公と仲間の会心率が +15%。上限と、ステータスの会心率は変わらない", () => {
  const s = field();
  const [m] = s.monsters;
  const [a] = s.allies;
  const base = [s.player, a].map((u) => critChance(s, u));
  [s.player, a].forEach((u, i) => near(critChance(s, u, m), base[i], "かすみなし"));
  m.ail.haze = 3;
  [s.player, a].forEach((u, i) => near(critChance(s, u, m), base[i] + 0.15, "かすみ"));
  [s.player, a].forEach((u, i) => near(critChance(s, u), base[i], "ステータス"));
  s.player.passives = Array(5).fill("fortune");
  s.player.luckUp = 200;
  assert.ok(critChance(s, s.player, m) <= LUCK.critMax);
  s.player.ail.haze = 3;
  m.nushi = true;
  near(critChance(s, m, s.player), critChance(s, m), "敵の攻撃");
});

test("かすみの会心は、主人公と仲間の通常の攻撃と技の両方で働き、敵の攻撃では働かない", () => {
  /** 会心の判定で聞かれた確率 @param {number} haze @param {(s: GameState, rng: any) => void} act @param {(s: GameState) => object} who */
  const crits = (haze, act, who) => {
    const s = field();
    if (haze) s.monsters[0].ail.haze = haze;
    const { asked, rng } = asking();
    act(s, rng);
    const want = critChance(s, /** @type {any} */ (who(s)), s.monsters[0]);
    return asked.some((p) => Math.abs(p - want) < 1e-9) ? want : null;
  };
  const strike = skillById("rockbreak");
  /** @type {[string, (s: GameState, rng: any) => void, (s: GameState) => object][]} */
  const cases = [
    ["主人公の攻撃", (s, rng) => playerAttack(s, rng, 0), (s) => s.player],
    ["仲間の攻撃", (s, rng) => { s.allies[0].x = 4; allyAttack(s, rng, s.allies[0], 0); }, (s) => s.allies[0]],
    ["主人公の技", (s, rng) => { s.player.skills = [{ id: "rockbreak", cd: 0 }]; useSkill(s, rng, s.player, { slot: 0, targets: [s.monsters[0]] }, false); }, (s) => s.player],
    ["仲間の技", (s, rng) => { s.allies[0].skills = [{ id: "rockbreak", cd: 0 }]; useSkill(s, rng, s.allies[0], { slot: 0, targets: [s.monsters[0]] }, false); }, (s) => s.allies[0]],
  ];
  for (const [name, act, who] of cases) near(/** @type {number} */ (crits(3, act, who)), /** @type {number} */ (crits(0, act, who) ?? critChance(field(), /** @type {any} */ (who(field())))) + SKILL_RULES.hazeCrit, name);
  const s = field();
  s.player.ail.haze = 3;
  s.monsters[0].nushi = true;
  const [clear, hazy] = [0, 3].map((haze) => {
    const t = copy(s);
    if (haze) t.player.ail.haze = haze; else delete t.player.ail.haze;
    const { asked, rng } = asking();
    enemyAttack(t, rng, t.monsters[0], t.player);
    return asked;
  });
  assert.deepEqual(hazy, clear, "敵の会心は変わらない");
  assert.ok(partyDamage(s, asking().rng, s.player, s.monsters[0], 10, strike) >= 10);
});

test("かすみの札: 敵の説明にだけ「会心を受けやすい」が出る", () => {
  const s = field();
  for (const u of [s.player, s.allies[0], s.monsters[0]]) u.ail.haze = 3;
  const has = (/** @type {any} */ u) => [effectBriefs(s, u), effectLines(s, u)].map((l) => l.join().includes("会心を受けやすい"));
  assert.deepEqual([has(s.player), has(s.allies[0]), has(s.monsters[0])], [[false, false], [false, false], [true, true]]);
  assert.ok(effectLines(s, s.monsters[0]).join().includes("+15%"));
});

test("好相性: 幸運と霞斬り、早い治りと回復の技、癒やしの高ぶりは命すすりだけでも候補に出る", () => {
  const hero = (/** @type {string[]} */ skills) => ({ skills: skills.map((id) => ({ id, cd: 0 })), passives: [] });
  assert.deepEqual(pairsFor(hero(["mistcut"]), "fortune"), ["霞斬り"]);
  assert.deepEqual(pairsFor(hero(["soothe", "kinship", "purebreeze", "leechfang"]), "recovery"), ["いやしの息", "絆の灯", "清めの風"], "吸収は早い治りの対象外");
  assert.equal(offerWeight(hero([]), "recovery"), 1);
  assert.equal(offerWeight(hero([]), "fervor"), 0);
  assert.ok(offerWeight(hero(["leechfang"]), "fervor") > 0);
});

test("癒やしの高ぶり: 命すすりを当てると次の攻撃の技に乗り、自分には乗らない。外れたら付かない", () => {
  const s = field(["leechfang", "rockbreak"], ["fervor"]);
  const hit = useAt(s, true);
  assert.equal(s.player.hp, playerPower(s).hp, "HP が満タン");
  assert.equal(hit.player.flow?.fervor, true);
  const missed = useAt(s, false);
  assert.ok(!missed.player.flow?.fervor);
  const damage = (/** @type {GameState} */ t, /** @type {number} */ slot) => {
    const e = reduce(t, { type: "skill", slot, dir: "e" }).events.find((o) => o.kind === "attack" && o.attacker === "player");
    return e?.kind === "attack" ? e.damage : 0;
  };
  const plain = { ...copy(s), player: { ...copy(s).player, passives: [] } };
  for (let seed = 1; seed < 20; seed++) {
    assert.equal(damage({ ...s, rngState: seed }, 0), damage({ ...plain, rngState: seed }, 0), "付けた分は自分に乗らない");
    const next = { ...hit, rngState: seed, allies: [], monsters: hit.monsters.map((m) => ({ ...m, ail: { ...m.ail } })) };
    const off = { ...next, player: { ...next.player, passives: [] } };
    const [up, base] = [damage(next, 1), damage(off, 1)];
    if (base > 0) assert.ok(up / base > 1.3 && up / base < 1.5, `${up} / ${base}`);
  }
  const twice = useAt({ ...hit, player: { ...hit.player, skills: [{ id: "leechfang", cd: 0 }] } }, true);
  assert.equal(twice.player.flow?.fervor, true, "前の分を使い、新しく付く");
  assert.ok(!useAt({ ...hit, player: { ...hit.player, skills: [{ id: "leechfang", cd: 0 }] } }, false).player.flow?.fervor, "外れても前の分は使い切る");
});

test("高ぶりの札: パッシブがあり、付いている間だけ。2 個なら +80%", () => {
  const chip = (/** @type {string[]} */ passives, fervor = true) => {
    const s = field([], passives);
    s.player.flow = { id: "soothe", turn: 0, ...(fervor ? { fervor } : {}) };
    return unitEffects(s, s.player).find((e) => e.id === "fervor");
  };
  assert.equal(chip([]), undefined);
  assert.equal(chip(["fervor"], false), undefined);
  assert.deepEqual([chip(["fervor"])?.amount, chip(["fervor"])?.turns], [0.4, null]);
  assert.ok(EFFECTS.fervor.brief(/** @type {any} */ (chip(["fervor", "fervor"])).amount, 0).includes("+80%"));
});

test("清めの風: 使ったターンのあと 5 ターン、主人公と仲間がどの状態異常にもかからない。かけ直すと 5 に戻る", () => {
  let s = field(["purebreeze"]);
  s.monsters = [];
  s = reduce(s, { type: "skill", slot: 0 });
  const foe = field().monsters[0];
  /** 全部の状態異常をかけてみて、かかった者の数 @param {GameState} t */
  const caught = (t) => [t.player, t.allies[0]].filter((u, i) => {
    const d = copy(t);
    d.monsters = [foe];
    const unit = [d.player, d.allies[0]][i];
    for (const [id, ail] of /** @type {const} */ ([["venom", "poison"], ["drowse", "sleep"], ["vines", "bind"], ["mistcut", "haze"], ["firering", "burn"], ["drowse", "enchant"]])) afflict(d, foe, unit, ail, skillById(id));
    return Object.values(unit.ail).some((n) => Array.isArray(n) || n > 0);
  }).length;
  for (let left = 5; left > 0; left--) {
    assert.deepEqual([s.player.ward, s.allies[0].ward], [left, left]);
    assert.equal(unitEffects(s, s.allies[0]).find((e) => e.id === "ward")?.turns, left);
    assert.equal(caught(s), 0, `残り ${left}`);
    if (left === 3) assert.equal(reduce({ ...s, player: { ...s.player, skills: [{ id: "purebreeze", cd: 0 }] } }, { type: "skill", slot: 0 }).player.ward, 5);
    s = reduce(s, { type: "wait" });
  }
  assert.deepEqual([s.player.ward, s.allies[0].ward, wardsAilments(s.player)], [undefined, undefined, false]);
  assert.equal(caught(s), 2, "切れたらかかる");
  const t = field();
  t.player.ward = 1;
  tickStatus(t);
  assert.ok(!("ward" in t.player) && !("ward" in t.allies[0]), "持っていない者には何も付かない");
});

test("早い治り: 0・1・2 個で、回復の技とアイテムが 1・1.15・1.3 倍。薬師の指輪とは掛け算", () => {
  /** @param {number} n @param {(s: GameState) => GameState | void} act @param {(s: GameState) => void} [set] 主人公と仲間の回復量 */
  const gains = (n, act, set) => {
    const s = field([], Array(n).fill("recovery"));
    s.player.level = 30;
    s.allies[0].level = 30;
    set?.(s);
    s.player.hp = 1;
    s.allies[0].hp = 1;
    const t = act(s) ?? s;
    return [t.player.hp - 1, t.allies[0].hp - 1];
  };
  const max = () => { const s = field(); s.player.level = 30; s.allies[0].level = 30; return [playerPower(s).hp, allyPower(s.allies[0]).hp]; };
  const [hero, mate] = max();
  const up = (/** @type {number} */ base, /** @type {number} */ n) => Math.floor(base * [1, 1.15, 1.3][n] + 1e-9);
  const skill = (/** @type {string} */ id, /** @type {any} */ friend) => (/** @type {GameState} */ s) => {
    s.monsters = [];
    s.player.skills = [{ id, cd: 0 }];
    const events = reduce(s, { type: "skill", slot: 0, ...(friend === undefined ? {} : { target: friend === "ally" ? s.allies[0].id : friend }) }).events;
    const got = (/** @type {any} */ who) => { const e = events.find((o) => o.kind === "heal" && o.unit === who); return e?.kind === "heal" ? e.amount : 0; };
    s.player.hp = 1 + got("player");
    s.allies[0].hp = 1 + got(s.allies[0].id);
  };
  const use = (/** @type {string} */ id, /** @type {"player" | "ally"} */ who = "player") => (/** @type {GameState} */ s) => { s.inventory = [id]; delete s.counts; useItem(s, createRng(1), 0, undefined, who === "ally" ? s.allies[0].id : "player"); };
  const ring = (/** @type {GameState} */ s) => { s.player.equipment.accessory = "healring"; };
  for (const n of [0, 1, 2]) {
    assert.equal(gains(n, skill("soothe"))[0], up(hero * 0.35, n));
    assert.equal(gains(n, skill("soothe", "ally"))[1], up(mate * 0.35, n), "仲間に使った分");
    assert.deepEqual(gains(n, skill("kinship")), [up(hero * 0.2, n), up(mate * 0.2, n)]);
    assert.deepEqual(gains(n, skill("purebreeze")), [up(hero * 0.1, n), up(mate * 0.1, n)]);
    assert.deepEqual(gains(n, (s) => { s.breath = { turns: 1, rate: 0.2 }; tickArts(s); }), [up(hero * 0.2, n), up(mate * 0.2, n)], "若葉の息吹");
    assert.equal(gains(n, use("herb"))[0], up(30, n));
    assert.equal(gains(n, use("herb", "ally"))[1], Math.min(mate - 1, up(30, n)));
    assert.equal(gains(n, use("herb"), ring)[0], up(45, n), "薬師の指輪");
    // 対象外
    assert.equal(gains(n, use("honeycake"))[0], itemById("honeycake").amount, "食べ物");
    assert.equal(gains(n, (s) => { s.allies[0].skills = [{ id: "soothe", cd: 0 }]; useSkill(s, createRng(1), s.allies[0], { slot: 0, targets: [s.player] }, false); })[0], Math.floor(hero * 0.35), "仲間の技");
    const drained = (/** @type {string[]} */ passives) => { const s = field(["leechfang"], passives); s.allies = []; s.player.hp = 1; const e = useAt(s, true).events.find((o) => o.kind === "heal"); return e?.kind === "heal" ? e.amount : 0; };
    assert.equal(drained(Array(n).fill("recovery")), drained([]), "命すすり");
  }
  const s = field([], ["recovery"]);
  s.breath = { turns: 2, rate: 0.2 };
  near(unitEffects(s, s.player).find((e) => e.id === "breath")?.amount ?? 0, 0.23, "札の数字も合わせる");
});

test("勝ちどき: 主人公が倒すと 5%、仲間が倒すと 2.5%。二重に回復せず、倒れているときは回復しない", () => {
  /** @param {number} n @param {"player" | "ally"} who @param {number} [hp] */
  const gain = (n, who, hp = 1) => {
    const s = field([], Array(n).fill("harvest"));
    s.player.level = 30;
    s.player.hp = hp;
    const before = s.allies[0].hp = 1;
    harvest(s, who === "player" ? s.player : s.allies[0]);
    assert.equal(s.allies[0].hp, before, "仲間は回復しない");
    assert.ok(s.events.filter((e) => e.kind === "heal").length <= 1);
    return s.player.hp - hp;
  };
  const max = (() => { const s = field(); s.player.level = 30; return playerPower(s).hp; })();
  assert.deepEqual([gain(0, "player"), gain(0, "ally")], [0, 0]);
  assert.deepEqual([gain(1, "player"), gain(2, "player")], [Math.floor(max * 0.05), Math.floor(max * 0.1)]);
  assert.deepEqual([gain(1, "ally"), gain(2, "ally")], [Math.floor(max * 0.025), Math.floor(max * 0.05)]);
  assert.equal(gain(2, "ally", 0), 0);
  const s = field([], ["harvest"]);
  s.player.hp = 1;
  s.allies[0].equipment.armor = "dawnmail";
  const { special, amount } = itemById("dawnmail");
  assert.equal(special, "killHeal");
  s.allies[0].hp = 1;
  s.monsters[0].hp = 1;
  damageEnemy(s, createRng(1), s.monsters[0], 5, s.allies[0]);
  const heals = s.events.filter((e) => e.kind === "heal");
  assert.deepEqual(heals.map((e) => (e.kind === "heal" ? e.unit : 0)), [s.allies[0].id, "player"], "暁の聖鎧は着けた者だけ");
  assert.ok(amount > 0 && s.player.hp > 1);
});

test("説明の数字は、効き目の数値と同じ", () => {
  const pct = (/** @type {number} */ n) => `${Math.round(n * 1000) / 10}%`;
  for (const id of ["recovery", "harvest"]) {
    const p = passiveById(id);
    for (const text of [p.desc, PASSIVE_BRIEFS[id]]) for (const n of [p.amount, p.side ?? 0]) assert.ok(text.includes(pct(n)), `${id}: ${text}`);
    for (const n of [1, 2]) for (const v of [p.amount, p.side ?? 0]) assert.ok(passiveRows(Array(n).fill(id))[0].total.includes(pct(v * n)), id);
  }
  assert.ok(passiveById("fervor").desc.includes(pct(passiveById("fervor").amount)) && passiveById("fervor").desc.includes(skillById("leechfang").name));
  assert.ok(HERO_SYNERGY.mistcut.note?.includes(pct(SKILL_RULES.hazeCrit)));
  const wind = skillById("purebreeze");
  for (const text of [wind.desc, SKILL_BRIEFS.purebreeze]) assert.ok(text.includes(`${wind.ward} ターン`));
  assert.ok(wind.desc.includes(pct(wind.power ?? 0)));
});

test("途中セーブ: 前の形も読め、清めと高ぶりが付いていても続きが同じになる", () => {
  const s = field(["rockbreak", "purebreeze"], ["fervor", "harvest", "recovery"]);
  assert.ok(isSavedGame(copy(s)), "項目のない前の形");
  s.player.flow = { id: "leechfang", turn: s.turn, fervor: true };
  s.player.ward = 3;
  s.allies[0].ward = 3;
  let [a, b] = [s, copy(s)];
  assert.ok(isSavedGame(b));
  for (const action of /** @type {import("../src/core/reduce.js").Action[]} */ ([{ type: "skill", slot: 0, dir: "e" }, { type: "wait" }, { type: "skill", slot: 1 }, { type: "wait" }])) {
    a = reduce(a, action);
    b = reduce(copy(b), action);
    assert.deepEqual(copy(b), copy(a));
  }
  const bad = copy(s);
  /** @type {any} */ (bad.player).ward = "3";
  assert.ok(!isSavedGame(bad));
});
