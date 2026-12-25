// 特殊個体のぬし（GD 277 章）: 巣窟の中ボスだけがなること、倍率、本気の予告、仲間・ストック・保存に残るもの。
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "@kit/rng";
import { nushiJoined } from "../src/core/achievements.js";
import { allyFromOffer, rollRecruit } from "../src/core/allies.js";
import { cellsOf } from "../src/core/body.js";
import { updateDex, emptyDex, formOf } from "../src/core/dex.js";
import { eliteTurn } from "../src/core/elite-fury.js";
import { eliteSlots, makeElite } from "../src/core/elite.js";
import { clearEntry, emptyExpeditions, isExpeditions, recordClear, registerStock, startWithStock } from "../src/core/expeditions.js";
import { finalParty } from "../src/core/final-party.js";
import { setupMidBoss } from "../src/core/midboss-guard.js";
import { createMidBoss, monsterName, monsterStats } from "../src/core/monster.js";
import { nextNotice } from "../src/core/nushi-notice.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { DUNGEONS } from "../src/data/dungeons.js";
import { ELITE, ELITES, ELITE_TEXT } from "../src/data/elites.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";
import { SKILLS, skillById } from "../src/data/skills.js";
import { SKILL_ELEMENTS } from "../src/data/skill-fx.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { monsterLook } from "../src/ui/nushi-look.js";
import { noticeView } from "../src/ui/nushi-notice.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/monster.js").Monster} Monster */

const KINDS = UNIQUE_MIDBOSSES.map((u) => u.species);
const EMPTY = ["###############", ...Array.from({ length: 9 }, () => "#.............#"), "###############"];

/** 特殊個体が中央、主人公がその隣。HP は半分より少し下 @param {string} species @param {{ x?: number, y?: number, hp?: number }} [options] */
function scene(species, { x, y = 5, hp = 0.5 } = {}) {
  const s = fromAscii(EMPTY.map((r, i) => (i === 1 ? "#@............#" : r)), { rooms: [{ x: 1, y: 1, w: 13, h: 9 }] });
  const m = createMidBoss(createRng(3), { id: 50, species, floor: 3, x: 6, y: 5, dungeon: "nushiDen" });
  s.monsters = [m];
  s.nextId = 60;
  m.alert = 0;
  setupMidBoss(s, m);
  delete m.disguised;
  delete m.under;
  s.monsters = [m]; // 影は別に見る
  m.hp = Math.floor(monsterStats(m).hp * hp);
  if (species === "wakaremochi") m.split = true; // 分かれたあと
  Object.assign(s.player, { x: x ?? Math.min(...cellsOf(m).map((c) => c.x)) - 1, y, level: 8, hp: 9999 });
  return { s, m };
}
/** 1 ターン進めて、本気の番だけを呼ぶ @param {GameState} s @param {Monster} m @param {number} [seed] */
const act = (s, m, seed = 1) => { s.turn += 1; s.events = []; return eliteTurn(s, createRng(seed), m); };
/** @param {GameState} s */
const casts = (s) => s.events.flatMap((e) => (e.kind === "skill" ? [e.skill] : []));

test("巣窟の中ボスは必ず特殊個体で、通常と強敵では一度もならない。ふつうのぬしの印は付かない", () => {
  let met = 0;
  for (let seed = 1; seed <= 30; seed++) for (let startFloor = 1; startFloor < FLOORS.last; startFloor++) for (const { id } of DUNGEONS) {
    for (const m of createGame(seed, { dungeon: id, startFloor }).monsters) {
      if (m.shade) continue; // 影は、もとの体の写し
      assert.equal(m.elite === true, id === "nushiDen" && m.home !== null, `${id} ${m.species}`);
      if (!m.elite) continue;
      met++;
      assert.ok(!m.nushi && m.title === undefined);
    }
  }
  assert.ok(met > 30 * (FLOORS.last - 1) - 1);
});

test("能力は HP 1.5 倍、攻撃と防御 1.2 倍で、ぬしの倍率とは重ならない。速さと運は変わらない", () => {
  assert.deepEqual([ELITE.hpRate, ELITE.power, ELITE.furyAt], [1.5, 1.2, 0.5]);
  for (const species of KINDS) for (const floor of [1, 4]) {
    const spec = { id: 1, species, floor, x: 0, y: 0 };
    const [plain, strong] = [createMidBoss(createRng(9), { ...spec, dungeon: "hard" }), createMidBoss(createRng(9), { ...spec, dungeon: "nushiDen" })];
    const [a, b] = [monsterStats(plain), monsterStats(strong)];
    for (const [key, rate] of /** @type {const} */ ([["hp", ELITE.hpRate], ["atk", ELITE.power], ["def", ELITE.power]])) {
      assert.ok(Math.abs(b[key] - a[key] * rate) <= Math.max(1.1, a[key] * 0.02), `${species} ${key} ${a[key]} → ${b[key]}`); // 端数の分だけずれる
    }
    assert.deepEqual([b.spd, b.luk, strong.scale, strong.hp], [a.spd, a.luk, plain.scale, b.hp]);
  }
});

