// 大技の画面側（GD 249.5）: 受付中のボタン、選び方、敵のメニュー、ステータスの行、演出。見え方の実寸はブラウザで確認する。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";
import { skillAction } from "../src/core/art-choice.js";
import { reduce } from "../src/core/reduce.js";
import { skillChoices, skillReach } from "../src/core/skill-choice.js";
import { ART_TEXT } from "../src/data/hero-arts.js";
import { HERO_KITS, heroKit } from "../src/data/heroes.js";
import { chooseArt } from "../src/input/art-pick.js";
import { giveView } from "../src/input/give.js";
import { choiceHead } from "../src/ui/level-choice.js";
import { heroKitRows } from "../src/ui/hero-kit.js";
import { createSkillBar } from "../src/ui/skill-bar.js";
import { unitEffects } from "../src/ui/effects.js";

before(installDom);
after(removeDom);

/** @typedef {import("../src/data/heroes.js").HeroId} HeroId */
/** 受付中で、専用技は待ちの間 @param {HeroId} hero @param {string} art @param {string[]} [rows] */
function open(hero, art, rows = ["#######", "#.@Mk.#", "#...k.#", "#######"]) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
  Object.assign(s, { hero, encore: { until: s.turn + 1, ally: s.allies[0]?.id, foe: s.monsters[0]?.id } });
  Object.assign(s.player, { art, skills: [{ id: heroKit(hero)?.skill.id ?? "", cd: 4 }] });
  for (const m of s.monsters) m.hp = 999;
  return s;
}

test("受付中のボタンは、待ちの間でも押せて、大技の名前と残りターンを出す。切れると元に戻る", () => {
  const tips = /** @type {(() => string)[]} */ ([]);
  const bar = createSkillBar(() => {}, /** @type {any} */ ({ attach: (/** @type {unknown} */ _el, /** @type {() => string} */ tip) => tips.push(tip) }));
  const button = () => /** @type {El} */ (/** @type {any} */ (bar.element)).children[0];
  const texts = () => button().all().map((/** @type {El} */ e) => e.textContent.replaceAll("\u200b", "")).join("|");
  const s = open("C", "huntcall");
  bar.update(s, null);
  assert.match(texts(), /あと2/);
  assert.match(texts(), /狩りの号令/);
  assert.notEqual(button().getAttribute("aria-disabled"), "true");
  assert.match(tips[0]().replace(/[\u200b\u2060]/g, ""), /大技「狩りの号令」（あと\s2\sターン）/);
  bar.update({ ...s, encore: undefined }, null);
  assert.match(texts(), /けしかける/);
  assert.equal(button().getAttribute("aria-disabled"), "true");
});

test("同じボタン: 銀閃は向き、連撃は敵が 2 体以上なら一覧、ほかはすぐ出す。受付中でなければ何もしない", () => {
  const press = (/** @type {ReturnType<typeof open>} */ s) => {
    const view = /** @type {any} */ ({ skillAim: null, givePick: null });
    /** @type {unknown[]} */
    const sent = [];
    const took = chooseArt({ state: () => s, view, dispatch: (a) => sent.push(a), redraw() {} }, 0);
    return { took, aim: view.skillAim, pick: view.givePick, sent };
  };
  assert.deepEqual(press(open("A", "silverflash")), { took: true, aim: 0, pick: null, sent: [] });
  assert.deepEqual(press(open("A", "fullmoon")), { took: true, aim: null, pick: null, sent: [{ type: "art" }] });
  assert.deepEqual(press(open("B", "galechain")), { took: true, aim: null, pick: { type: "art" }, sent: [] });
  assert.deepEqual(press(open("B", "galechain", ["#######", "#.@Mk.#", "#.....#", "#######"])).sent, [{ type: "art" }]);
  assert.equal(press({ ...open("A", "fullmoon"), encore: undefined }).took, false);
  const s = open("B", "galechain");
  assert.deepEqual(giveView(s, { type: "art" })?.options.map((o) => o.target), s.monsters.map((m) => m.id));
  assert.equal(skillAction(s, 0, { target: 5 }).type, "art");
  assert.equal(skillAction({ ...s, encore: undefined }, 0).type, "skill");
});

