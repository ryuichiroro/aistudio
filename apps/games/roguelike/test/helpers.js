// テスト用: 文字列の図から GameState を作る。
import { TILE } from "../src/data/dungeon.js";
import { PLAYER, SATIETY } from "../src/data/rules.js";
import { monsterStats } from "../src/core/monster.js";
import { playerStats } from "../src/core/stats.js";

/** 図の文字 → 種族 id */
const LEGEND = /** @type {Record<string, string>} */ ({ m: "mokori", u: "tsunousa", k: "karatoge", h: "hibachi", B: "ooguro" });

/**
 * # 壁、. 床、> 階段、@ プレイヤー、m/u/k/h/B モンスター（B はボス。Lv1、個体値 0、出現順は左上から）。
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
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = rows[y][x];
      if (c === "@") player = { x, y };
      if (LEGEND[c]) {
        const m = {
          id: monsters.length + 1, species: LEGEND[c], x, y, level: options.level ?? 1, hp: 0,
          ivs: { hp: iv, atk: iv, def: iv, spd: iv }, shiny: false, goal: null,
        };
        m.hp = monsterStats(m).hp;
        monsters.push(m);
      }
      tiles.push(c === "#" ? TILE.wall : c === ">" ? TILE.stairs : TILE.floor);
    }
  }
  return {
    seed: 1, rngState: options.rngState ?? 1, floor: 1, turn: 0, status: "playing",
    map: { width, height, tiles, rooms: options.rooms ?? [] },
    seen: new Array(width * height).fill(0),
    player: { ...player, level: PLAYER.startLevel, hp: playerStats(PLAYER.startLevel).hp, exp: 0, satiety: SATIETY.start, regen: 0 },
    monsters, items: [], inventory: [], recruitBonus: 0, nextId: monsters.length + 1, kills: 0, log: [],
  };
}
