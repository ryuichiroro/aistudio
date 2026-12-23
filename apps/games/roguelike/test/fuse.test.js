// 強化合成（GD 176 章）
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { defaultPlan, fusedAlly, fuseGain, fuseSkills } from "../src/core/fuse.js";
import { monsterStats } from "../src/core/monster.js";
import { slotSkill } from "../src/core/skills.js";
import { bringBack } from "../src/core/revive.js";
import { isSavedGame } from "../src/core/save.js";
import { copyState } from "../src/core/copy.js";
import { createCommands } from "../src/input/commands.js";
import { NUSHI_SKILLS } from "../src/data/nushi.js";
import { skillById } from "../src/data/skills.js";
import { FUSE } from "../src/data/fuse.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { speciesById } from "../src/data/monsters.js";
import { emptyDex, updateDex } from "../src/core/dex.js";
import { rankOf } from "../src/core/stats.js";
import { hasAura } from "../src/ui/rank-aura.js";
import { STAT_KEYS } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

const NONE = { iv: null, skill: null, forget: null };
/** モコリ（獣）・ツノウサ（獣）・カラトゲ（虫）を連れた状態 */
function party() {
  const s = fromAscii(["#######", "#@MUK.#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }], level: 10, ivs: 3 });
  for (const a of s.allies) a.skills = [{ id: "pounce", cd: 0 }];
  return s;
}
/** 虫の申し出 @param {Partial<import("../src/core/allies.js").Offer>} [part] */
function withOffer(part = {}) {
  const s = party();
  s.offer = { species: "karatoge", level: 5, ivs: { hp: 1, atk: 15, def: 4, spd: 1, luk: 1 }, shiny: false, x: 5, y: 1, skills: [{ id: "venom", cd: 0 }], ...part };
  return s;
}

test("申し出の個体を合成すると 1 ターン使って合成値・個体値・スキルが上がり、申し出は片付く", () => {
  const s = withOffer(), [base] = s.allies;
  const next = reduce(s, { type: "fuse", base: base.id, material: "offer", plan: { iv: "atk", skill: "venom", forget: null } });
  const a = next.allies[0];
  assert.deepEqual([a.fuse, a.ivs.atk, a.ivs.def, a.skills.map((k) => k.id), next.offer, next.turn, next.allies.length], [1, 15, 3, ["pounce", "venom"], null, 1, 3]);
  assert.equal(s.allies[0].fuse, undefined, "入力の state は変えない");
  for (const k of STAT_KEYS) assert.ok(monsterStats(a)[k] >= monsterStats(base)[k], k);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(next))));
});

test("仲間どうしの合成は素材がいなくなり、装備は持ち物へ。同じ系統は多く上がり、上限で止まる", () => {
  const s = party(), [beast, same, bug] = s.allies;
  same.equipment.weapon = "club";
  assert.deepEqual([fuseGain(beast, same), fuseGain(beast, bug), fuseGain({ ...beast, fuse: FUSE.max - 1 }, same), fuseGain({ ...beast, fuse: FUSE.max }, same)], [2, 1, 1, 0]);
  const next = reduce(s, { type: "fuse", base: beast.id, material: same.id, plan: NONE });
  assert.deepEqual([next.allies.map((a) => a.id), next.inventory, next.allies[0].fuse, next.graves?.length ?? 0], [[beast.id, bug.id], ["club"], 2, 0]);
  beast.fuse = FUSE.max;
  assert.equal(reduce(s, { type: "fuse", base: beast.id, material: same.id, plan: NONE }), s, "上限なら何も起きない");
});

test("素材の合成値も加わる（上限まで）", () => {
  const [beast, same, bug] = party().allies;
  assert.equal(FUSE.max, 99);
  assert.equal(fusedAlly({ ...beast, fuse: 3 }, { ...bug, fuse: 10 }, NONE).fuse, 14);
  assert.equal(fusedAlly({ ...beast, fuse: 3 }, { ...same, fuse: 10 }, NONE).fuse, 15);
  assert.equal(fusedAlly({ ...beast, fuse: 95 }, { ...bug, fuse: 10 }, NONE).fuse, FUSE.max);
});

