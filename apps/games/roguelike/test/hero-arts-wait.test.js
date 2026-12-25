// 大技の待ちターンと、パッシブ・装備の乗り方（GD 249.5）。覚え方と効果は hero-arts.test.js と hero-arts-last.test.js。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { decide } from "../scripts/bot.js";
import { artAim, artWait, encoreLeft, isArtSlot } from "../src/core/hero-arts.js";
import { skillAction } from "../src/core/art-choice.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { CHAIN, PASSIVES } from "../src/data/passives.js";
import { HERO_KITS, heroKit } from "../src/data/heroes.js";
import { heroKitRows } from "../src/ui/hero-kit.js";
import { pickModel } from "../src/ui/pick-card.js";
import { createSkillBar } from "../src/ui/skill-bar.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii, onOpenStairs } from "./helpers.js";

before(installDom);
after(removeDom);

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/data/heroes.js").HeroId} HeroId */
/** 大技ごとの主人公と、決めた待ち @type {[HeroId, string, number][]} */
const WAITS = [["A", "silverflash", 12], ["A", "fullmoon", 12], ["B", "galechain", 12], ["C", "huntcall", 15], ["B", "leafbreath", 18], ["C", "packbeat", 20]];

/** 受付中の主人公・仲間・倒れない敵が隣り合う盤面 @param {HeroId} hero @param {string} art @param {string[]} [passives] */
function open(hero, art, passives = []) {
  const s = fromAscii(["#######", "#.@k..#", "#..M..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
  Object.assign(s, { hero, encore: encore(s) });
  Object.assign(s.player, { art, passives, level: 20, hp: 99999, skills: [{ id: heroKit(hero)?.skill.id ?? "", cd: 0 }] });
  Object.assign(s.allies[0], { level: 20, hp: 99999 });
  Object.assign(s.monsters[0], { level: 1, hp: 99999, skills: [] });
  return s;
}
/** @param {GameState} s @param {number} [more] */
const encore = (s, more = 0) => ({ until: s.turn + more, ally: s.allies[0].id, foe: s.monsters[0].id });
/** @param {string} art @returns {import("../src/core/reduce.js").Action} */
const cast = (art) => (art === "silverflash" ? { type: "art", dir: "e" } : { type: "art" });
const wait = (/** @type {GameState} */ s, n = 1) => { for (let i = 0; i < n; i++) s = reduce(s, { type: "wait" }); return s; };
/** 使ってから、また出せるようになるまでのターン数 @param {GameState} start @param {string} art */
function gap(start, art) {
  let s = reduce(start, cast(art));
  assert.equal(s.turn, start.turn + 1, art);
  for (let n = 1; n < 40; n++) {
    s.encore = encore(s); // 受付はいつも開けておき、待ちだけで決まることを見る
    const next = reduce(s, cast(art));
    if (next !== s) return n;
    assert.ok(!isArtSlot(s, 0) && artAim(s, "e") === null);
    s = wait(s);
  }
  return Infinity;
}
/** seed をそろえて、当たって会心でない一撃のダメージの合計 @param {GameState} s @param {string} art @param {"player" | "ally"} [who] */
function total(s, art, who = "player") {
  let sum = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const by = who === "player" ? "player" : s.allies[0].id;
    const e = reduce({ ...s, rngState: seed }, cast(art)).events.find((x) => x.kind === "attack" && x.attacker === by && x.skill === art);
    if (e?.kind === "attack" && e.hit && !e.critical) sum += e.damage;
  }
  return sum;
}
const amount = (/** @type {string} */ id) => PASSIVES.find((p) => p.id === id)?.amount ?? 0;
const about = (/** @type {number} */ got, /** @type {number} */ want, /** @type {string} */ why) => assert.ok(Math.abs(got - want) < 0.02, `${why}: ${got} ≠ ${want}`);

test("6 種類とも、決めたターン数の間は出せず、明けたら出せる。覚えたときは待ち 0", () => {
  for (const [hero, art, turns] of WAITS) {
    assert.equal(artWait(open(hero, art)), 0);
    assert.equal(gap(open(hero, art), art), turns, art);
  }
  assert.equal(WAITS.length, Object.values(HERO_KITS).flatMap((k) => k.arts).length);
});

test("集中と時縮めの指輪で 1 ターンずつ短くなる", () => {
  for (const [hero, art, turns] of WAITS) {
    const s = open(hero, art, ["focus"]);
    assert.equal(gap(s, art), turns - 1, art);
    s.player.equipment = { ...s.player.equipment, accessory: "hourring" };
    assert.equal(gap(s, art), turns - 2, art);
  }
});

test("会心の呼吸: ほかの技の決め技で、大技の残りも 1 減る。大技が決め技なら、ほかの技の待ちが減り、自分の待ちは減らない", () => {
  const run = (/** @type {string[]} */ passives, /** @type {boolean} */ prey) => {
    const s = open("A", "fullmoon", passives);
    delete s.encore;
    s.player.artCd = 8;
    s.player.skills = [{ id: "rockbreak", cd: 0 }];
    if (prey) s.monsters[0].ail.sleep = 5;
    return artWait(reduce(s, { type: "skill", slot: 0, dir: "e" }));
  };
  assert.deepEqual([run([], true), run(["rhythm"], false), run(["rhythm"], true)], [7, 7, 6]);
  const s = open("A", "fullmoon", ["rhythm"]);
  s.monsters[0].ail.sleep = 5;
  s.player.skills = [{ id: "rockbreak", cd: 6 }];
  const next = reduce(s, { type: "art" });
  assert.deepEqual([next.player.skills[0].cd, artWait(next)], [4, 11]);
});

test("腕力・技つなぎ・癒やしの高ぶりは、主人公の攻撃の大技に 1 回分だけ掛かる", () => {
  for (const [hero, art] of WAITS.slice(0, 3)) {
    const base = total(open(hero, art), art);
    const up = total(open(hero, art, ["might"]), art) / base;
    assert.ok(up > 1.04 && up < (1 + amount("might")) ** 2 - 0.02, `${art} ${up}`);
    const flow = (/** @type {object} */ f, /** @type {string} */ id) => { const s = open(hero, art, [id]); s.player.flow = { id: "rockbreak", turn: s.turn - 1, ...f }; return total(s, art) / base; };
    about(flow({}, "chain"), 1 + CHAIN.up[0], `${art} 技つなぎ`);
    about(flow({ fervor: true }, "fervor"), 1 + amount("fervor"), `${art} 癒やしの高ぶり`);
  }
});

test("ダメージを上げる装備と、状況で効くパッシブも、主人公の攻撃の大技に 1 回分だけ掛かる", () => {
  for (const [hero, art] of WAITS.slice(0, 3)) {
    /** @param {(s: GameState) => void} on @param {(s: GameState) => void} off */
    const ratio = (on, off) => { const a = open(hero, art), b = open(hero, art); on(a); off(b); return total(a, art) / total(b, art); };
    const wear = (/** @type {string} */ slot, /** @type {string} */ id) => (/** @type {GameState} */ s) => { s.player.equipment = { ...s.player.equipment, [slot]: id }; };
    const passive = (/** @type {string} */ id, /** @type {(s: GameState) => void} */ when) => [(/** @type {GameState} */ s) => { when(s); s.player.passives = [id]; }, when];
    // 装備は攻撃も少し上がるので、2 回掛かったときの倍率より小さいことで見る
    const star = ratio(wear("accessory", "twinstar"), () => {}), hatchet = ratio(wear("weapon", "hatchet"), () => {});
    assert.ok(star >= 1.45 && star < 1.5 ** 2 - 0.2, `${art} 双星 ${star}`);
    assert.ok(hatchet >= 1.25 && hatchet < 1.3 ** 2 - 0.05, `${art} 鉈 ${hatchet}`);
    const [huntOn, huntOff] = passive("ailHunt", (s) => { s.monsters[0].ail.poison = 5; });
    about(ratio(huntOn, huntOff), 1 + amount("ailHunt"), `${art} 弱みを突く`);
    const [brinkOn, brinkOff] = passive("brink", (s) => { s.player.hp = 5; });
    about(ratio(brinkOn, brinkOff), 1 + amount("brink"), `${art} 背水`);
  }
});

test("大技の仲間の一撃には導き手が 1 回だけ掛かり、主人公だけのパッシブは掛からず、使い切りもしない", () => {
  const plain = total(open("C", "huntcall"), "huntcall", "ally");
  const lead = total(open("C", "huntcall", ["leader"]), "huntcall", "ally") / plain;
  assert.ok(lead > 1.05 && lead < (1 + amount("leader")) ** 2 - 0.02, `${lead}`);
  const s = open("C", "huntcall", ["might", "chain", "fervor"]);
  s.player.flow = { id: "rockbreak", turn: s.turn - 1, fervor: true };
  assert.equal(total(s, "huntcall", "ally"), plain);
  assert.equal(reduce(s, { type: "art" }).player.flow?.fervor, true, "次の攻撃の技まで残る");
  assert.equal(reduce(open("B", "leafbreath"), { type: "art" }).player.flow?.fervor, true, "息吹は回復の技");
});

test("大技の待ちの間も専用技は使え、専用技の待ちは変わらない。受付中に大技の待ちが明けると出せる", () => {
  for (const [hero, art] of WAITS) {
    const own = (/** @type {number} */ artCd) => {
      const s = open(hero, art);
      delete s.encore;
      s.player.artCd = artCd;
      return reduce(s, { type: "skill", slot: 0, ...(hero === "A" ? { dir: "e" } : { target: hero === "B" ? s.allies[0].id : s.monsters[0].id }) });
    };
    const [free, held, soon] = [own(0), own(12), own(3)];
    assert.ok(held.player.skills[0].cd > 0);
    assert.equal(held.player.skills[0].cd, free.player.skills[0].cd);
    assert.deepEqual([encoreLeft(held), isArtSlot(held, 0), isArtSlot(free, 0)], [3, false, true]);
    assert.equal(skillAction(held, 0).type, "skill");
    assert.ok(!held.log.some((l) => l.includes("が出せる")) && soon.log.some((l) => l.includes("あと 2 ターン待てば")));
    const last = wait(soon, 2);
    assert.deepEqual([isArtSlot(wait(soon), 0), encoreLeft(last), isArtSlot(last, 0)], [false, 1, true], art);
  }
});

test("待ちは保存して再開しても同じ。項目のない古いセーブは 0 で、壊れた値は読まない", () => {
  const s = reduce(open("A", "fullmoon"), { type: "art" });
  const loaded = JSON.parse(JSON.stringify(s));
  assert.ok(isSavedGame(loaded));
  assert.equal(artWait(loaded), 11);
  assert.deepEqual(wait(loaded, 3), wait(s, 3));
  delete loaded.player.artCd;
  assert.ok(isSavedGame(loaded));
  assert.equal(artWait(loaded), 0);
  for (const artCd of [-1, 1.5, "3"]) assert.ok(!isSavedGame({ ...loaded, player: { ...loaded.player, artCd } }));
});

test("階が変わっても待ちは続く", () => {
  const s = onOpenStairs(createGame(3, { hero: "A" }));
  Object.assign(s.player, { art: "fullmoon", artCd: 9 });
  const next = reduce(s, { type: "descend" });
  assert.equal(next.floor, s.floor + 1);
  assert.ok(artWait(next) >= 8, `${artWait(next)}`);
});

test("待ちの間のボタンは専用技のままで光らず、隅に大技の残りを出す。明けると大技になる", () => {
  const tips = /** @type {(() => string)[]} */ ([]);
  const bar = createSkillBar(() => {}, /** @type {any} */ ({ attach: (/** @type {unknown} */ _el, /** @type {() => string} */ tip) => tips.push(tip) }));
  const all = () => /** @type {El} */ (/** @type {any} */ (bar.element)).children[0].all();
  const badge = () => /** @type {El} */ (all().find((/** @type {El} */ e) => e.dataset.artWait !== undefined));
  const texts = () => all().map((/** @type {El} */ e) => e.textContent.replaceAll("\u200b", "")).join("|");
  const s = open("C", "huntcall");
  s.player.skills[0].cd = 4;
  s.player.artCd = 7;
  bar.update(s, null);
  assert.match(texts(), /けしかける/);
  assert.match(texts(), /あと 4/);
  assert.deepEqual([badge().textContent, badge().style.display], ["大技7", ""]);
  assert.match(tips[0]().replace(/[\u200b\u2060]/g, ""), /大技「狩りの号令」は、あと\s7\sターン待つ/);
  bar.update({ ...s, player: { ...s.player, artCd: 0 } }, null);
  assert.match(texts(), /狩りの号令/);
  assert.equal(badge().style.display, "none");
  assert.match(tips[0]().replace(/[\u200b\u2060]/g, ""), /次に使えるまで\s15\sターン/);
});

test("選ぶ画面とステータスに、短縮を入れた待ちターンが出る", () => {
  const s = open("A", "fullmoon", ["focus"]);
  assert.ok(pickModel(s.player, { kind: "skill", id: "fullmoon" }).tags.includes("待ち 11"));
  const rows = /** @type {any} */ (heroKitRows(/** @type {any} */ (HERO_KITS.A), s.player));
  assert.match(rows.all().map((/** @type {El} */ e) => e.textContent.replace(/[\u200b\u2060]/g, "")).join("|"), /次に使えるまで\s11\sターン/);
});

test("自動プレイは、待ちの間に大技を出そうとして止まらない", () => {
  for (const [hero, art] of WAITS) {
    let s = open(hero, art);
    s.encore = encore(s, 2);
    let used = 0;
    for (let i = 0; i < 40 && s.status === "playing"; i++) {
      const action = decide(s);
      if (action.type === "art") { used++; assert.equal(artWait(s), 0, art); }
      const next = reduce(s, action);
      assert.notEqual(next, s, `${art} ${JSON.stringify(action)}`);
      s = next;
    }
    if (art !== "leafbreath") assert.ok(used > 0, art); // 息吹は、誰かが減っているときだけ使う
  }
});
