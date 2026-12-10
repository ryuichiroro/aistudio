// ゲームの状態遷移。純粋関数: 入力 state を変えず、同じ state と action からは同じ結果を返す。
import { createRng } from "@kit/rng";
import { isDir, step } from "@kit/grid";
import { TILE } from "../data/dungeon.js";
import { DOUBLE_ACTION_RATIO, FLOORS, PLAYER, SATIETY, SPAWN } from "../data/rules.js";
import { canMove, tileAt } from "./map.js";
import { monsterStats } from "./monster.js";
import { playerStats } from "./stats.js";
import { revealFrom } from "./vision.js";
import { monsterIndexAt, playerAttack } from "./actions.js";
import { monsterTurn } from "./ai.js";
import { addMonster, enterFloor } from "./floor.js";
import { pickUp, useItem } from "./items.js";
import { tickSurvival } from "./survival.js";
import { attackDir } from "./command.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("@kit/rng").Rng} Rng */

/**
 * プレイヤー。
 * @typedef {object} Player
 * @property {number} x
 * @property {number} y
 * @property {number} level
 * @property {number} hp
 * @property {number} exp 累計経験値
 * @property {number} satiety 満腹度
 * @property {number} regen 自然回復の端数（REGEN.fullTurns たまると HP +1）
 */

/**
 * JSON にできるゲーム状態。
 * @typedef {object} GameState
 * @property {number} seed 冒険のシード
 * @property {number} rngState 乱数の状態（@kit/rng）
 * @property {number} floor 階
 * @property {number} turn 経過ターン
 * @property {"playing" | "dead" | "cleared"} status
 * @property {import("./dungeon.js").DungeonMap} map 階段は tiles の TILE.stairs
 * @property {number[]} seen 既知マップ（行優先、1 = 見たことがある）
 * @property {Player} player
 * @property {import("./monster.js").Monster[]} monsters 出現順
 * @property {import("./items.js").FloorItem[]} items 床のアイテム
 * @property {string[]} inventory 持ち物（アイテム id、拾った順）
 * @property {number} recruitBonus この階の仲間率の加算（招き笛。P4 で使う）
 * @property {number} nextId 次に出すモンスターの id
 * @property {number} kills 倒した数
 * @property {string[]} log 古い順
 */

/**
 * @typedef {{ type: "move", dir: Dir }
 *   | { type: "wait" }
 *   | { type: "descend" }
 *   | { type: "use", index: number }
 *   | { type: "attack", id: number }
 *   | { type: "restart", seed: number }} Action
 * descend は階段の上でだけ、attack は隣の見えているモンスターにだけ、restart は冒険が終わったあとだけ有効
 */

/**
 * 新しい冒険を始める。
 * @param {number} seed
 * @returns {GameState}
 */
export function createGame(seed) {
  const rng = createRng(seed);
  const level = PLAYER.startLevel;
  /** @type {GameState} */
  const state = {
    seed: seed >>> 0, rngState: 0, floor: 1, turn: 0, status: "playing",
    map: { width: 0, height: 0, tiles: [], rooms: [] }, seen: [],
    player: { x: 0, y: 0, level, hp: playerStats(level).hp, exp: 0, satiety: SATIETY.start, regen: 0 },
    monsters: [], items: [], inventory: [], recruitBonus: 0, nextId: 1, kills: 0, log: [],
  };
  enterFloor(state, rng);
  state.rngState = rng.getState();
  return state;
}

/**
 * action を適用した次の状態。行えない action や不明な action は同じ state をそのまま返す（ターンを消費しない）。
 * @param {GameState} state
 * @param {Action} action
 * @returns {GameState}
 */
export function reduce(state, action) {
  if (state.status !== "playing") {
    return action.type === "restart" && Number.isFinite(action.seed) ? createGame(action.seed) : state;
  }
  switch (action.type) {
    case "move": {
      if (!isDir(action.dir) || !canMove(state.map, state.player, action.dir)) return state;
      const to = step(state.player, action.dir);
      const index = monsterIndexAt(state, to);
      return playTurn(state, (draft, rng) => {
        if (index >= 0) { playerAttack(draft, rng, index); return; }
        draft.player.x = to.x;
        draft.player.y = to.y;
        pickUp(draft);
      });
    }
    case "attack": {
      const dir = attackDir(state, action.id);
      return dir ? reduce(state, { type: "move", dir }) : state;
    }
    case "wait":
      return playTurn(state, () => {});
    case "use":
      if (!Number.isInteger(action.index) || action.index < 0 || action.index >= state.inventory.length) return state;
      return playTurn(state, (draft) => useItem(draft, action.index));
    case "descend": {
      if (tileAt(state.map, state.player) !== TILE.stairs || state.floor >= FLOORS.last) return state;
      const draft = copyState(state);
      const rng = createRng(state.rngState);
      draft.floor += 1;
      enterFloor(draft, rng);
      draft.rngState = rng.getState();
      return draft;
    }
    default:
      return state;
  }
}

/**
 * 1 ターン進める: プレイヤー → 敵（出現順）→ 2 回行動の敵の 2 回目 → 満腹度と自然回復 → 追加出現 → 既知マップ更新。
 * @param {GameState} state
 * @param {(draft: GameState, rng: Rng) => void} playerAction
 * @returns {GameState}
 */
function playTurn(state, playerAction) {
  const draft = copyState(state);
  const rng = createRng(state.rngState);
  playerAction(draft, rng);

  const fastIds = new Set(draft.monsters
    .filter((m) => monsterStats(m).spd >= playerStats(draft.player.level).spd * DOUBLE_ACTION_RATIO)
    .map((m) => m.id));
  for (const pass of [false, true]) {
    for (const m of draft.monsters.slice()) {
      if (draft.status !== "playing") break;
      if (pass && !fastIds.has(m.id)) continue;
      monsterTurn(draft, rng, m);
    }
  }

  draft.turn += 1;
  if (draft.status === "playing") tickSurvival(draft);
  if (draft.status === "playing" && draft.turn % SPAWN.interval === 0 && draft.monsters.length < SPAWN.max) {
    addMonster(draft, rng);
  }
  draft.seen = revealFrom(draft.seen, draft.map, draft.player);
  draft.rngState = rng.getState();
  return draft;
}

/**
 * 1 ターン分だけ書き換えてよい複製。map と seen は書き換えないので共有する（seen は新しい配列に差し替える）。
 * @param {GameState} state
 * @returns {GameState}
 */
function copyState(state) {
  return {
    ...state,
    player: { ...state.player },
    monsters: state.monsters.map((m) => ({ ...m, goal: m.goal && { ...m.goal } })),
    items: state.items.map((it) => ({ ...it })),
    inventory: state.inventory.slice(),
    log: state.log.slice(),
  };
}
