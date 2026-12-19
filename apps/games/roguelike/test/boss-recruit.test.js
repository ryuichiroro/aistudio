// 大ボスを倒したときの勧誘（GD 184 章）
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { BOSS_RECRUIT } from "../src/data/boss-recruit.js";
import { bossAllyId } from "../src/data/boss-allies.js";
import { BOSS_CHOICES, formsOf } from "../src/data/bosses.js";
import { CARD_TEXT } from "../src/data/monster-card.js";
import { LEARNSETS } from "../src/data/skills.js";
import { damageEnemy } from "../src/core/actions.js";
import { answerBossOffer, drawBossForm, recordBossMate, rollBossRecruit, withBossMate } from "../src/core/boss-recruit.js";
import { copyState } from "../src/core/copy.js";
import { emptyDex, updateDex } from "../src/core/dex.js";
import { isRare } from "../src/core/fuse.js";
import { isExpeditions, stockAlly } from "../src/core/expeditions.js";
import { reduce } from "../src/core/reduce.js";
import { uniformIvs } from "../src/core/stats.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { cardModel } from "../src/ui/card-model.js";
import { isMighty } from "../src/ui/rank-aura.js";
import { fromAscii } from "./helpers.js";

const ALWAYS = { ...BOSS_RECRUIT, bossRecruitChance: 1 };
const NEVER = { ...BOSS_RECRUIT, bossRecruitChance: 0 };

/** 主人公の隣に species の敵がいる（HP 1。大ボスの HP の関門は越えたあと） @param {string} species @param {Partial<import("../src/core/monster.js").Monster>} [part] */
function facing(species, part = {}) {
  const s = fromAscii(["#######", "#@m...#", "#######"], { level: 10 });
  Object.assign(s.monsters[0], { species, hp: 1, gate: 9, skills: [], ...part });
  s.adventureId = "run";
  return s;
}
/** 敵を倒し、勧誘の判定をした状態 @param {string} species @param {typeof ALWAYS} rules @param {Partial<import("../src/core/monster.js").Monster>} [part] */
function beaten(species, rules, part) {
  const d = facing(species, part);
  damageEnemy(d, createRng(1), d.monsters[0], 99999, d.player);
  rollBossRecruit(d, createRng(3), rules);
  return d;
}
function memory() {
  const data = new Map();
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}
/** @param {import("../src/core/reduce.js").GameState} state */
function clearFlow(state) {
  const storage = memory();
  const store = createExpeditionStore(storage);
  /** @type {import("../src/core/monster.js").Ally[]} */
  const stocked = [];
  const flow = createExpeditionFlow({ store, state: () => state, redraw() {}, enabled: true, onBossMate: (mate) => stocked.push(mate) });
  flow.cleared(20);
  flow.open("register");
  return { storage, store, flow, stocked };
}

test("大ボスを倒すと、確率 1 なら必ず申し出があり、確率 0 なら出ない。雑魚・ぬし・中ボスでは出ず、同じ冒険で 2 回目もない", () => {
  for (const id of BOSS_CHOICES) {
    const last = formsOf(id)[formsOf(id).length - 1];
    const d = beaten(last, ALWAYS);
    assert.equal(d.status, "cleared", id);
    assert.ok(formsOf(id).map(bossAllyId).includes(d.bossOffer?.species ?? ""), id);
    assert.equal(beaten(last, NEVER).bossOffer, undefined);
    d.bossOffer = null;
    rollBossRecruit(d, createRng(3), ALWAYS);
    assert.equal(d.bossOffer, null, "2 回目は出ない");
  }
  assert.equal(beaten("mokori", ALWAYS).bossOffer, undefined);
  assert.equal(beaten("mokori", ALWAYS, { nushi: true, title: 0 }).bossOffer, undefined);
  assert.equal(beaten("wakaremochi", ALWAYS, { home: { x: 1, y: 1, w: 5, h: 1 } }).bossOffer, undefined);
});

test("形態は重みで決まる。全部の形態から選べ、ボスごとの重みが優先し、数の合わない重みはエラー", () => {
  const draw = (/** @type {string} */ boss, /** @type {Partial<typeof ALWAYS>} */ part) => new Set(Array.from({ length: 60 }, (_, i) => drawBossForm(createRng(i + 1), boss, { ...BOSS_RECRUIT, ...part })));
  const three = formsOf("mayunonushi"), two = formsOf("ooguro");
  assert.deepEqual([three.length, two.length], [3, 2]);
  for (const at of three) { // どの形態で倒しても同じ
    assert.deepEqual([...draw(at, { bossRecruitFormWeights: { 3: [0, 0, 1] } })], [three[2]]);
    assert.deepEqual([...draw(at, { bossRecruitFormWeights: { 3: [1, 0, 0] } })], [three[0]]);
  }
  assert.deepEqual([...draw("ooguro2", { bossRecruitFormWeights: { 2: [0, 1] } })], [two[1]]);
  assert.deepEqual([...draw("ooguro2", { bossRecruitFormWeights: { 2: [1, 0] } })], [two[0]]);
  assert.deepEqual([...draw("ooguro", { bossRecruitOwnWeights: { ooguro: [0, 1] } })], [two[1]]);
  for (const id of BOSS_CHOICES) assert.equal(draw(id, {}).size, formsOf(id).length, id);
  assert.throws(() => draw("ooguro", { bossRecruitFormWeights: {} }), RangeError);
  assert.throws(() => draw("ooguro", { bossRecruitOwnWeights: { ooguro: [1, 1, 1] } }), RangeError);
});

