// モンスターの弾（data/waves.js）: 1 弾 1 ファイルの書き漏れ・重複・一覧への足し忘れ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { CLASSES, RECOMMENDED_CLASS } from "../src/data/classes.js";
import { DEX_DESC } from "../src/data/dex.js";
import { SPECIES } from "../src/data/monsters.js";
import { NUSHI_SKILLS } from "../src/data/nushi.js";
import { ELEMENTS, SKILL_ELEMENTS } from "../src/data/skill-fx.js";
import { LEARNSETS, SKILLS } from "../src/data/skills.js";
import { TRICK_SKILLS } from "../src/data/skills3.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { WAVES, WAVE_SPECIES, isSupportOnly, tablesOf } from "../src/data/waves.js";
import { LEGEND_WAVE } from "../src/data/waves/legend.js";

const DIR = new URL("../src/data/waves/", import.meta.url);
const files = await Promise.all(readdirSync(DIR).filter((f) => f.endsWith(".js")).sort().map(async (file) => ({ file, exported: Object.values(await import(new URL(file, DIR).href)) })));

/** 2 回以上出る id @param {readonly { id: string }[]} list */
const repeated = (list) => [...new Set(list.map((x) => x.id).filter((id, i, all) => all.indexOf(id) !== i))];

/** 弾の書き漏れを「種族: 欠けたもの」で並べる @param {import("../src/data/waves.js").Wave} wave */
function gaps(wave) {
  const skill = (/** @type {string} */ id) => SKILLS.some((k) => k.id === id) || (wave.skills ?? []).some((k) => k.skill.id === id);
  const out = wave.monsters.flatMap((m) => {
    const s = { ...m.species, ...wave.common };
    return Object.entries({
      "出現階（floors）": s.floors,
      "ぬしの技（nushi.skill）": m.nushi?.skill,
      "ぬしの技の属性（nushi.element）": ELEMENTS[m.nushi?.element],
      "習得（learn）": m.learn?.length && m.learn.every((c) => skill(c.id)),
      "攻撃の個性（trick）": m.trick === null || TRICK_SKILLS.some((k) => k.id === m.trick?.id),
      "説明（desc）": m.desc,
      "絵（sprites）": wave.sprites?.[s.id],
      "クラス（role）": CLASSES.some((c) => c.id === m.role),
    }).filter(([, ok]) => !ok).map(([part]) => `${s.id}: ${part}`);
  });
  return [...out, ...(wave.skills ?? []).filter((k) => !ELEMENTS[k.element]).map((k) => `${k.skill.id}: 技の属性（element）`)];
}

test("種族 ID と技 ID は、弾をまたいでも重ならない", () => {
  assert.deepEqual(repeated(SPECIES), [], "重なった種族 ID");
  assert.deepEqual(repeated(SKILLS), [], "重なった技 ID");
});

test("弾のファイルは、技・習得・属性・説明・絵・クラスが全員分そろっている", () => {
  for (const { file, exported } of files) for (const wave of exported) assert.deepEqual(gaps(wave), [], `waves/${file} に欠けているもの`);
});

test("書き漏れの検査は、どの種族の何が欠けたかを言う", () => {
  const [first, ...rest] = LEGEND_WAVE.monsters;
  const id = first.species.id;
  const without = (/** @type {object} */ change) => gaps({ ...LEGEND_WAVE, monsters: [/** @type {any} */ ({ ...first, ...change }), ...rest] });
  assert.deepEqual(without({}), []);
  assert.deepEqual(without({ nushi: undefined }), [`${id}: ぬしの技（nushi.skill）`, `${id}: ぬしの技の属性（nushi.element）`]);
  assert.deepEqual(without({ nushi: { skill: first.nushi.skill } }), [`${id}: ぬしの技の属性（nushi.element）`]);
  assert.deepEqual(without({ learn: undefined }), [`${id}: 習得（learn）`]);
  assert.deepEqual(without({ trick: undefined }), [`${id}: 攻撃の個性（trick）`]);
  assert.deepEqual(without({ desc: undefined }), [`${id}: 説明（desc）`]);
  assert.deepEqual(gaps({ ...LEGEND_WAVE, sprites: { ...LEGEND_WAVE.sprites, [id]: /** @type {any} */ (undefined) } }), [`${id}: 絵（sprites）`]);
  assert.doesNotThrow(() => tablesOf({ ...LEGEND_WAVE, monsters: [/** @type {any} */ ({ species: first.species })] }), "欠けていても読み込みでは止まらず、上の検査まで進む");
});

test("data/waves/ のファイルは、どれも一覧 WAVES に入っている", () => {
  assert.ok(files.length > 0);
  for (const { file, exported } of files) {
    assert.ok(exported.length > 0, `waves/${file} が弾を export していない`);
    for (const wave of exported) assert.ok(WAVES.some((t) => t.wave === wave), `waves/${file} が data/waves.js の WAVES にない`);
  }
});

test("一覧の弾は、前の形のファイルの分も全部の表に入る", () => {
  const missing = WAVE_SPECIES.flatMap((s) => Object.entries({
    種族: SPECIES.includes(s), 習得: LEARNSETS[s.id]?.learn.length, ぬしの技: SKILLS.some((k) => k.id === NUSHI_SKILLS[s.id]),
    属性: SKILL_ELEMENTS[NUSHI_SKILLS[s.id]], 説明: DEX_DESC[s.id], 絵: MONSTER_SPRITES[s.id], クラス: RECOMMENDED_CLASS[s.id],
  }).filter(([, ok]) => !ok).map(([part]) => `${s.id}: ${part}`));
  assert.deepEqual(missing, []);
  for (const m of LEGEND_WAVE.monsters) {
    assert.deepEqual(LEARNSETS[m.species.id].learn, [...m.learn, ...(m.trick ? [m.trick] : [])], m.species.id);
    assert.equal(isSupportOnly(m.species.id), m.trick === null, m.species.id);
  }
});
