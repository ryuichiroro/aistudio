// ゲームの状態遷移。純粋関数: 入力 state を変えず、同じ state と action からは同じ結果を返す。
import { createRng } from "@kit/rng";
import { chebyshev, isDir, step } from "@kit/grid";
import { TILE } from "../data/dungeon.js";
import { ALLY_MOVE, DOUBLE_ACTION_RATIO, FLOORS, PLAYER, SATIETY, SPAWN } from "../data/rules.js";
import { canMove, tileAt } from "./map.js";
import { monsterStats } from "./monster.js";
import { playerStats } from "./stats.js";
import { revealFrom } from "./vision.js";
import { playerAttack } from "./actions.js";
import { allyTurn, enemyTurn } from "./ai.js";
import { allyIndexAt, monsterIndexAt, stairsSealed } from "./units.js";
import { answerOffer, canAnswer, farewell, warpStrayAllies } from "./allies.js";
import { canEquip, emptyEquipment, equip, unequip, wearerOf } from "./equipment.js";
import { addMonster, doorwayOf, enterFloor, meetBoss } from "./floor.js";
import { pushLog } from "./log.js";
import { MESSAGES } from "../data/messages.js";
import { answerLearn, noAilments, tickStatus } from "./skills.js";
import { unitPower } from "./effective.js";
import { canDrop, canPickUp, canUse, dropItem, pickUp, useItem } from "./items.js";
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
 * @property {import("./equipment.js").Equipment} equipment 装備（P9 で使う）
 * @property {import("./skills.js").Ailments} ail 敵のスキルによる状態異常（GD 16 章）
 * @property {import("./skills.js").Buff | null} buff 仲間のスキルによる能力アップ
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
 * @property {import("./monster.js").Monster[]} monsters 敵（出現順）
 * @property {import("./monster.js").Ally[]} allies 仲間（加わった順、最大 RECRUIT.maxAllies）
 * @property {import("./allies.js").Offer | null} offer 仲間に加わりたがっている個体（返事待ち。その間はほかの行動をしない）
 * @property {import("./items.js").FloorItem[]} items 床のアイテム
 * @property {string[]} inventory 持ち物（アイテム id、拾った順）
 * @property {number} recruitBonus この階の仲間率の加算（招き笛。P4 で使う）
 * @property {number} nextId 次に出すモンスターの id
 * @property {number} kills 倒した数
 * @property {number} recruits 仲間にした数
 * @property {string[]} log 古い順
 * @property {import("./log.js").GameEvent[]} events 直前の reduce で起きた事実（演出の材料。reduce のたびに作り直す）
 * @property {import("./dungeon.js").Room | null} bossRoom ボスのいる部屋（最後の階だけ）
 * @property {boolean} bossMet ボス部屋に入ったか（入ったときの台詞は 1 回だけ）
 * @property {boolean} stairsPrompt 階段に乗った直後の確認（進む / とどまる）を出しているか
 * @property {{ turns: number, rate: number } | null} boost 奮い立ち（残りターンと攻撃の倍率。自分と仲間に効く）
 * @property {import("./skills.js").SkillOffer | null} skillOffer 4 つ埋まった仲間が新しいスキルを覚えようとしている（返事待ち）
 * @property {Point[]} trail プレイヤーが通った跡（新しい順、最大 ALLY_MOVE.trailLength マス。階に入ると空）
 */

/**
 * @typedef {{ type: "move", dir: Dir }
 *   | { type: "wait" }
 *   | { type: "descend" }
 *   | { type: "use", index: number, dir?: Dir }
 *   | { type: "pickup" } | { type: "drop", index: number }
 *   | { type: "equip", index: number, target: "player" | number }
 *   | { type: "unequip", target: "player" | number, slot: import("./equipment.js").EquipSlot }
 *   | { type: "attack", id: number }
 *   | { type: "recruit", accept: boolean, replace?: number }
 *   | { type: "farewell", id: number }
 *   | { type: "stay" }
 *   | { type: "learn", forget: number | null }
 *   | { type: "skillToggle", id: number }
 *   | { type: "restart", seed: number }} Action
 * descend は階段の上でだけ、attack は隣の見えている敵にだけ、recruit は申し出があるときだけ（そのときはほかの行動は無効）、restart は冒険が終わったあとだけ有効。
 * recruit で満員のときに加えるなら replace（別れる仲間の id）が要る。recruit と farewell（id の仲間と別れる）はターンを使わない。
 * use は投げるアイテムなら dir が要り、装備品には使えない（equip で着ける）。equip / unequip は 1 ターン使う（外せないときはログだけでターンを使わない）。
 * learn は仲間がスキルを覚えようとしているときだけ（そのときはほかの行動は無効。forget 番目を忘れて覚える、null なら覚えない）。skillToggle は id の仲間の「スキルを使う」を切り替える。どちらもターンを使わない。
 * プレイヤーが眠っている間は、ターンを使う行動はどれも眠ったまま 1 ターン過ぎる。足止め中の移動（攻撃でないもの）は動けずに 1 ターン過ぎる。
 * descend は中ボスがいる間（階段の封印中）はログを出すだけでターンを使わない。stay は階段の確認を閉じる（ターンを使わない）。確認中にほかの行動をすると、確認を閉じてからその行動をする
 */

