// 身につけるものを選ぶ画面の 2 行の選択肢と、残っている能力ポイントの光（GD 241 章）。
import assert from "node:assert/strict";
import { after, afterEach, before, mock, test } from "node:test";
import { createTooltip } from "@kit/tooltip";
import { createGame } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { POINTS_GLOW } from "../src/data/board-view.js";
import { FIRST_SKILL } from "../src/data/first-skill.js";
import { HERO_SYNERGY } from "../src/data/hero-synergy.js";
import { PASSIVES } from "../src/data/passives.js";
import { BRIEF_MAX, PASSIVE_BRIEFS, SKILL_BRIEFS } from "../src/data/pick-text.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { HERO_ONLY_SKILLS } from "../src/data/heroes.js";
import { createGlow } from "../src/ui/glow.js";
import { createPickCard, pickModel } from "../src/ui/pick-card.js";
import { gainParts, skillFacts } from "../src/ui/play-text.js";
import { createStatusBar } from "../src/ui/status-bar.js";
import { El, installDom, removeDom } from "./fake-dom.js";

before(installDom);
after(removeDom);
afterEach(() => mock.timers.reset());

const LEARN = [...HERO_SKILLS.learn.map((s) => s.id), ...HERO_ONLY_SKILLS.map((s) => s.id)];
/** 全角 1・半角 0.5 で数えた長さ @param {string} text */
const width = (text) => [...text].reduce((sum, c) => sum + (c.charCodeAt(0) < 128 ? 0.5 : 1), 0);
/** @param {string[]} skills @param {string[]} [passives] */
const hero = (skills, passives = []) => ({ skills: skills.map((id) => ({ id, cd: 0 })), passives });
const skill = (/** @type {string} */ id) => ({ kind: /** @type {const} */ ("skill"), id });
const passive = (/** @type {string} */ id) => ({ kind: /** @type {const} */ ("passive"), id });

test("短い文: 主人公が覚える技と全パッシブに 1 文ずつあり、長さの上限を超えない。余りもない", () => {
  assert.deepEqual(Object.keys(SKILL_BRIEFS).sort(), [...LEARN].sort());
  assert.deepEqual(Object.keys(PASSIVE_BRIEFS).sort(), PASSIVES.map((p) => p.id).sort());
  for (const [id, text] of [...Object.entries(SKILL_BRIEFS), ...Object.entries(PASSIVE_BRIEFS)]) {
    assert.ok(width(text) <= BRIEF_MAX, `${id}: ${width(text)}`);
    assert.doesNotMatch(text, /。|\n/, `${id} は 1 文`);
  }
});

test("短い文の数字は、全文の数字と食い違わない", () => {
  const numbers = (/** @type {string} */ text) => text.match(/\d+(?:\.\d+)?/g) ?? [];
  const pairs = [...LEARN.map((id) => ({ id, brief: SKILL_BRIEFS[id], desc: skillById(id).desc })), ...PASSIVES.map((p) => ({ id: p.id, brief: PASSIVE_BRIEFS[p.id], desc: p.desc }))];
  for (const { id, brief, desc } of pairs) for (const n of numbers(brief)) assert.ok(numbers(desc).includes(n), `${id}: ${n}`);
});

test("札: 威力は攻撃の技だけ、待ちはどの技にも、パッシブは重ねた数", () => {
  assert.deepEqual(pickModel(hero([]), skill("rockbreak")).tags, ["威力 ×1.6", "待ち 4"]);
  for (const id of ["shell", "glare", "kinship", "rally", "soothe", "bulwark", "purebreeze"]) assert.deepEqual(pickModel(hero([]), skill(id)).tags, [`待ち ${skillById(id).cooldown}`], id);
  assert.deepEqual(pickModel(hero([]), passive("might")).tags, ["0/3"]);
  assert.deepEqual(pickModel(hero([], ["might", "guard", "might"]), passive("might")).tags, ["2/3"]);
  assert.deepEqual([pickModel(hero([]), skill("shell")).label, pickModel(hero([]), passive("might")).label], ["スキル", "パッシブ"]);
  assert.equal(pickModel(hero([]), skill("whirl"), "周りをまとめて攻撃").label, "周りをまとめて攻撃");
  assert.ok(FIRST_SKILL.roles.every((r) => r.skills.every((id) => SKILL_BRIEFS[id])));
});

test("好相性: 相手を持っているときだけ出す", () => {
  assert.deepEqual(pickModel(hero([]), skill("shell")).pairs, []);
  assert.deepEqual(pickModel(hero(["whirl"]), skill("shell")).pairs, []);
  assert.deepEqual(pickModel(hero(["rockbreak"], ["bastion"]), skill("shell")).pairs, ["岩くだき", "攻防一体"]);
  const texts = (/** @type {any} */ el) => el.all().map((/** @type {El} */ e) => e.textContent);
  assert.ok(!texts(createPickCard(pickModel(hero([]), skill("shell")), { index: 0, onPick() {} })).some((/** @type {string} */ t) => t.includes("好相性")));
  assert.ok(texts(createPickCard(pickModel(hero(["rockbreak"]), skill("shell")), { index: 0, onPick() {} })).includes("◎ 岩くだきと好相性"));
});