test("ボス・ぬし・S ランク・色違いを素材にすると +2（重ねても同じ）。同じ系統なら +3", () => {
  const [beast, same, bug] = party().allies, top = { hp: 15, atk: 15, def: 15, spd: 15, luk: 15 };
  const rare = [{ ...bug, shiny: true }, { ...bug, nushi: true }, { ...bug, ivs: top }, { ...bug, species: UNIQUE_MIDBOSSES.filter((u) => speciesById(u.species).lineage !== "beast")[0].species }, { ...bug, shiny: true, nushi: true, ivs: top }];
  assert.deepEqual(rare.map((m) => fuseGain(beast, m)), rare.map(() => 2));
  assert.equal(fuseGain(beast, { ...same, shiny: true }), 3);
  assert.equal(fuseGain({ ...beast, shiny: true }, bug), 1, "強くする側が珍しくても変わらない");
});

test("同じ技は重ねて威力が上がる（2 段階まで）。威力のない技は重ねられず、ぬしの特技は受け継げない", () => {
  const [base, mate] = party().allies;
  const once = fusedAlly(base, mate, { ...NONE, skill: "pounce" }), twice = fusedAlly(once, mate, { ...NONE, skill: "pounce" });
  const power = skillById("pounce").power ?? 0;
  assert.deepEqual([once.skills.length, slotSkill(twice.skills[0]).power], [1, power * (1 + FUSE.skillRate * 2)]);
  assert.deepEqual([fuseSkills(once, mate), fuseSkills(twice, mate)], [[{ id: "pounce", up: true }], []]);
  const plain = "drowse";
  assert.equal(skillById(plain).power, undefined);
  assert.deepEqual(fuseSkills({ ...base, skills: [{ id: plain, cd: 0 }] }, { ...mate, skills: [{ id: plain, cd: 0 }, { id: Object.values(NUSHI_SKILLS)[0], cd: 0 }] }), []);
});

test("枠がいっぱいなら、忘れるスキルを選ばないと合成できない", () => {
  const s = withOffer(), [base] = s.allies;
  base.skills = ["pounce", "drowse", "whirl", "rally"].map((id) => ({ id, cd: 0 }));
  const go = (/** @type {number | null} */ forget) => reduce(s, { type: "fuse", base: base.id, material: "offer", plan: { iv: null, skill: "venom", forget } });
  assert.equal(go(null), s);
  assert.equal(go(9), s);
  assert.deepEqual(go(1).allies[0].skills.map((k) => k.id), ["pounce", "venom", "whirl", "rally"]);
  assert.equal(defaultPlan(base, { ...base, id: 99, skills: [{ id: "venom", cd: 0 }] }).skill, null, "はじめは何も忘れない");
});

test("できない組み合わせは無視する。申し出の間は申し出だけが素材。眠っていればターンだけ過ぎる", () => {
  const s = withOffer(), [a, b] = s.allies;
  assert.equal(reduce(s, { type: "fuse", base: a.id, material: b.id, plan: NONE }), s);
  assert.equal(reduce(s, { type: "fuse", base: a.id, material: "offer", plan: { ...NONE, iv: "hp" } }), s, "低い個体値は受け継げない");
  const p = party();
  assert.equal(reduce(p, { type: "fuse", base: p.allies[0].id, material: p.allies[0].id, plan: NONE }), p);
  assert.equal(reduce(p, { type: "fuse", base: p.allies[0].id, material: "offer", plan: NONE }), p);
  s.player.ail.sleep = 2;
  const slept = reduce(s, { type: "fuse", base: a.id, material: "offer", plan: NONE });
  assert.deepEqual([slept.turn, slept.allies[0].fuse, slept.offer !== null], [1, undefined, true]);
});

test("倒れてよみがえっても、合成値と強めた技は残る", () => {
  const s = copyState(party()), old = { ...s.allies[0], fuse: 3, skills: [{ id: "pounce", cd: 2, plus: 1 }] };
  s.allies = [];
  const back = bringBack(s, old, 1);
  assert.deepEqual([back?.fuse, back?.skills], [3, [{ id: "pounce", cd: 0, plus: 1 }]]);
});

test("画面: 申し出から相手を選び、決めると合成する。Esc は 1 つ前に戻る", () => {
  const s = withOffer();
  const view = /** @type {any} */ ({ started: true, sheet: null, compare: null, equipPick: null, givePick: null, fuse: null });
  /** @type {any[]} */
  const sent = [];
  const c = createCommands({ state: () => s, view, dispatch: (a) => sent.push(a), redraw() {}, closeMenus() {} });
  c.handleUi({ type: "askFuse" });
  c.chooseGive(0);
  assert.deepEqual([view.fuse.base, view.fuse.material, view.fuse.plan], [s.allies[0].id, "offer", { iv: "atk", skill: "venom", forget: null }]);
  c.handleUi({ type: "back" });
  assert.deepEqual(view.fuse, { base: null, material: "offer", plan: null });
  c.chooseGive(1);
  c.handleUi({ type: "fuseApply" });
  assert.deepEqual([view.fuse, sent.length, sent[0].type, sent[0].base], [null, 1, "fuse", s.allies[1].id]);
  c.handleUi({ type: "askFuse" });
  c.handleUi({ type: "back" });
  assert.equal(c.overlayOpen(), false);
});

