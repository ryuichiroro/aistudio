// おすすめのクラス（GD 232 章）: 目安の種、全種・全技・全特性、個体での違い、素材を選ぶ画面とクラスを選ぶ画面の一致、ロック中。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { classAdvice, offerAdvice, skillEffects } from "../src/core/class-advice.js";
import { uniformIvs } from "../src/core/stats.js";
import { BOSS_ALLY_SPECIES } from "../src/data/boss-allies.js";
import { ADVICE_TEXT, EFFECT_POINTS, REASON_TEXT, TALENT_POINTS } from "../src/data/class-advice.js";
import { CLASSES, RECOMMEND_BADGE } from "../src/data/classes.js";
import { CARD_TEXT } from "../src/data/monster-card.js";
import { SPECIES } from "../src/data/monsters.js";
import { SKILLS } from "../src/data/skills.js";
import { TALENTS } from "../src/data/talents.js";
import { pickRows } from "../src/ui/learn.js";
import { createOverlay } from "../src/ui/overlay.js";
import { installDom, removeDom, seen } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const slots = (/** @type {string[]} */ ids) => ids.map((id) => ({ id, cd: 0 }));
const plain = (/** @type {string} */ species, /** @type {Partial<import("../src/core/stats.js").Stats>} */ ivs = {}, /** @type {string[]} */ skills = []) =>
  classAdvice({ species, ivs: { ...uniformIvs(7.5), ...ivs }, skills: slots(skills) });
const tooltip = /** @type {any} */ ({ attach() {}, hide() {} });

/** 満員の隊に、申し出が来たところ @param {string} species @param {string[]} skills @returns {GameState} */
function offered(species, skills) {
  const s = fromAscii(["#######", "#@MUK.#", "#.....#", "#######"], { level: 5, ivs: 8 });
  s.nextId = 200;
  s.offer = /** @type {any} */ ({ species, level: 5, ivs: uniformIvs(8), shiny: false, x: 5, y: 2, skills: slots(skills) });
  return s;
}

test("目安の種は、決めたとおりのおすすめになる", () => {
  /** @type {Record<string, string[]>} */
  const goals = {
    hotarubina: ["support"], yoroiwani: ["tank"], karatoge: ["tank"], tochirisu: ["attacker"], kenookami: ["attacker"],
    naoshigani: ["support", "tank"], karayoroi: ["attacker", "tank"], konpeigoro: [], tsuzurabake: [],
  };
  for (const [species, classes] of Object.entries(goals)) assert.deepEqual(plain(species).classes.toSorted(), classes, species);
});

test("全種で結果が出る。2 つなら別々のクラス、理由は 1 つか 2 つで重ならない", () => {
  const ids = CLASSES.map((c) => c.id);
  for (const { id } of [...SPECIES, ...BOSS_ALLY_SPECIES]) {
    const { classes, balanced, best, reasons } = plain(id);
    assert.ok(classes.length <= 2 && new Set(classes).size === classes.length && classes.every((c) => ids.includes(c)), id);
    assert.equal(balanced, classes.length === 0, id);
    assert.ok(balanced ? ids.includes(best) : classes[0] === best, id);
    assert.ok(reasons.length >= 1 && reasons.length <= 2 && new Set(reasons).size === reasons.length && reasons.every((r) => REASON_TEXT[r]), id);
    if (balanced) assert.deepEqual(reasons, ["balanced"], id);
  }
});

test("全特性と全スキルに点の分け方がある", () => {
  assert.deepEqual(Object.keys(TALENT_POINTS).sort(), Object.keys(TALENTS).sort());
  for (const skill of SKILLS) {
    const effects = skillEffects(skill);
    assert.ok(effects.length > 0 && effects.every((e) => EFFECT_POINTS[e]), skill.id);
    if (!["summon", "dash", "swap", "incite"].includes(skill.kind)) assert.ok(!effects.includes("move"), `${skill.id}: 当てはまる効果がない`);
  }
  const of = (/** @type {string} */ id) => skillEffects(/** @type {any} */ (SKILLS.find((s) => s.id === id)));
  assert.deepEqual([of("shell"), of("silverward"), of("rally"), of("nightdance")], [["guardSelf"], ["guardParty"], ["cheer"], ["cheer"]], "同じ buff でも効果で分ける");
  assert.deepEqual([of("vinepull"), of("rootdrain"), of("vines"), of("venom")], [["attack", "pull"], ["attack", "drain"], ["ail", "bind"], ["ail"]]);
});