/** プレイヤーが眠っていると、眠ったまま 1 ターン過ぎる行動 @type {readonly Action["type"][]} */
const TURN_ACTIONS = Object.freeze(["move", "wait", "use", "equip", "attack", "pickup", "drop"]);

/**
 * 新しい冒険を始める。options は開発用（?debug=boss）: startFloor の階から、startLevel の Lv で、nearBoss ならボス部屋の入口に立って始める。
 * @param {number} seed
 * @param {{ startFloor?: number, startLevel?: number, nearBoss?: boolean }} [options]
 * @returns {GameState}
 */
export function createGame(seed, options = {}) {
  const rng = createRng(seed);
  const level = options.startLevel ?? PLAYER.startLevel;
  /** @type {GameState} */
  const state = {
    seed: seed >>> 0, rngState: 0, floor: options.startFloor ?? 1, turn: 0, status: "playing",
    map: { width: 0, height: 0, tiles: [], rooms: [] }, seen: [],
    player: { x: 0, y: 0, level, hp: playerStats(level).hp, exp: 0, satiety: SATIETY.start, regen: 0, equipment: emptyEquipment(), ail: noAilments(), buff: null },
    monsters: [], allies: [], offer: null, items: [], inventory: [], recruitBonus: 0, nextId: 1, kills: 0, recruits: 0, log: [],
    events: [], bossRoom: null, bossMet: false, stairsPrompt: false, boost: null, trail: [], skillOffer: null,
  };
  enterFloor(state, rng);
  const door = options.nearBoss && state.bossRoom ? doorwayOf(state.map, state.bossRoom) : null;
  if (door) {
    state.player.x = door.x;
    state.player.y = door.y;
    state.seen = revealFrom(state.seen, state.map, door);
  }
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
  if (state.skillOffer) {
    if (action.type !== "learn") return state;
    const draft = copyState(state);
    answerLearn(draft, action.forget);
    return draft;
  }
  if (state.offer) {
    if (action.type !== "recruit" || !canAnswer(state, action.accept === true, action.replace)) return state;
    const draft = copyState(state);
    answerOffer(draft, action.accept === true, action.replace);
    return draft;
  }
  if (state.stairsPrompt && action.type !== "descend") {
    const closed = { ...state, stairsPrompt: false, events: [] };
    if (action.type === "stay") return closed;
    const next = reduce(closed, action);
    return next === closed ? state : next;
  }
  if (state.player.ail.sleep > 0 && TURN_ACTIONS.includes(action.type)) {
    return playTurn(state, (draft) => { draft.player.ail.sleep -= 1; pushLog(draft, MESSAGES.asleep(MESSAGES.you)); });
  }
  switch (action.type) {
    case "move": {
      if (!isDir(action.dir) || !canMove(state.map, state.player, action.dir)) return state;
      const to = step(state.player, action.dir);
      const index = monsterIndexAt(state, to);
      const allyIndex = allyIndexAt(state, to);
      if (index < 0 && state.player.ail.bind > 0) return playTurn(state, (draft) => pushLog(draft, MESSAGES.bound(MESSAGES.you)));
      return playTurn(state, (draft, rng) => {
        if (index >= 0) { playerAttack(draft, rng, index); return; }
        if (allyIndex >= 0) { draft.allies[allyIndex].x = draft.player.x; draft.allies[allyIndex].y = draft.player.y; }
        draft.player.x = to.x;
        draft.player.y = to.y;
        pickUp(draft);
        draft.stairsPrompt = tileAt(draft.map, to) === TILE.stairs && draft.floor < FLOORS.last;
      });
    }
    case "attack": {
      const dir = attackDir(state, action.id);
      return dir ? reduce(state, { type: "move", dir }) : state;
    }
    case "wait":
      return playTurn(state, () => {});
    case "use":
      if (!canUse(state, action.index, action.dir)) return state;
      return playTurn(state, (draft, rng) => useItem(draft, rng, action.index, action.dir));
    case "pickup":
      return canPickUp(state) ? playTurn(state, pickUp) : state;
    case "drop":
      return canDrop(state, action.index) ? playTurn(state, (draft) => dropItem(draft, action.index)) : state;
    case "equip":
      if (!canEquip(state, action.index, action.target)) return state;
      return playTurn(state, (draft) => equip(draft, action.index, action.target));
    case "unequip": {
      const unit = wearerOf(state, action.target);
      if (!unit || !unit.equipment[action.slot]) return state;
      const draft = copyState(state);
      if (!unequip(draft, action.target, action.slot)) return draft; // いっぱいで外せない: ログだけ
      return playTurn(state, (d) => { unequip(d, action.target, action.slot); });
    }
    case "skillToggle": {
      const i = state.allies.findIndex((a) => a.id === action.id);
      if (i < 0) return state;
      const draft = copyState(state);
      draft.allies[i].useSkills = !draft.allies[i].useSkills;
      return draft;
    }
    case "farewell": {
      if (!state.allies.some((a) => a.id === action.id)) return state;
      const draft = copyState(state);
      farewell(draft, action.id);
      return draft;
    }
    case "descend": {
      if (tileAt(state.map, state.player) !== TILE.stairs || state.floor >= FLOORS.last) return state;
      if (stairsSealed(state)) { // 中ボスが生きている: ログで知らせるだけ（ターンを使わない）
        const sealed = copyState(state);
        sealed.stairsPrompt = false;
        pushLog(sealed, MESSAGES.stairsSealed);
        return sealed;
      }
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
 * 1 ターン進める: プレイヤー → 仲間（加わった順）→ 敵（出現順）→ 2 回行動する者の 2 回目（仲間 → 敵）
 * → はぐれた仲間のワープ → 満腹度と自然回復 → 追加出現 → 既知マップ更新。途中で倒れた仲間・敵はそれ以降動かない。
 * プレイヤーが動いたら、動く前のマスを通った跡 trail の先頭に足す（仲間の一列の追従に使う）。
 * @param {GameState} state
 * @param {(draft: GameState, rng: Rng) => void} playerAction
 * @returns {GameState}
 */
function playTurn(state, playerAction) {
  const draft = copyState(state);
  const rng = createRng(state.rngState);
  const start = { x: draft.player.x, y: draft.player.y };
  /** @type {Record<number, number>} 仲間の id → 一列の何番目に付くか（ターンの初めに主人公に近い順。同じ距離は加わった順） */
  const rank = {};
  draft.allies.map((a, i) => ({ id: a.id, d: chebyshev(a, start), i })).sort((p, q) => p.d - q.d || p.i - q.i).forEach((e, n) => { rank[e.id] = n; });
  playerAction(draft, rng);
  if (draft.player.x !== start.x || draft.player.y !== start.y) draft.trail = [start, ...draft.trail].slice(0, ALLY_MOVE.trailLength);
  meetBoss(draft);

  const fastSpd = playerStats(draft.player.level).spd * DOUBLE_ACTION_RATIO;
  const fastIds = new Set([...draft.allies, ...draft.monsters].filter((m) => monsterStats(m).spd >= fastSpd).map((m) => m.id));
  for (const second of [false, true]) {
    for (const a of draft.allies.slice().sort((p, q) => (rank[p.id] ?? 0) - (rank[q.id] ?? 0))) { // 列の前から動く
      if (draft.status !== "playing") break;
      if ((second && !fastIds.has(a.id)) || !draft.allies.includes(a)) continue;
      allyTurn(draft, rng, a, rank[a.id] ?? draft.allies.indexOf(a));
    }
    for (const m of draft.monsters.slice()) {
      if (draft.status !== "playing") break;
      if ((second && !fastIds.has(m.id)) || !draft.monsters.includes(m)) continue;
      enemyTurn(draft, rng, m);
    }
  }

  if (draft.status === "playing") warpStrayAllies(draft);
  draft.turn += 1;
  if (draft.status === "playing") tickSurvival(draft);
  if (draft.status === "playing") tickStatus(draft, (u) => unitPower(draft, u).hp);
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
    player: { ...state.player, equipment: { ...state.player.equipment }, ail: { ...state.player.ail } },
    monsters: state.monsters.map((m) => ({ ...m, goal: m.goal && { ...m.goal }, skills: m.skills.map((s) => ({ ...s })), ail: { ...m.ail } })), // home・buff は書き換えないので共有
    allies: state.allies.map((a) => ({ ...a, goal: a.goal && { ...a.goal }, equipment: { ...a.equipment }, skills: a.skills.map((s) => ({ ...s })), ail: { ...a.ail } })),
    offer: state.offer && { ...state.offer, ivs: { ...state.offer.ivs }, skills: state.offer.skills.map((s) => ({ ...s })) },
    items: state.items.map((it) => ({ ...it })),
    inventory: state.inventory.slice(),
    log: state.log.slice(),
    events: [],
  };
}