/** 育てた仲間がいて満員で、申し出が来ている */
function crowded() {
  const s = withOffer({ species: "karatoge", skills: ["venom", "pounce"].map((id) => ({ id, cd: 0 })) });
  Object.assign(s.allies[0], { fuse: 10, ivs: { ...s.allies[0].ivs, def: 15 }, skills: [{ id: "pounce", cd: 3, plus: 1 }, { id: "drowse", cd: 0 }] });
  return s;
}

test("入れ替え: 別れる仲間が素材になり、合成値・個体値・スキルを新しい仲間が受け継ぐ。ターンは使わない（GD 177 章）", () => {
  const s = crowded(), [old] = s.allies;
  const next = reduce(s, { type: "recruit", accept: true, replace: old.id, plan: { iv: "def", skill: "drowse", forget: null } });
  const fresh = next.allies[0];
  assert.ok(fresh);
  assert.deepEqual([next.allies.length, fresh.species, fresh.fuse, fresh.ivs.def, fresh.ivs.atk, next.turn, next.offer], [3, "karatoge", 11, 15, 15, 0, null]);
  assert.deepEqual(fresh.skills.map((k) => k.id), ["venom", "pounce", "drowse"], "選び直しの整理のあとで受け継ぐので消えない");
  assert.equal(fresh.joinedIvs?.def, 4, "ストックに残るのは合成前の個体値");
  assert.equal(fresh.hp, monsterStats(fresh).hp);
  assert.equal(reduce(s, { type: "recruit", accept: true, replace: old.id }).allies[0]?.fuse, 11, "何も選ばなくても合成値は引き継ぐ");
  assert.equal(reduce(s, { type: "recruit", accept: true, replace: old.id, plan: { iv: "atk", skill: null, forget: null } }), s, "低い個体値は受け継げない");
});

test("画面: 入れ替えで素材を選ぶと受け継ぐものを選び、決めると迎える。Esc は比較へ戻る", () => {
  const s = crowded();
  const view = /** @type {any} */ ({ started: true, sheet: null, compare: null, equipPick: null, givePick: null, fuse: null });
  /** @type {any[]} */
  const sent = [];
  const c = createCommands({ state: () => s, view, dispatch: (a) => sent.push(a), redraw() {}, closeMenus() {}, guard: { open() {}, ready: () => true } });
  c.offerPick.choose("replace");
  c.handleUi({ type: "pick", id: s.allies[0].id });
  assert.deepEqual([view.fuse.base, view.fuse.material, view.fuse.plan.iv], ["offer", s.allies[0].id, "def"]);
  c.handleUi({ type: "back" });
  assert.deepEqual([view.fuse, view.compare], [null, { open: true }]);
  c.handleUi({ type: "pick", id: s.allies[0].id });
  c.handleUi({ type: "fuseApply" });
  assert.deepEqual([view.fuse, view.compare, sent.length, sent[0].type, sent[0].replace], [null, null, 1, "recruit", s.allies[0].id]);
  assert.equal(reduce(s, sent[0]).allies[0]?.fuse, 11);
});

test("合成で個体値が全部最大になると SS ランク。オーラと素材の価値は S と同じで、図鑑の最高ランクにも残る（GD 178 章）", () => {
  const s = withOffer(), [base] = s.allies;
  base.ivs = { hp: 15, atk: 14, def: 15, spd: 15, luk: 15 };
  assert.equal(rankOf(base.ivs), "S");
  const next = reduce(s, { type: "fuse", base: base.id, material: "offer", plan: { iv: "atk", skill: null, forget: null } });
  const a = next.allies[0];
  assert.equal(rankOf(a.ivs), "SS");
  assert.ok(hasAura(a));
  assert.equal(fuseGain(s.allies[2], { ...a, fuse: 0 }), 2);
  const dex = updateDex(emptyDex(), s, next);
  assert.deepEqual([dex.species.mokori.bestRank, dex.species.mokori.recruited.normal], ["SS", 0], "仲間にした数は増えない");
});