test("捕獲率を上げるパッシブ・アイテム・招き笛・なつき団子があっても、申し出の出る冒険は変わらない", () => {
  let offers = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const roll = (/** @type {boolean} */ lucky) => {
      const d = facing("ooguro2");
      if (lucky) { d.recruitBonus = 1; d.charm = true; d.player.passives = ["kindly", "kindly"]; d.player.equipment.accessory = "pendant"; }
      d.status = "cleared";
      d.events = [{ kind: "defeat", at: d.player, id: 1, boss: true, species: "ooguro2" }];
      rollBossRecruit(d, createRng(seed));
      return d.bossOffer;
    };
    assert.deepEqual(roll(true), roll(false));
    offers += Number(Boolean(roll(false)));
  }
  assert.ok(offers > 300 * 0.15 && offers < 300 * 0.35, `${offers}`);
});

test("実際の一撃でクリアしたあとに申し出へ答えられ、断れば候補にならない。隊・ターン・クリアは変わらない", () => {
  const base = facing("ooguro2");
  base.monsters[0].hp = 1;
  /** @type {import("../src/core/reduce.js").GameState | undefined} */
  let won;
  for (let seed = 1; seed <= 200 && !won; seed++) {
    const next = reduce({ ...copyState(base), rngState: seed }, { type: "attack", id: base.monsters[0].id });
    if (next.status === "cleared" && next.bossOffer) won = next;
  }
  assert.ok(won);
  assert.equal(reduce(won, { type: "wait" }), won, "答えるまでほかの行動はできない");
  const yes = reduce(won, { type: "recruit", accept: true }), no = reduce(won, { type: "recruit", accept: false });
  assert.deepEqual([yes.status, yes.turn, yes.allies.length, yes.bossOffer], ["cleared", won.turn, 0, null]);
  assert.equal(yes.bossMate?.species, won.bossOffer?.species);
  assert.deepEqual([no.bossOffer, no.bossMate, withBossMate(no)], [null, undefined, no]);
  assert.equal(reduce(yes, { type: "recruit", accept: true }), yes);
});

test("受けた大ボスはクリア時の候補に入り、ストックへ Lv1・固有スキル付きで残る。保存して読み直しても有効", () => {
  const d = beaten("mayuqueen", { ...ALWAYS, bossRecruitFormWeights: { 3: [0, 0, 1] } });
  const won = answerBossOffer(d, true);
  const mate = won.bossMate;
  assert.ok(mate);
  const { storage, flow, stocked } = clearFlow(won);
  assert.equal(flow.view().canRegister, true, "同行した仲間がいなくても選べる");
  flow.pickRegistration(mate.id);
  const loaded = createExpeditionStore(storage).load(); // 開き直して読む
  assert.ok(isExpeditions(loaded));
  const [entry] = loaded.stock;
  assert.deepEqual([entry.species, entry.ivs, stocked], ["mayuqueenAlly", mate.ivs, [mate]]);
  const ally = stockAlly(entry);
  assert.deepEqual([ally.level, ally.skills.map((k) => k.id)], [1, LEARNSETS.mayuqueenAlly.fixed]);
});

test("倒れた冒険では候補にならず、大ボスを倒しても断れば登録できない", () => {
  const dead = facing("ooguro2");
  dead.status = "dead";
  rollBossRecruit(dead, createRng(1), ALWAYS);
  assert.equal(dead.bossOffer, undefined);
  const mate = answerBossOffer(beaten("ooguro2", ALWAYS), true).bossMate;
  assert.ok(mate);
  const lost = clearFlow({ ...dead, bossMate: mate });
  lost.flow.pickRegistration(mate.id);
  assert.deepEqual([lost.flow.view().canRegister, lost.store.load().stock], [false, []]);
  assert.equal(clearFlow(answerBossOffer(beaten("ooguro2", ALWAYS), false)).flow.view().canRegister, false);
});

test("図鑑の「仲間にした」は、ストックに入った形態に付く。カードには形態ごとの印が出て、赤いオーラと珍しい素材の対象にはならない", () => {
  const prev = facing("ooguro2");
  const next = copyState(prev);
  damageEnemy(next, createRng(1), next.monsters[0], 99999, next.player);
  const dex = updateDex(emptyDex(), prev, next);
  rollBossRecruit(next, createRng(3), { ...ALWAYS, bossRecruitFormWeights: { 2: [0, 1] } });
  const won = answerBossOffer(next, true);
  assert.equal(updateDex(dex, next, won), dex, "受けただけでは付かない");
  assert.ok(won.bossMate);
  const done = recordBossMate(dex, won.bossMate);
  assert.deepEqual([done.species.ooguro2.recruited.normal, done.species.ooguro.recruited.normal, dex.species.ooguro2.recruited.normal], [1, 0, 0]);
  assert.notEqual(done.species.ooguro2.bestRank, null);
  formsOf("mayunonushi").forEach((form, i) => {
    const ally = { .../** @type {import("../src/core/monster.js").Ally} */ (won.bossMate), species: bossAllyId(form), ivs: uniformIvs(5) };
    const [badge] = cardModel(ally).badges;
    assert.equal(badge, `form${i + 1}`);
    assert.ok(CARD_TEXT.badges[badge]);
    assert.deepEqual([isMighty(ally), isRare(ally)], [false, false]);
  });
});