test("敵のメニュー: 受付中は大技の行になり、届く敵にだけ使える", () => {
  const s = open("A", "silverflash", ["#######", "#M@k.k#", "#.....#", "#######"]);
  const [near, far] = s.monsters;
  const row = (/** @type {number} */ id) => skillChoices(s, id)[0];
  assert.deepEqual([row(near.id).id, row(near.id).ready, row(near.id).dir], ["silverflash", true, "e"]);
  assert.deepEqual([row(far.id).ready, row(far.id).reason], [false, "range"]);
  assert.deepEqual(skillReach(s, 0).hits, [near]);
  const chain = open("B", "galechain");
  assert.equal(skillChoices(chain, chain.monsters[1].id)[0].target, chain.monsters[1].id);
  assert.equal(skillChoices(open("C", "packbeat"), 1)[0].ready, true);
});

test("敵のメニュー: 大技が使えないときは、本当の理由を出す", () => {
  const T = ART_TEXT.menu;
  const note = (/** @type {ReturnType<typeof open>} */ s, i = 0) => { const c = skillChoices(s, s.monsters[i].id)[0]; assert.equal(c.ready, c.note === undefined); return c.note; };
  const far = ["#######", "#M@k.k#", "#.....#", "#######"];
  assert.deepEqual([note(open("A", "silverflash", far)), note(open("A", "silverflash", far), 1), note(open("A", "fullmoon", far), 1)], [undefined, T.apart, T.apart]);
  const hunt = open("C", "huntcall");
  assert.deepEqual([note(hunt, 0), note(hunt, 1)], [undefined, T.notQuarry]);
  hunt.monsters[0].stance = 2;
  assert.equal(note(hunt), T.held);
  const lone = open("C", "huntcall");
  lone.allies[0].ail.sleep = 3;
  assert.equal(note(lone), T.noAlly);
  const gale = open("B", "galechain", ["#######", "#.@Mk.#", "#k....#", "#######"]);
  assert.deepEqual([note(gale, 0), note(gale, 1)], [undefined, T.notBeside("モコリ")]);
  gale.monsters[0].ail.sleep = 3;
  assert.equal(note(gale), T.held);
  gale.encore = { until: gale.turn };
  assert.equal(note(gale), T.noSwap);
});

test("敵のメニュー: 大技の待ちの間は、専用技の下に大技の残りターンを出す", () => {
  for (const [hero, kit] of Object.entries(HERO_KITS)) for (const { skill } of kit.arts) {
    const s = open(/** @type {HeroId} */ (hero), skill.id);
    s.player.artCd = 7;
    s.player.skills.push({ id: "rockbreak", cd: 0 });
    const rows = skillChoices(s, s.monsters[0].id);
    assert.deepEqual(rows.map((c) => c.id), [kit.skill.id, skill.id, "rockbreak"]);
    assert.deepEqual([rows[0].cd, rows[1].ready, rows[1].reason, rows[1].cd, rows[2].slot], [4, false, "cooldown", 7, 1]);
  }
});

test("選ぶ画面の見出しと、ステータスの「主人公の戦い方」に大技の説明が出る", () => {
  const s = open("A", "fullmoon");
  s.artChoice = { level: 6, options: ["silverflash", "fullmoon"] };
  assert.equal(choiceHead(s, null).title, ART_TEXT.title);
  assert.match(choiceHead(s, null).hint, /踏み込み斬り/);
  const texts = (/** @type {any} */ el) => el.all().map((/** @type {El} */ e) => e.textContent.replaceAll("\u200b", "")).join("|");
  const kit = /** @type {NonNullable<typeof HERO_KITS.A>} */ (HERO_KITS.A);
  assert.match(texts(heroKitRows(kit, s.player)), /円月/);
  assert.match(texts(heroKitRows(kit, {})), /Lv 5〜10 のどこか/);
  assert.doesNotMatch(texts(heroKitRows(kit)), /大技/, "選ぶ画面の行は変えない");
});

test("続く大技は効果の札に出る", () => {
  const beat = reduce(open("C", "packbeat"), { type: "art" });
  assert.ok([beat.player, ...beat.allies].every((u) => unitEffects(beat, u).some((e) => e.id === "beat" && e.turns === 4)));
  assert.ok(!beat.monsters.some((m) => unitEffects(beat, m).some((e) => e.id === "beat")));
  const breath = reduce(open("B", "leafbreath"), { type: "art" });
  assert.ok(unitEffects(breath, breath.player).some((e) => e.id === "breath"));
});
