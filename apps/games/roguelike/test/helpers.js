// テスト用: 文字列の図から GameState を作る。
import { TILE } from "../src/data/dungeon.js";
import { PLAYER, SATIETY } from "../src/data/rules.js";
import { monsterStats } from "../src/core/monster.js";
import { playerStats } from "../src/core/stats.js";
import { ITEMS, RARITIES, RARITY_RATES, itemWeight } from "../src/data/items.js";
import { emptyEquipment } from "../src/core/equipment.js";
import { reduce } from "../src/core/reduce.js";

/** 図の文字 → 種族 id */
const LEGEND = /** @type {Record<string, string>} */ ({ m: "mokori", u: "tsunousa", k: "karatoge", h: "hibachi", B: "ooguro" });
/** 図の文字 → 仲間の種族 id */
const ALLY_LEGEND = /** @type {Record<string, string>} */ ({ M: "mokori", U: "tsunousa", K: "karatoge", H: "hibachi" });

/**
 * # 壁、. 床、> 階段、@ プレイヤー、m/u/k/h/B 敵（B はボス）、M/U/K/H 仲間（大文字。経験値 0）。Lv・個体値は options（既定 Lv1・0）、並びは左上から。
 * @param {string[]} rows
 * @param {{ rooms?: { x: number, y: number, w: number, h: number }[], level?: number, ivs?: number, rngState?: number }} [options]
 * @returns {import("../src/core/reduce.js").GameState}
 */
export function fromAscii(rows, options = {}) {
  const height = rows.length;
  const width = rows[0].length;
  const iv = options.ivs ?? 0;
  /** @type {number[]} */
  const tiles = [];
  let player = { x: 0, y: 0 };
  /** @type {import("../src/core/monster.js").Monster[]} */
  const monsters = [];
  /** @type {import("../src/core/monster.js").Ally[]} */
  const allies = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = rows[y][x];
      if (c === "@") player = { x, y };
      if (LEGEND[c]) {
        const m = {
          id: monsters.length + 1, species: LEGEND[c], x, y, level: options.level ?? 1, hp: 0,
          ivs: { hp: iv, atk: iv, def: iv, spd: iv, luk: iv }, shiny: false, goal: null, sleep: 0, scale: 1, home: null, skills: [], ail: { sleep: 0, poison: 0, bind: 0 }, buff: null,
        };
        m.hp = monsterStats(m).hp;
        monsters.push(m);
      }
      if (ALLY_LEGEND[c]) {
        const a = {
          id: 100 + allies.length, species: ALLY_LEGEND[c], x, y, level: options.level ?? 1, hp: 0,
          ivs: { hp: iv, atk: iv, def: iv, spd: iv, luk: iv }, shiny: false, goal: null, sleep: 0, scale: 1, home: null, exp: 0, regen: 0, hidden: 0, equipment: emptyEquipment(),
          skills: [], ail: { sleep: 0, poison: 0, bind: 0 }, buff: null, useSkills: true, tactic: "together",
        };
        a.hp = monsterStats(a).hp;
        allies.push(a);
      }
      tiles.push(c === "#" ? TILE.wall : c === ">" ? TILE.stairs : TILE.floor);
    }
  }
  return {
    seed: 1, rngState: options.rngState ?? 1, floor: 1, turn: 0, status: "playing",
    map: { width, height, tiles, rooms: options.rooms ?? [] },
    seen: new Array(width * height).fill(0),
    player: { ...player, level: PLAYER.startLevel, hp: playerStats(PLAYER.startLevel).hp, exp: 0, satiety: SATIETY.start, regen: 0, equipment: emptyEquipment(), ail: { sleep: 0, poison: 0, bind: 0 }, buff: null, skills: [] },
    monsters, allies, offer: null, recruits: 0, items: [], inventory: [], recruitBonus: 0, nextId: monsters.length + 1, kills: 0, log: [],
    events: [], bossRoom: null, bossMet: false, stairsPrompt: false, boost: null, trail: [], skillOffer: null, midRoom: null, omen: false, retreat: { streak: 0, turns: 0 }, theme: "mossCave", candles: [],
  };
}

/**
 * 階段の上に立たせ、中ボスを取り除いた（封印を解いた）state。
 * @param {import("../src/core/reduce.js").GameState} s
 * @returns {import("../src/core/reduce.js").GameState}
 */
export function onOpenStairs(s) {
  const i = s.map.tiles.indexOf(TILE.stairs);
  const p = { x: i % s.map.width, y: Math.floor(i / s.map.width) };
  return { ...s, player: { ...s.player, ...p }, monsters: s.monsters.filter((m) => m.home === null) };
}

/** その階で item が出る割合（レア度の確率 × 同じレア度の中の重み） @param {typeof ITEMS[number]} item @param {number} floor */
export function oddsOf(item, floor) {
  const tier = (/** @type {typeof ITEMS[number]} */ i) => i.rarity ?? "common";
  const same = ITEMS.filter((i) => tier(i) === tier(item));
  return same.includes(item) ? (RARITY_RATES[floor - 1][RARITIES.indexOf(tier(item))] / 100) * (itemWeight(item, floor) / same.reduce((n, i) => n + itemWeight(i, floor), 0)) : 0;
}

/**
 * レベルアップの選択（GD 47 章）が残っていれば、先頭を選んで終わらせる（スキルの枠は空いている前提）。
 * @param {import("../src/core/reduce.js").GameState} state
 * @returns {import("../src/core/reduce.js").GameState}
 */
export function settle(state) {
  return state.levelChoice ? settle(reduce(state, { type: "choose", index: 0 })) : state;
}