test("中ボス全種に、二つ名・色・強化技がそろう。強化技はもとの技の 1 か所だけがちがう", () => {
  assert.deepEqual(Object.keys(ELITES).sort(), [...KINDS].sort());
  assert.equal(new Set(Object.values(ELITES).map((e) => e.title)).size, KINDS.length);
  for (const [species, e] of Object.entries(ELITES)) {
    assert.match(e.title, /のぬし$/u);
    assert.equal(monsterName({ species, shiny: false, elite: true }), `${e.title} ${speciesById(species).name}`);
    const [base, strong] = [skillById(e.from), skillById(e.id)];
    const differs = Object.keys({ ...base, ...strong }).filter((k) => JSON.stringify(/** @type {any} */ (base)[k]) !== JSON.stringify(/** @type {any} */ (strong)[k]) && !["id", "name", "desc", "forAlly"].includes(k));
    assert.equal(differs.length, 1, `${species}: ${differs}`);
    assert.equal(SKILL_ELEMENTS[e.id], SKILL_ELEMENTS[e.from]);
    const { palette, shinyPalette } = MONSTER_SPRITES[species];
    for (const [dot, color] of Object.entries(e.colors)) assert.ok(palette[dot] && palette[dot] !== color && shinyPalette[dot] !== color, `${species} ${dot}`);
    const look = monsterLook({ species, elite: true });
    assert.notDeepEqual(look.palette, monsterLook({ species }).palette);
    assert.equal(look.palette.k, palette.k, "輪郭はそのまま");
    assert.equal(look.palette, monsterLook({ species, elite: true }).palette, "毎回作り直さない");
  }
  assert.ok(SKILLS.length === new Set(SKILLS.map((s) => s.id)).size);
});

for (const species of KINDS) {
  const own = ELITES[species];
  test(`本気（${own.name}）: 半分以下で 1 回だけ予告し、次のターンに出る。範囲の外なら当たらない`, () => {
    const healthy = scene(species, { hp: 0.55 });
    assert.equal(act(healthy.s, healthy.m), false, "半分より多い間は使わない");
    for (const flee of [true, false]) {
      const { s, m } = scene(species);
      assert.deepEqual(m.skills.map((k) => k.id), [own.from], "ふだんはもとの技");
      assert.equal(act(s, m), true);
      assert.deepEqual(casts(s), [], "予告のターンは打たない");
      const cells = m.omen?.cells ?? [];
      assert.ok(cells.some((c) => c.x === s.player.x && c.y === s.player.y));
      assert.ok(s.events.some((e) => e.kind === "omen"));
      assert.equal(eliteTurn(s, createRng(1), m), true, "速い中ボスの 2 回目の番でも、同じターンには打たない");
      assert.deepEqual(casts(s), []);
      if (flee) { // 1 歩で出られる
        const out = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: s.player.x + dx, y: s.player.y + dy }))).find((p) => s.map.tiles[p.y * s.map.width + p.x] !== s.map.tiles[0] && !cells.some((c) => c.x === p.x && c.y === p.y) && !cellsOf(m).some((c) => c.x === p.x && c.y === p.y));
        assert.ok(out);
        Object.assign(s.player, out);
      }
      const before = JSON.stringify(s.player);
      act(s, m);
      assert.deepEqual(casts(s), [own.id]);
      const touched = JSON.stringify(s.player) !== before || s.events.some((e) => e.kind === "attack" && e.target === "player");
      assert.equal(touched, !flee);
      assert.equal(m.omen, undefined);
      assert.deepEqual(m.skills.map((k) => k.id), [own.from]);
      for (let i = 0; i < 5; i++) assert.equal(act(s, m), false, "2 回目はない");
    }
  });
}

test("本気は、眠り・ひるみで消えたら使い切り。よけられない間は予告しない", () => {
  const { s, m } = scene("ashimoguri");
  s.player.ail.bind = 2;
  assert.equal(act(s, m), false);
  s.player.ail.bind = 0;
  assert.equal(act(s, m), true);
  m.ail.sleep = 1;
  let next = reduce(s, { type: "wait" });
  assert.equal(next.monsters[0].omen, undefined);
  for (let i = 0; i < 12; i++) {
    next = reduce(next, { type: "wait" });
    next.player.hp = 9999;
    assert.ok(!casts(next).includes(ELITES.ashimoguri.id));
  }
});

test("実際のターンでも 1 回だけで、必ず予告の次のターンに出る。分かれた片割れと影は使わない", () => {
  for (const species of KINDS) {
    let { s } = scene(species);
    if (species === "wakaremochi") delete s.monsters[0].split;
    if (species === "futatsukage") setupMidBoss(s, s.monsters[0]);
    let told = -1, omens = 0, used = 0;
    for (let i = 0; i < 60; i++) {
      s = reduce(s, { type: "wait" });
      s.player.hp = 9999;
      s.player.satiety = 100;
      for (const m of s.monsters) m.hp = Math.min(m.hp, monsterStats(m).hp * 0.4);
      if (casts(s).includes(ELITES[species].id)) { used++; assert.equal(s.turn, told + 1, species); }
      if (s.log.some((l) => l.includes("本気になった"))) { omens++; told = s.turn; s.log = []; }
    }
    assert.ok(omens === 1 && used === 1, `${species}: 予告 ${omens}・技 ${used}`);
  }
});

