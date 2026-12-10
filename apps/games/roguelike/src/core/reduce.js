// ゲームの状態遷移。純粋関数: 入力 state を変えず、同じ state と action からは同じ結果を返す。
import { createRng } from "@kit/rng";
import { isDir, step } from "@kit/grid";
import { MESSAGES } from "../data/messages.js";
import { DOUBLE_ACTION_RATIO, PLAYER, SPAWN } from "../data/rules.js";
import { generateDungeon, randomPointInRoom } from "./dungeon.js";
import { canMove } from "./map.js";
import { monsterStats, spawnMonster } from "./monster.js";
import { playerStats } from "./stats.js";
import { revealFrom } from "./vision.js";
import { monsterIndexAt, playerAttack, pushLog } from "./actions.js";
import { monsterTurn } from "./ai.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("@kit/rng").Rng} Rng */

/**
 * JSON にできるゲーム状態。
 * @typedef {object} GameState
 * @property {number} seed 冒険のシード
 * @property {number} rngState 乱数の状態（@kit/rng）
 * @property {number} floor 階
 * @property {number} turn 経過ターン
 * @property {"playing" | "dead"} status
 * @property {import("./dungeon.js").DungeonMap} map
 * @property {number[]} seen 既知マップ（行優先、1 = 見たことがある）
 * @property {{ x: number, y: number, level: number, hp: number }} player
 * @property {import("./monster.js").Monster[]} monsters 出現順
 * @property {number} nextId 次に出すモンスターの id
 * @property {number} kills 倒した数
 * @property {string[]} log 古い順
 */

/**
 * @typedef {{ type: "move", dir: Dir } | { type: "wait" } | { type: "restart", seed: number }} Action
 * restart はゲームオーバー中だけ有効
 */

/**
 * 新しい冒険を始める。
 * @param {number} seed
 * @returns {GameState}
 */
export function createGame(seed) {
  const rng = createRng(seed);
  const map = generateDungeon(rng);
  const pos = randomPointInRoom(rng, rng.pick(map.rooms));
  const level = PLAYER.startLevel;
  /** @type {GameState} */
  const state = {
    seed: seed >>> 0, rngState: 0, floor: 1, turn: 0, status: "playing", map,
    seen: new Array(map.width * map.height).fill(0),
    player: { x: pos.x, y: pos.y, level, hp: playerStats(level).hp },
    monsters: [], nextId: 1, kills: 0, log: [],
  };
  for (let i = 0; i < SPAWN.initial; i++) addMonster(state, rng);
  state.seen = revealFrom(state.seen, map, state.player);
  pushLog(state, MESSAGES.arrive(state.floor));
  state.rngState = rng.getState();
  return state;
}

/**
 * action を適用した次の状態。進めない移動や不明な action は同じ state をそのまま返す（ターンを消費しない）。
 * @param {GameState} state
 * @param {Action} action
 * @returns {GameState}
 */
export function reduce(state, action) {
  if (state.status === "dead") {
    return action.type === "restart" && Number.isFinite(action.seed) ? createGame(action.seed) : state;
  }
  switch (action.type) {
    case "move": {
      if (!isDir(action.dir)) return state;
      const to = step(state.player, action.dir);
      const index = monsterIndexAt(state, to);
      if (!canMove(state.map, state.player, action.dir)) return state;
      return playTurn(state, (draft, rng) => {
        if (index >= 0) playerAttack(draft, rng, index);
        else { draft.player.x = to.x; draft.player.y = to.y; }
      });
    }
    case "wait":
      return playTurn(state, () => {});
    default:
      return state;
  }
}

/**
 * 1 ターン進める: プレイヤー → 敵（出現順）→ 2 回行動の敵の 2 回目 → 追加出現 → 既知マップ更新。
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
      if (draft.status === "dead") break;
      if (pass && !fastIds.has(m.id)) continue;
      monsterTurn(draft, rng, m);
    }
  }

  draft.turn += 1;
  if (draft.status === "playing" && draft.turn % SPAWN.interval === 0 && draft.monsters.length < SPAWN.max) {
    addMonster(draft, rng);
  }
  draft.seen = revealFrom(draft.seen, draft.map, draft.player);
  draft.rngState = rng.getState();
  return draft;
}

/**
 * 出せる場所があれば 1 体追加する。
 * @param {GameState} draft
 * @param {Rng} rng
 */
function addMonster(draft, rng) {
  const m = spawnMonster(rng, draft);
  if (!m) return;
  draft.monsters.push(m);
  draft.nextId += 1;
}

/**
 * 1 ターン分だけ書き換えてよい複製。map と seen は書き換えないので共有する（seen は revealFrom が新しい配列を返す）。
 * @param {GameState} state
 * @returns {GameState}
 */
function copyState(state) {
  return {
    ...state,
    player: { ...state.player },
    monsters: state.monsters.map((m) => ({ ...m, goal: m.goal && { ...m.goal } })),
    log: state.log.slice(),
  };
}
