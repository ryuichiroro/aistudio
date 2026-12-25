// 仲間の技の選択と入れ替え（GD 157・241 章）: 主人公と同じ 2 行の形。押した結果は番号キーと同じで、主人公の好相性の札は出さない。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { reduce } from "../src/core/reduce.js";
import { forgetAt } from "../src/core/skills.js";
import { CLASS_TEXT } from "../src/data/classes.js";
import { SKILL_BRIEFS } from "../src/data/pick-text.js";
import { skillById } from "../src/data/skills.js";
import { createLearnDialog } from "../src/ui/learn.js";
import { ButtonEl, installDom, removeDom, seen } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

const slots = (/** @type {string[]} */ ids) => ids.map((id) => ({ id, cd: 0 }));

/** 窓を開く。主人公は、仲間の候補と好相性になる技を持つ @param {(s: any) => void} set */
function open(set) {
  const s = fromAscii(["#####", "#@K.#", "#####"]);
  s.player.skills = slots(["rockbreak", "legsweep", "venomstab"]);
  set(s);
  /** @type {(number | null)[]} */
  const answers = [];
  const tips = /** @type {string[]} */ ([]);
  const dialog = createLearnDialog({ onLearn: (i) => { answers.push(i); } }, /** @type {any} */ ({ hide() {}, attach: (/** @type {any} */ _, /** @type {() => string} */ text) => { tips.push(seen(text())); } }));
  dialog.update(s, false);
  const root = /** @type {any} */ (dialog.element);
  const buttons = /** @type {any[]} */ (root.all().filter((/** @type {any} */ e) => e instanceof ButtonEl));
  return { s, root, answers, tips, choices: buttons.filter((b) => b.dataset.pick === "skill"), others: buttons.filter((b) => b.dataset.pick !== "skill") };
}

test("技の選択: 押した番目と「どちらも覚えない」が、番号キーと Esc と同じ答えになる", () => {
  const options = ["shell", "vines"];
  const { s, root, answers, tips, choices, others } = open((g) => { g.allyPick = { who: g.allies[0].id, kind: "skill", options }; });
  assert.equal(choices.length, options.length);
  choices.forEach((b) => b.click());
  assert.equal(others.length, 1);
  assert.ok(others[0].textContent.includes(CLASS_TEXT.skip));
  others[0].click();
  assert.deepEqual(answers, [0, 1, null]);
  options.forEach((id, i) => {
    assert.ok(reduce(s, { type: "allyPick", index: i }).allies[0].skills.some((k) => k.id === id), id);
    assert.ok(seen(choices[i].textContent).includes(SKILL_BRIEFS[id] ?? skillById(id).desc), "短い文がなければ説明文");
    assert.ok(tips[i].includes(skillById(id).desc), "全文");
  });
  assert.equal(SKILL_BRIEFS.vines, undefined, "短い文のない技を含む");
  assert.ok(![seen(root.textContent), ...tips].some((t) => t.includes("好相性")));
});

test("技の入れ替え: 忘れられない技は並ばず、押した枠は番号キーと同じ。好相性の札は出ない", () => {
  const { s, root, answers, tips, choices, others } = open((g) => {
    g.allies[0].skills = slots(["stepslash", "vines", "rally", "venom"]);
    g.skillOffer = { who: g.allies[0].id, skill: "shell" };
  });
  assert.equal(choices.length, 3);
  assert.ok(!seen(root.textContent).includes(skillById("stepslash").name));
  choices.forEach((b) => b.click());
  assert.deepEqual(answers, [0, 1, 2].map((i) => forgetAt(s, i)));
  assert.deepEqual(answers, [1, 2, 3]);
  const next = reduce(s, { type: "learn", forget: answers[0] });
  assert.deepEqual(next.allies[0].skills.map((k) => k.id), ["stepslash", "shell", "rally", "venom"]);
  others[0].click();
  assert.equal(answers.at(-1), null);
  assert.equal(tips.length, 4, "新しい技も全文を読める");
  assert.ok(![seen(root.textContent), ...tips].some((t) => t.includes("好相性")));
});