test("仲間にすると、色・二つ名・強化技が残って倍率は外れ、ぬし 1 体に数える。保存・ストック・最終パーティーでも同じ", () => {
  for (const species of KINDS) {
    const own = ELITES[species];
    const s = fromAscii(["#######", "#@....#", "#.....#", "#######"]);
    const m = createMidBoss(createRng(5), { id: 9, species, floor: 1, x: 4, y: 1, dungeon: "nushiDen" });
    for (let seed = 1; !s.offer && seed < 200; seed++) rollRecruit(s, createRng(seed), m);
    assert.ok(s.offer?.elite && !s.offer.nushi);
    const joined = reduce(s, { type: "recruit", accept: true });
    const ally = joined.allies[0];
    assert.equal(nushiJoined(joined.events), 1);
    assert.equal(monsterName(ally), `${own.title} ${speciesById(species).name}`);
    assert.ok(ally.skills.some((k) => k.id === own.id) && !ally.skills.some((k) => k.id === own.from));
    const plain = allyFromOffer(joined, { ...s.offer, elite: undefined });
    assert.deepEqual(monsterStats(ally), monsterStats(plain), "能力はふつうの中ボスの仲間と同じ");
    assert.equal(formOf(ally), "nushi");
    const back = JSON.parse(JSON.stringify({ ...createGame(1), allies: joined.allies }));
    assert.ok(isSavedGame(back));
    assert.deepEqual(back.allies, joined.allies);
    assert.equal(finalParty(joined).allies[0].elite, true);

    const cleared = /** @type {GameState} */ ({ ...joined, status: "cleared", adventureId: "run-1" });
    const data = registerStock(recordClear(emptyExpeditions(), /** @type {any} */ (clearEntry(cleared, 1, 1))), cleared, ally.id);
    assert.ok(isExpeditions(JSON.parse(JSON.stringify(data))));
    assert.equal(data.stock[0]?.elite, true);
    const taken = startWithStock(createGame(2), JSON.parse(JSON.stringify(data)).stock[0], "tank").allies[0];
    assert.equal(monsterName(taken), monsterName(ally));
    assert.ok(taken.skills.some((k) => k.id === own.id) && !taken.skills.some((k) => k.id === own.from));
    assert.deepEqual([taken.power, taken.hpRate, taken.elite], [plain.power, plain.hpRate, true]);
  }
});

test("印のない古いセーブとストックは、そのまま読める。印の形が違うものは読まない", () => {
  const s = createGame(1);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))) && !JSON.stringify(s).includes("elite"));
  assert.ok(!isSavedGame({ ...s, monsters: [{ ...s.monsters[0], elite: 1 }] }));
  const entry = { id: 1, species: "ashimoguri", ivs: { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 }, shiny: false, name: "アシモグリ" };
  const old = { ...emptyExpeditions(), stock: [entry], nextId: 2 };
  assert.ok(isExpeditions(old));
  assert.ok(!isExpeditions({ ...old, stock: [{ ...entry, elite: 1 }] }));
  const ally = startWithStock(createGame(2), entry, "tank").allies[0];
  assert.ok(!ally.elite && ally.skills.some((k) => k.id === "dustup"));
  assert.deepEqual(eliteSlots({ species: "ashimoguri" }, [{ id: "dustup", cd: 0 }]), [{ id: "dustup", cd: 0 }]);
});

test("出会ったときの窓は 1 回だけ。離れている間の気配は出さず、化けている間も出さない", () => {
  let { s, m } = scene("ashimoguri", { x: 5 });
  s = { ...s, levelChoice: null };
  assert.equal(nextNotice(s)?.kind, "meet");
  const view = noticeView(s, /** @type {any} */ (nextNotice(s)));
  assert.ok(view.title === ELITE_TEXT.meet && view.lines[0].startsWith("土煙のぬし"));
  s = reduce(s, { type: "nushiTold" });
  assert.equal(nextNotice(s), null);
  delete s.monsters[0].told;
  s.monsters[0].disguised = true;
  assert.equal(nextNotice(s), null);
  const far = createGame(1, { dungeon: "nushiDen" });
  far.levelChoice = null;
  far.monsters = far.monsters.filter((o) => o.home);
  assert.equal(nextNotice(far), null);
  assert.ok(m.elite && far.monsters.some((o) => o.elite));
});

test("図鑑では、特殊個体を見ると『ぬし』の姿になる", () => {
  const { s } = scene("ashimoguri");
  const dex = updateDex(emptyDex(), s, s);
  assert.ok(dex.species.ashimoguri.seen.nushi > 0 && dex.species.ashimoguri.seen.normal === 0);
  const mob = /** @type {Monster} */ ({ ...s.monsters[0], species: "mokori", elite: undefined });
  makeElite(mob);
  assert.equal(mob.elite, undefined, "表にない種族はならない");
});
