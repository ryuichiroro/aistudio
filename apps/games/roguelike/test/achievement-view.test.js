// 実績画面（GD 239・259 章）: 並び順、続きものの組、まだのもののごほうびを明かさないこと、短い条件と効果、ON / OFF の保存。配置とキー操作はブラウザで確かめる。
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { departSlots, isPassive, stockLevel, withPerks } from "../src/core/achievements.js";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE, ACHIEVEMENT_TEXT as T } from "../src/data/achievements.js";
import { GIFT_COLORS } from "../src/data/achievement-look.js";
import { ACHIEVEMENT_CHAINS as CHAINS, CHAIN_TEXT } from "../src/data/achievement-chains.js";
import { dungeonById } from "../src/data/dungeons.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { achievementCount, achievementGroups, passiveRows } from "../src/ui/achievements.js";
import { createAchievementView } from "../src/ui/achievement-view.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

const ALL = ACHIEVEMENTS.map((a) => a.id);
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };

/** 保存つきの実績画面。押すと保存して描き直す @param {readonly string[]} done */
function screen(done) {
  const data = new Map([[ACHIEVEMENT_STORE.key, JSON.stringify({ v: ACHIEVEMENT_STORE.version, data: { done } })]]);
  const storage = { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
  const open = () => createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
  const flow = open();
  const view = createAchievementView({ onToggle: (id) => { flow.toggle(id); draw(); }, onTitles() {}, select() {} });
  const draw = () => view.update({ done: flow.done(), off: flow.off(), titles: flow.titles() });
  draw();
  const root = /** @type {El} */ (/** @type {unknown} */ (view.element));
  return { view, flow, open, root, find: (/** @type {(el: El) => boolean} */ test) => root.all().filter(test) };
}
/** 達成済みの id をそのまま渡した一覧（保存を読むと、前の段が補われることがあるため） @param {readonly string[]} done @returns {El} */
function listOf(done) {
  const { view, flow, root } = screen([]);
  view.update({ done, off: [], titles: flow.titles() });
  return root;
}
/** 折り返しの印を除いた文字 @param {El} el */
const textOf = (el) => el.textContent.replace(/[\u200b\u2060]/g, "").replaceAll("\u00a0", " ");
/** 一覧の行を、続きものは段に分けて 1 件ずつにする @param {readonly string[]} done */
const steps = (done) => achievementGroups(done).flatMap((g) => g.rows).flatMap((r) => r.steps ?? [r]);
/** 続きものの行と、置かれた側（達成済みか） @param {string} id @param {readonly string[]} done */
function chainOf(id, done) {
  for (const g of achievementGroups(done)) for (const r of g.rows) if (r.id === id && r.steps) return { side: g.done, got: r.got, all: r.steps.length, brief: r.brief, steps: r.steps.map((s) => s.done) };
  throw new Error(id);
}
const headings = (/** @type {El} */ root) => root.all().filter((el) => /** @type {any} */ (el).className === "ach-heading ach-heading-name").map(textOf);

test("まだのものが先、達成済みがあとに、定義の順で並ぶ", () => {
  const done = ["bossMonsters1", "epicItem", "firstRecruit"]; // 達成した順は、並びに関係しない
  const groups = achievementGroups(done);
  assert.deepEqual(groups.map((g) => [g.done, g.title]), [[false, `あと ${ALL.length - 3} つ`], [true, "達成済み"]]);
  assert.deepEqual(groups[0].rows.map((r) => r.id), ["chain-party", "chain-dungeon", "chain-support", "chain-fuse", "chain-shiny", "chain-nushi", "chain-lord", "chain-hit", "critStreak", "chain-hero", "loner", "chain-clear", "chain-rank", "heroMax", "allyMax", "partyLeader", "soloClear", "chain-boss"]);
  assert.deepEqual(groups[1].rows.map((r) => r.id), ["epicItem"]);
  assert.deepEqual(achievementGroups([...done, "fullParty"])[1].rows.map((r) => r.id), ["chain-party", "epicItem"], "全部の段が済んだ組は達成済みへ");
});

test("続きものの組: 段の id は実在し、2 つの組に入らない。組の id は実績と重ならない", () => {
  const ids = CHAINS.flatMap((c) => c.steps);
  assert.deepEqual(ids.filter((id) => !ALL.includes(id)), []);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set([...ALL, ...CHAINS.map((c) => c.id)]).size, ALL.length + CHAINS.length);
});

test("続きものの段の数と「次は」: 0 段・途中・後の段だけ・全部", () => {
  const next = (/** @type {string} */ id) => `次は ${ACHIEVEMENTS.find((a) => a.id === id)?.brief}`;
  const fuse = (/** @type {string[]} */ ...done) => chainOf("chain-fuse", done);
  assert.equal(next("fuseExpert"), "次は 合成で＋50 にする");
  assert.deepEqual(fuse(), { side: false, got: 0, all: 4, brief: next("firstFuse"), steps: [false, false, false, false] });
  assert.deepEqual(fuse("firstFuse", "fuseMaster"), { side: false, got: 2, all: 4, brief: next("fuseExpert"), steps: [true, true, false, false] });
  assert.deepEqual(fuse("firstFuse", "fuseMaster", "fuseExpert", "fusePeak"), { side: true, got: 4, all: 4, brief: "", steps: [true, true, true, true] });
  assert.deepEqual(chainOf("chain-party", ["fullParty"]), { side: false, got: 1, all: 2, brief: next("firstRecruit"), steps: [false, true] });
  assert.deepEqual(fuse("firstFuse", "fuseExpert"), { side: false, got: 2, all: 4, brief: next("fuseMaster"), steps: [true, false, true, false] });
});

