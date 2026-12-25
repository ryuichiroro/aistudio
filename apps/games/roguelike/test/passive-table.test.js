// ステータスのパッシブの表と、技の説明（GD 235 章）。1 行に収まるか、長押しで発動しないかはブラウザで確かめる
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { rollRecruit } from "../src/core/allies.js";
import { rollDamage } from "../src/core/combat.js";
import { leadRate, monsterPower, playerPower, withPassives } from "../src/core/effective.js";
import { cooldownOf } from "../src/core/gear-effects.js";
import { afterSkill, beforeSkill, plagueSpread, synergyRate } from "../src/core/hero-synergy.js";
import { heroPush } from "../src/core/hero-push.js";
import { ailGuardRate, ailHuntRate, harvest, leechHeal, nushiCallRate } from "../src/core/passive-effects.js";
import { regenerate, tickSurvival } from "../src/core/survival.js";
import { heroDesc } from "../src/data/hero-synergy.js";
import { PASSIVES } from "../src/data/passives.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { createOverlay } from "../src/ui/overlay.js";
import { phrases } from "../src/ui/phrase.js";
import { passiveRows } from "../src/ui/sheet-text.js";
import { createSkillBar } from "../src/ui/skill-bar.js";
import { installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

before(installDom);
after(removeDom);

const ailing = { ail: { sleep: 0, poison: 3, bind: 0 } };
const BASE = { hp: 10000, atk: 10000, def: 10000, spd: 10, luk: 10 };
const times = (/** @type {string} */ id, /** @type {number} */ n) => Array.from({ length: n }, () => id);

/** 主人公・敵・仲間のいる盤面 @param {string[]} passives */
function field(passives) {
  const s = fromAscii(["######", "#@mM.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  s.player.passives = passives;
  s.monsters[0].hp = 9999;
  return s;
}

/** 効果ごとに、core を実際に動かして測った量。表の数字（% は 100 倍、割合は「増えた分」か「減った分」）と同じ単位にする @type {Record<string, (ids: string[]) => number>} */
const MEASURED = {
  atk: (ids) => (withPassives(BASE, ids).atk / BASE.atk - 1) * 100,
  def: (ids) => (withPassives(BASE, ids).def / BASE.def - 1) * 100,
  hp: (ids) => (withPassives(BASE, ids).hp / BASE.hp - 1) * 100,
  fortune: (ids) => withPassives(BASE, ids).luk - BASE.luk,
  shieldcraft: (ids) => ((withPassives(BASE, ids).atk - BASE.atk) / BASE.def) * 100,
  regen(ids) {
    const s = field(ids);
    s.player.hp = 1;
    tickSurvival(s);
    const max = playerPower(s).hp;
    for (let rate = 0; rate < 10; rate += 0.5) {
      const unit = { hp: 1, regen: 0 };
      regenerate(unit, max, rate);
      if (unit.regen === s.player.regen && unit.hp === s.player.hp) return (rate - 1) * 100;
    }
    throw new Error("同じ速さが見つからない");
  },
  haste: (ids) => 9 - cooldownOf(field(ids).player, 9),
  recruit(ids) {
    const chanceOf = (/** @type {string[]} */ own) => {
      const s = field(own);
      let asked = 0;
      rollRecruit(s, /** @type {any} */ ({ chance: (/** @type {number} */ p) => { asked = p; return false; } }), s.monsters[0]);
      return asked;
    };
    return (chanceOf(ids) - chanceOf([])) * 100;
  },
  lead: (ids) => (leadRate(field(ids)) - 1) * 100,
  harvest(ids) {
    const s = field(ids);
    s.player.level = 90;
    const max = playerPower(s).hp;
    s.player.hp = 1;
    harvest(s, s.player);
    return Math.round(((s.player.hp - 1) / max) * 100);
  },
  leech(ids) {
    const s = field(ids);
    s.player.hp = 1;
    leechHeal(s, s.player, 1e6, 1e7);
    return (s.player.hp - 1) / 1e4;
  },
  ailHunt: (ids) => { const s = field(ids); return (ailHuntRate(s, s.player, ailing) - 1) * 100; },
  ailGuard: (ids) => { const s = field(ids); return (1 - ailGuardRate(s, ailing, s.player)) * 100; },
  nushiCall: (ids) => nushiCallRate(field(ids)),
  chain: (ids) => { const s = field(ids); s.player.flow = { id: "shell", turn: s.turn - 1 }; return surge(s); },
  fervor: (ids) => { const s = field(ids); beforeSkill(s, skillById("soothe"), []); return surge(s); },
  brink(ids) { const s = field(ids); s.player.hp = 1; return (synergyRate(s, s.player, s.monsters[0]) - 1) * 100; },
  bastion(ids) { const s = field(ids); s.player.buff = { atk: 1, def: 1.5, turns: 5 }; return (synergyRate(s, s.player, s.monsters[0]) - 1) * 100; },
  slam(ids) {
    const s = field(ids);
    const [m] = s.monsters;
    heroPush(s, createRng(5), m, skillById("shove"));
    const hit = s.events.find((e) => e.kind === "damage");
    const { atk } = playerPower(s);
    for (let rate = 10; rate <= 500; rate += 10) if (hit?.kind === "damage" && rollDamage(createRng(5), atk * (rate / 100), monsterPower(m).def) === hit.amount) return rate;
    throw new Error("壁当てのダメージが出ない");
  },
  rhythm(ids) {
    const s = field(ids);
    s.player.skills = [{ id: "needle", cd: 5 }];
    afterSkill(s, skillById("shell"), [], { finisher: true, poisoned: false });
    return 5 - s.player.skills[0].cd;
  },
};
/** 次の攻撃の技に掛かる倍率の、増えた分（%） @param {ReturnType<typeof field>} s */
function surge(s) {
  beforeSkill(s, skillById("needle"), []);
  return ((s.player.flow?.surge ?? 1) - 1) * 100;
}

test("全パッシブに短い効果があり、数字を含まず、全角 17 字まで", () => {
  for (const p of PASSIVES) {
    const width = [...p.short].reduce((sum, c) => sum + (c.charCodeAt(0) < 128 ? 0.5 : 1), 0);
    assert.ok(p.short && width <= 17, `${p.name}: ${width} 字`);
    assert.doesNotMatch(p.short, /[0-9０-９]/, p.name);
  }
});

test("合計の数字は、1 個から上限まで、core の実際の効き方と一致する", () => {
  for (const p of PASSIVES) for (let n = 1; n <= p.max; n++) {
    const ids = times(p.id, n);
    const [row] = passiveRows(ids);
    if (p.effect === "plague" || p.effect === "wildfire") { // 数字のないもの: 毒か炎上が隣へ移ることだけ確かめる
      assert.equal(row.total, "");
      const s = fromAscii(["#####", "#@mm#", "#####"]);
      s.player.passives = ids;
      const [fallen, next] = s.monsters;
      Object.assign(fallen.ail, p.effect === "plague" ? { poison: 3 } : { burn: 3, burnStage: 1 });
      s.monsters = [next];
      plagueSpread(s, fallen, s.player);
      assert.ok((p.effect === "plague" ? next.ail.poison : next.ail.burn ?? 0) > 0);
      continue;
    }
    const shown = Number(/\d+/.exec(row.total)?.[0]);
    const real = MEASURED[p.effect](ids);
    assert.ok(Math.abs(shown - real) < 0.06, `${p.name} ${n} 個: 表 ${row.total}、実際 ${real}`);
    assert.equal(row.total.startsWith("−"), ["haste", "ailGuard", "rhythm"].includes(p.effect), `${p.name}: 減るものだけ −`);
    assert.equal(row.mark, n === p.max ? "最大" : `${n}/${p.max}`);
  }
});

test("上限と下限を超えて持っていても、合計は実際に効く量で止まる", () => {
  assert.equal(passiveRows(times("ailGuard", 9))[0].total, "−50%");
  assert.equal(passiveRows(times("nushiCall", 9))[0].total, "3 倍");
});

/** 出した説明を覚えるツールチップ @returns {{ tips: Map<any, () => string>, tooltip: any }} */
function fakeTooltip() {
  const tips = new Map();
  return { tips, tooltip: { attach: (/** @type {any} */ el, /** @type {() => string} */ content) => { tips.set(el, content); }, attachArea() {}, hide() {} } };
}
const plain = (/** @type {string} */ t) => t.replace(/[\u200b\u2060]/g, "").replaceAll("\u00a0", " ");

/** ステータスを開く @param {ReturnType<typeof field>} state @param {"player" | number} target */
function openSheet(state, target) {
  const { tips, tooltip } = fakeTooltip();
  const overlay = createOverlay(() => {}, tooltip);
  const root = /** @type {any} */ (overlay.element);
  overlay.update(state, { sheet: { target, confirming: null }, compare: null, equipPick: null, givePick: null });
  const all = /** @type {any[]} */ (root.all());
  return { text: /** @type {string} */ (root.textContent), tips, sections: all.map((e) => e.dataset.sheetSection).filter(Boolean), rows: all.filter((e) => e.dataset.passive) };
}

test("主人公のステータスには技の一覧がなく、仲間のステータスには名前・待ち・説明が出る", () => {
  const s = field([]);
  s.player.skills = [{ id: "needle", cd: 0 }];
  s.allies[0].skills = [{ id: "shell", cd: 3 }, { id: "soothe", cd: 0 }];
  const hero = openSheet(s, "player");
  assert.deepEqual(hero.sections, ["装備", "パッシブ", "冒険の記録"], "一時的な効果がなければ、見出しも出さない");
  assert.ok(!hero.text.includes(skillById("needle").name));
  const ally = openSheet(s, s.allies[0].id);
  assert.ok(ally.sections.includes("スキル"));
  for (const t of [skillById("shell").name, "あと 3", skillById("shell").desc, skillById("soothe").name, "使える"]) assert.ok(plain(ally.text).includes(t), t);
  s.charm = true;
  assert.ok(openSheet(s, "player").sections.includes("一時的な効果"));
});

test("パッシブが 0 個なら「まだない」、全種類なら 1 つずつ行になり、行から全文を見られる", () => {
  const none = openSheet(field([]), "player");
  assert.equal(none.rows.length, 0);
  assert.match(none.text, /まだない/);
  const { rows, tips } = openSheet(field(PASSIVES.flatMap((p) => times(p.id, p.max))), "player");
  assert.deepEqual(rows.map((r) => r.dataset.passive), PASSIVES.map((p) => p.id));
  rows.forEach((row, i) => {
    assert.ok(plain(tips.get(row)?.() ?? "").includes(PASSIVES[i].desc), PASSIVES[i].name);
    assert.equal(row.tabIndex, 0, "キーで選べる");
  });
});

test("スキルのボタンの説明に、名前・効果・相性・待ちターンの残りが出る", () => {
  const { tips, tooltip } = fakeTooltip();
  const bar = createSkillBar(() => {}, tooltip);
  const contents = [...tips.values()];
  for (const { id } of HERO_SKILLS.learn) for (const cd of [0, 4]) {
    const s = field([]);
    s.player.skills = [{ id, cd }];
    bar.update(s, null);
    const tip = plain(contents[0]());
    assert.ok(tip.includes(skillById(id).name) && tip.includes(heroDesc(skillById(id))), id);
    assert.equal(tip.includes("あと 4 ターン"), cd > 0, `${id} ${cd}`);
  }
});

test("折り返してよい印: 句読点のあとと、かっこの前に必ず入り、語の途中には入らない", () => {
  const text = phrases("攻撃が上がる（会心も）。まだ毒でない、クールタイムの敵");
  assert.match(text, /\u200b（/);
  assert.match(text, /。\u200bまだ/);
  assert.match(text, /、\u200bクールタイム/);
  assert.equal(plain(text), "攻撃が上がる（会心も）。まだ毒でない、クールタイムの敵");
  for (const p of PASSIVES) assert.equal(plain(phrases(p.desc)), p.desc);
});