test("詳しい説明: 全文・範囲・威力・クールタイム・相性・重ねた数・好相性の相手がすべてある", () => {
  for (const id of LEARN) {
    const m = pickModel(hero(["rockbreak", "legsweep", "venomstab", "shell"].filter((s) => s !== id)), skill(id));
    for (const l of [skillById(id).name, ...skillFacts(id, true).lines, HERO_SYNERGY[id]?.note ?? "", ...m.pairs]) assert.ok(m.detail.includes(l), `${id}: ${l}`);
  }
  for (const p of PASSIVES) {
    const m = pickModel(hero(LEARN, [p.id]), passive(p.id));
    for (const l of [p.name, p.desc, `今 1 / 最大 ${p.max} 回`, ...m.pairs]) assert.ok(m.detail.includes(l), `${p.id}: ${l}`);
  }
});

test("選択肢: 長押しでは選ばず説明だけを出し、短く押すと 1 回だけ選ぶ", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const tip = Object.assign(new El(), { style: /** @type {any} */ ({ getPropertyValue: () => "" }) });
  const doc = { createElement: () => tip, body: new El(), documentElement: { clientWidth: 390, clientHeight: 844 }, addEventListener() {} };
  const tooltip = createTooltip({ document: /** @type {any} */ (doc) });
  let picked = 0;
  const el = /** @type {any} */ (createPickCard(pickModel(hero([]), skill("legsweep")), { index: 0, onPick: () => { picked++; }, tooltip }));
  /** 登録した順に呼ぶ（古い Safari と同じ、いちばん厳しい順） @param {string} type */
  const fire = (type) => {
    let stopped = false;
    const event = { pointerType: "touch", clientX: 0, clientY: 0, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped = true; } };
    for (const run of el.handlers[type] ?? []) if (!stopped) run(event);
  };
  const press = (/** @type {number} */ ms) => { fire("pointerdown"); mock.timers.tick(ms); fire("pointerup"); fire("click"); };
  press(600);
  assert.equal(picked, 0);
  assert.match(tip.textContent.replace(/[\u200b\u2060]/g, "").replaceAll("\u00a0", " "), /足払い[^]*クールタイム: 8 ターン/);
  press(80);
  assert.equal(picked, 1);
});

test("上がった能力: 増えた分だけを短い名前で並べる", () => {
  const stats = [{ label: "最大 HP", before: 40, after: 44 }, { label: "攻撃", before: 9, after: 11 }, { label: "防御", before: 5, after: 5 }];
  assert.deepEqual(gainParts(stats), [{ label: "HP", gain: "+4" }, { label: "攻撃", gain: "+2" }]);
});

test("能力ポイントの光: 残りが 1 以上のときだけ光り、0 で消える。途中セーブの再開でも光る", () => {
  mock.timers.enable({ apis: ["setInterval"] });
  const s = createGame(1);
  s.player.level = 3;
  s.player.allot = { atk: 1 };
  const saved = JSON.parse(JSON.stringify(s));
  assert.ok(isSavedGame(saved));
  const bar = createStatusBar(() => {}, () => null);
  const points = /** @type {any} */ (bar.element).all().find((/** @type {El} */ e) => e.dataset.status === "points");
  const lit = () => points.style.textShadow === POINTS_GLOW.badge.high.textShadow;
  bar.update(saved);
  assert.deepEqual([lit(), points.textContent], [true, "＋1"]);
  bar.update({ ...saved, player: { ...saved.player, allot: { atk: 2 } } });
  assert.deepEqual([lit(), points.textContent, points.style.display], [false, "", "none"]);
  bar.update({ ...saved, player: { ...saved.player, level: 4, allot: { atk: 2 } } });
  assert.equal(lit(), true);
});

test("光: 描き直しでも作り直しでも、動きは時刻の続きから。動きを減らす設定では動かさない", () => {
  /** @type {any[]} */
  const made = [];
  const make = () => Object.assign(new El(), { animate: () => { const a = { startTime: null, cancel() {} }; made.push(a); return a; } });
  const g = /** @type {any} */ (globalThis);
  const reduced = g.matchMedia;
  const still = createGlow(/** @type {any} */ (make()), POINTS_GLOW.button);
  still(true);
  assert.equal(made.length, 0);
  g.matchMedia = () => ({ matches: false });
  try {
    const glow = createGlow(/** @type {any} */ (make()), POINTS_GLOW.button);
    glow(true);
    glow(true);
    createGlow(/** @type {any} */ (make()), POINTS_GLOW.button)(true);
    assert.deepEqual(made.map((a) => a.startTime), [0, 0]);
  } finally { g.matchMedia = reduced; }
});