test("同じ種でも、個体値か持っている技が大きく違えば変わる", () => {
  const sturdy = plain("karayoroi", { hp: 15, def: 15, atk: 0, spd: 0 });
  const sharp = plain("karayoroi", { hp: 0, def: 0, atk: 15, spd: 15 });
  assert.deepEqual([sturdy.classes, sharp.classes], [["tank"], ["attacker"]]);
  assert.notDeepEqual(plain("konpeigoro", {}, ["soothe", "rally"]).classes, plain("konpeigoro", {}, ["rockbreak", "whirl"]).classes);
});

test("Lv・クラス・装備・一時的な強化・合成値では変わらない", () => {
  const ally = fromAscii(["#####", "#@K.#", "#####"], { ivs: 8 }).allies[0];
  const before = classAdvice(ally);
  const changed = { ...ally, level: 30, hp: 1, role: /** @type {const} */ ("attacker"), fuse: 20, shiny: true, buff: /** @type {any} */ ({ atk: 2, def: 1, turns: 3 }), equipment: { ...ally.equipment, weapon: "sword" } };
  assert.deepEqual(classAdvice(/** @type {any} */ (changed)), before);
});

test("技が 3 つある申し出: 何も受け継がなければ、素材を選ぶ画面とクラスを選ぶ画面で同じ結果。申し出の技は変えない", () => {
  let trimmed = 0;
  for (const [species, skills] of /** @type {[string, string[]][]} */ ([["konpeigoro", ["soothe", "rally", "bodyslam"]], ["naoshigani", ["repair", "shell", "overload"]], ["sunamori", ["rockbreak", "shell", "tremor"]]])) {
    const s = offered(species, skills);
    const before = offerAdvice(s);
    assert.deepEqual(s.offer?.skills, slots(skills), "申し出の技はそのまま");
    const joined = reduce(s, { type: "recruit", accept: true, replace: s.allies[0].id });
    const ally = joined.allies.find((a) => a.id === joined.allyPick?.who);
    assert.ok(ally && joined.allyPick?.kind === "class" && ally.species === species);
    if (ally.skills.length < skills.length) trimmed += 1;
    assert.deepEqual(classAdvice(ally), before, species);
  }
  assert.ok(trimmed > 0, "外れる技のある例を含む");
});

test("素材を選ぶ画面: ロック中は出ず、解放後は新しい仲間のカードにだけ、おすすめと理由が出る", () => {
  installDom();
  try {
    const view = /** @type {any} */ ({ started: true, sheet: null, compare: { open: true }, equipPick: null, givePick: null, fuse: null });
    const show = (/** @type {GameState} */ s) => {
      const overlay = createOverlay(() => {}, tooltip);
      overlay.update(s, view);
      return seen(overlay.element.textContent);
    };
    const s = offered("naoshigani", ["repair"]);
    const open = show(s);
    assert.ok(open.includes(CARD_TEXT.giveUp));
    assert.equal(open.split("おすすめ").length, 2, "1 か所だけ");
    assert.ok(open.includes(seen(ADVICE_TEXT.recommend(CLASSES.filter((c) => c.id === "support")))) && open.includes(seen(ADVICE_TEXT.reasons(offerAdvice(s)?.reasons ?? []))), open);
    const locked = { ...s, classLocked: true };
    assert.equal(offerAdvice(locked), null);
    assert.ok(show(locked).includes(CARD_TEXT.giveUp) && !show(locked).includes("おすすめ"));
    assert.ok(show(offered("konpeigoro", [])).includes("おすすめ: バランス型どのクラスでも活躍できる"));
  } finally { removeDom(); }
});

test("クラスを選ぶ画面: 札はおすすめの数だけ。バランス型は札がなく、理由の行が出る", () => {
  installDom();
  try {
    for (const [species, count] of /** @type {[string, number][]} */ ([["karatoge", 1], ["naoshigani", 2], ["konpeigoro", 0]])) {
      const ally = { ...fromAscii(["#####", "#@K.#", "#####"], { ivs: 8 }).allies[0], species };
      const { classes, balanced, reasons } = classAdvice(ally);
      assert.equal(classes.length, count, species);
      const rows = pickRows({ allies: [ally], allyPick: null }, { kind: "class", who: ally.id }, () => {}, tooltip);
      const grid = rows[rows.length - 1];
      assert.deepEqual(CLASSES.filter((_, i) => grid.children[i].textContent?.includes(RECOMMEND_BADGE.text)).map((c) => c.id).sort(), classes.toSorted(), species);
      assert.equal(rows[rows.length - 2].textContent, ADVICE_TEXT.line(balanced, ADVICE_TEXT.reasons(reasons)));
    }
  } finally { removeDom(); }
});