test("続きものの行は、名前・数・「次は」を出す。開くと全部の段が順に出て、達成したかどうかが文字で分かる", () => {
  const find = (/** @type {(el: El) => boolean} */ test, root = opened) => root.all().filter(test);
  const opened = listOf(["firstFuse", "fuseExpert"]);
  const row = find((el) => el.dataset.row === "chain-fuse")[0];
  for (const text of ["合成", "2/4", "★☆★☆", "次は 合成で＋30 にする"]) assert.ok(textOf(row).includes(text), text);
  row.click();
  assert.equal(row.getAttribute("aria-expanded"), "true");
  const shown = find((el) => CHAINS[0].steps.includes(el.dataset.step));
  assert.deepEqual(shown.map((el) => el.dataset.step), CHAINS[0].steps);
  shown.forEach((el, i) => {
    const a = ACHIEVEMENTS.find((x) => x.id === CHAINS[0].steps[i]), done = i % 2 === 0;
    assert.ok(a && textOf(el).includes(a.name) && textOf(el).includes(T.condition(a.condition)));
    assert.deepEqual([textOf(el).includes(CHAIN_TEXT.done), textOf(el).includes(CHAIN_TEXT.locked), textOf(el).includes(a.note), textOf(el).includes(T.hidden)], [done, !done, done, !done], a.id);
  });
  const all = screen(ALL).find((el) => el.dataset.row === "chain-fuse")[0];
  assert.ok(textOf(all).includes("4/4") && !textOf(all).includes("次は"));
});

test("どの実績も一覧に 1 回だけ出て、達成の合計は 1 段を 1 個と数える", () => {
  for (const done of [[], ["firstFuse"], ["fullParty", "fusePeak", "firstClear"], ALL.filter((_, i) => i % 2 === 0), ALL]) {
    assert.deepEqual(steps(done).map((r) => r.id).sort(), [...ALL].sort());
    assert.deepEqual(steps(done).filter((r) => r.done).map((r) => r.id).sort(), [...done].sort());
    assert.deepEqual(achievementCount(done), { got: done.length, left: ALL.length - done.length, all: ALL.length });
    assert.ok(textOf(listOf(done)).startsWith(`達成 ${done.length} / ${ALL.length}`));
  }
  assert.equal(achievementCount(["unknown"]).got, 0);
});

test("0 件と全部達成のときは、空の見出しを出さない。効果も称号もなければ 1 行だけ", () => {
  const empty = screen([]), full = screen(ALL);
  assert.deepEqual(headings(empty.root), [`あと ${ALL.length} つ`]);
  assert.deepEqual(headings(full.root), ["達成済み"]);
  assert.ok(textOf(empty.root).includes(T.noEffects));
  assert.ok(!textOf(empty.root).includes(T.passives));
  assert.ok(!textOf(full.root).includes(T.noEffects));
  assert.ok(textOf(screen(["firstRecruit"]).root).includes("見習いテイマー"), "称号だけのとき");
});

test("まだのもののごほうびは、行にも開いた全文にも出ない", () => {
  const all = new Map(steps(ALL).map((r) => [r.id, r]));
  const locked = steps([]);
  assert.equal(ALL.length, 46);
  for (const row of locked) {
    const a = ACHIEVEMENTS.find((x) => x.id === row.id), got = all.get(row.id);
    assert.ok(a && got?.gifts?.length && got.full.reward, row.id);
    // 続きものは、ほかの段を全部達成していても、その段のごほうびが行にも開いた中にも出ない
    const at = CHAINS.find((c) => c.steps.includes(row.id))?.id ?? row.id;
    const item = listOf(ALL.filter((id) => id !== row.id)).all().filter((el) => el.dataset.achievement === "locked" && el.all().some((e) => e.dataset.row === at))[0];
    assert.deepEqual([row.gifts, row.full], [null, { condition: T.condition(a.condition) }], row.id);
    assert.ok(textOf(item).includes(T.hidden));
    for (const secret of [...got.gifts.map((g) => g.text), got.full.reward, a.note]) assert.ok(!textOf(item).includes(secret), `${row.id}: ${secret}`);
  }
});

