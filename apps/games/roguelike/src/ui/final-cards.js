// 最終パーティーのカード（GD 261 章）: 終了画面と冒険の記録で共通。1 体 1 枚で、絵・名前・Lv・ランク・クラス・装備（記録では技も）。見た目は ending.css。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { monsterName } from "../core/monster.js";
import { rankOf } from "../core/stats.js";
import { classById } from "../data/classes.js";
import { END_TEXT as T, FINAL_ART } from "../data/ending.js";
import { HERO_CHOICES, HERO_LOOK } from "../data/hero-look.js";
import { ITEMS } from "../data/items.js";
import { MESSAGES } from "../data/messages.js";
import { RANK_COLORS } from "../data/monster-card.js";
import { EQUIP_SLOTS } from "../data/rules.js";
import { SKILLS } from "../data/skills.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { PORTRAIT_MARGIN } from "../data/ss-aura.js";
import { heroPortrait } from "./hero.js";
import { allyPortrait, monsterPortrait } from "./monster-portrait.js";
import { setPhrases } from "./phrase.js";
import { makePixelated } from "./sprite-cache.js";

/** @typedef {import("../core/final-party.js").FinalParty} FinalParty */
/** @typedef {import("../core/final-party.js").FinalHero} FinalHero */
/** @typedef {import("../core/final-party.js").FinalAlly} FinalAlly */

/** クラス名と文つきの要素 @param {string} name @param {string} [text] @param {string} [tag] @returns {HTMLElement} */
export function part(name, text = "", tag = "div") {
  const el = document.createElement(tag);
  el.className = name;
  el.textContent = text;
  return el;
}

/** 主人公の絵。仲間の絵と同じ大きさの枠の中央に置く @param {FinalHero} hero @param {number} scale */
function heroPicture(hero, scale) {
  const look = HERO_CHOICES.find((c) => c.id === hero.hero)?.id ?? HERO_LOOK.default;
  const { rows, palette } = heroPortrait({ weapon: null, armor: null, accessory: null, ...hero.equipment }, look);
  const canvas = createSpriteCanvas(rows, palette, Math.max(1, Math.round((SPRITE_SIZE * scale) / rows.length)));
  makePixelated(canvas);
  const frame = part("end-hero", "", "span");
  const side = `${(SPRITE_SIZE + PORTRAIT_MARGIN * 2) * scale}px`;
  Object.assign(frame.style, { width: side, height: side });
  frame.setAttribute("aria-hidden", "true");
  frame.append(canvas);
  return frame;
}

/** 知らない id（あとからなくなったもの）は、そのまま出す @param {readonly { id: string, name: string }[]} list @param {readonly string[]} ids */
const names = (list, ids) => ids.map((id) => list.find((x) => x.id === id)?.name ?? id);

/** 見出しと、1 つ 1 行の名前 @param {string} label @param {string[]} rows */
function group(label, rows) {
  const el = part("end-group");
  el.append(part("end-label", label), ...(rows.length ? rows : [T.none]).map((row) => setPhrases(part("end-item"), row)));
  return el;
}

/** @param {string} name @param {HTMLElement} picture @param {HTMLElement[]} tags @param {FinalHero | FinalAlly} who @param {boolean} skills */
function card(name, picture, tags, who, skills) {
  const el = part("end-card");
  const row = part("end-tags");
  row.append(part("end-level", T.level(who.level), "span"), ...tags);
  el.append(picture, setPhrases(part("end-name"), name), row,
    group(T.gear, names(ITEMS, EQUIP_SLOTS.flatMap((slot) => who.equipment[slot] ?? []))), ...(skills ? [group(T.skills, names(SKILLS, who.skills))] : []));
  return el;
}

/** @param {FinalAlly} ally @param {boolean} skills */
function allyCard(ally, skills) {
  const rank = rankOf(ally.ivs), role = classById(ally.role)?.name;
  const badge = part("end-badge", T.rank(rank), "span");
  badge.style.color = RANK_COLORS[rank];
  const el = card(monsterName(ally), allyPortrait(/** @type {import("../core/monster.js").Ally} */ (/** @type {unknown} */ (ally)), FINAL_ART.card), [badge, ...(role ? [part("end-badge end-role", role, "span")] : [])], ally, skills);
  if (ally.fallen) {
    el.dataset.fallen = "";
    el.append(setPhrases(part("end-fallen"), T.fallen));
  }
  if (ally.swallowed) el.append(setPhrases(part("end-swallowed"), T.swallowed));
  return el;
}

/**
 * 最終パーティーのカードの並び。
 * @param {FinalParty} party @param {{ skills?: boolean }} [options] skills は技の名前も出すか
 * @returns {HTMLElement}
 */
export function createFinalCards({ hero, allies }, { skills = false } = {}) {
  const box = part("end-party"), list = part("end-cards");
  list.append(card(hero.name ?? MESSAGES.you, heroPicture(hero, FINAL_ART.card), [], hero, skills), ...allies.map((ally) => allyCard(ally, skills)));
  box.append(list);
  return box;
}

/** 記録の閉じた行に並べる小さい絵（動く光は付けない） @param {FinalParty} party @returns {HTMLElement} */
export function createFinalRow({ hero, allies }) {
  const el = part("run-party", "", "span");
  el.append(heroPicture(hero, FINAL_ART.row), ...allies.map((ally) => {
    const picture = monsterPortrait(ally, FINAL_ART.row);
    if (ally.fallen) picture.dataset.fallen = "";
    return picture;
  }));
  return el;
}