test("達成済みの行を開くと、説明・条件・ごほうびの全文（ダンジョンの説明も）が読める。もう一度押すと閉じる", () => {
  const { find } = screen(ALL);
  const row = find((el) => el.dataset.row === "chain-clear")[0];
  const item = find((el) => el.dataset.achievement === "done" && el.children.includes(row))[0];
  const full = /** @type {any} */ (item.children[1]);
  const a = ACHIEVEMENTS.find((x) => x.id === "firstClear");
  assert.equal(full.hidden, true);
  row.click();
  assert.deepEqual([full.hidden, row.getAttribute("aria-expanded")], [false, "true"]);
  for (const text of [a?.note, a?.condition, dungeonById("hard").name, dungeonById("hard").note]) assert.ok(textOf(full).includes(text ?? "?"), text);
  row.click();
  assert.deepEqual([full.hidden, row.getAttribute("aria-expanded")], [true, "false"]);
});

test("すべての実績に短い条件があり、ごほうびは種類が文で分かる", () => {
  const words = { title: "称号「", passive: "パッシブ「", dungeon: "ダンジョン「", feature: "機能「", monster: "モンスター「" };
  for (const a of ACHIEVEMENTS) {
    assert.ok(a.brief && a.brief.length <= 20 && a.brief.length <= a.condition.length, `${a.id}: ${a.brief}`);
    for (const n of a.brief.match(/\d+/g) ?? []) assert.ok(a.condition.includes(n), `${a.id}: 全文にない数字 ${n}`);
    if (a.goal) assert.ok(a.brief.includes(String(a.goal)), a.id);
  }
  for (const { id, gifts } of steps(ALL)) for (const g of gifts ?? []) assert.ok((g.text.includes(words[g.kind]) || g.text.startsWith("設定に「")) && GIFT_COLORS[g.kind], id);
  assert.equal(new Set(Object.values(GIFT_COLORS)).size, Object.keys(words).length, "種類ごとに色が違う");
});

test("すべてのパッシブに短い効果があり、数字は実際に効く値と同じ", () => {
  assert.deepEqual(ACHIEVEMENTS.filter((a) => a.passive).map((a) => a.id), ACHIEVEMENTS.filter(isPassive).map((a) => a.id));
  const state = fromAscii(["#####", "#@M.#", "#####"]);
  const rows = passiveRows(ALL);
  assert.ok(rows.every((r) => r.name && r.brief));
  const real = (/** @type {string} */ id) => {
    const s = withPerks(state, [id]);
    return /** @type {Record<string, string>} */ ({ topAlly: `${s.allies[0].mastery}倍`, topTeam: `${departSlots([id])}体`, supportBreath: `${s.supportRate}倍`, fuseMaster: `+${s.fuseUp}`, fuseExpert: `+${s.fuseUp}`, allyMax: `Lv${stockLevel([id])}` })[id];
  };
  assert.deepEqual(rows.map((r) => [r.id, r.value]), rows.map((r) => [r.id, real(r.id)]));
  assert.deepEqual(passiveRows([]), []);
});

test("ON / OFF を押すと、その効果だけが変わって保存される。文字と状態も変わり、開いた行は残る", () => {
  const { find, open, flow } = screen(ALL);
  const row = find((el) => el.dataset.row === "chain-rank")[0];
  row.click();
  const switches = () => find((el) => el.dataset.perk !== undefined);
  const states = () => switches().map((b) => [b.dataset.perk, b.getAttribute("aria-checked"), b.textContent]);
  const before = states();
  assert.deepEqual(before.map(([, on, text]) => [on, text]), Array(6).fill(["true", "ON"]));
  switches().find((b) => b.dataset.perk === "fuseMaster")?.click();
  assert.deepEqual(open().off(), ["fuseMaster"]);
  assert.deepEqual(states(), before.map((s) => (s[0] === "fuseMaster" ? [s[0], "false", "OFF"] : s)));
  assert.deepEqual(flow.done(), ALL);
  assert.equal(find((el) => el.dataset.row === "chain-rank")[0].getAttribute("aria-expanded"), "true");
  switches().find((b) => b.dataset.perk === "fuseMaster")?.click();
  assert.deepEqual(open().off(), []);
});

test("最初は一覧のタブ。替えたタブは描き直しても残り、開き直すと最初に戻る", () => {
  const { find, view, root } = screen(["topAlly"]);
  const tab = (/** @type {string} */ id) => find((el) => el.dataset.achTab === id)[0];
  assert.equal(root.dataset.tab, "list");
  assert.equal(textOf(tab("list")), `実績一覧あと ${ALL.length - 1}`);
  tab("effects").click();
  find((el) => el.dataset.perk === "topAlly")[0].click();
  assert.equal(root.dataset.tab, "effects");
  view.reset();
  assert.equal(root.dataset.tab, "list");
  assert.equal(textOf(screen(ALL).find((el) => el.dataset.achTab === "list")[0]), "実績一覧");
});

test("冒険中は見るだけ: ON / OFF は押しても変わらず、称号の「変える」は出ない（GD 252 章）", () => {
  const { flow, find, view } = screen(ALL);
  const switches = () => find((el) => el.getAttribute("role") === "switch");
  const change = () => find((el) => el.dataset.achTitle !== undefined).length;
  assert.equal(change(), 1);
  view.update({ done: flow.done(), off: flow.off(), titles: flow.titles(), viewOnly: true });
  assert.equal(change(), 0);
  assert.ok(switches().length > 0);
  for (const b of switches()) b.click();
  assert.deepEqual(flow.off(), []);
});
