// 空腹で仲間がおいしそうに見えてくる演出（GD 236 章）: 前に見た様子（memory）と state から、心の声・幻・反応を決める。
// state は読むだけで、ゲームの乱数も使わない（どの文・どの仲間かは、シードとターン数から決める）。memory は画面の側が持ち、保存しない。
import { ALLY_SLOT, HUNGER_REACTIONS, HUNGER_RHYTHM, HUNGER_STAGE, HUNGER_VOICES, voiceLine } from "../data/hunger-mind.js";
import { speciesById } from "../data/monsters.js";
import { SATIETY } from "../data/rules.js";
import { distance } from "./body.js";
import { hungerStage } from "./hunger.js";
import { unitName } from "./unit-name.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** seed・turn は前に見た state、voiceTurn・phantomTurn は最後に出したターン、said は最後の文（名前を入れる前） @typedef {{ seed: number, turn: number, stage: number, voiceTurn: number, phantomTurn: number, said: string }} MindMemory */
/**
 * 1 回分の結果。voice は心の声、rose は段階が上がった、phantom は肉に見える仲間の id、reaction は仲間の吹き出し
 * @typedef {{ memory: MindMemory, stage: number, voice: string | null, rose: boolean, phantom: number | null, reaction: { id: number, text: string } | null }} MindStep
 */

/** シードとターンから決まる 0 以上の整数。salt で使い道ごとに変える @param {GameState} s @param {number} salt */
function pickNumber({ seed, turn }, salt) {
  let h = Math.imul((seed ^ Math.imul(turn + 1, 0x9e3779b1)) + salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** @template T @param {readonly T[]} list @param {number} n @returns {T | undefined} */
const at = (list, n) => list[n % list.length];

/**
 * state を見て、次に出すものを決める。初めて見たとき（始めた・途中セーブから・やり直しで戻った）は、段階だけを合わせて何も言わない。
 * @param {MindMemory | null} memory 前の結果の memory
 * @param {GameState} state
 * @param {boolean} [quiet] 幻と反応を出してよいか（敵が見えている・窓が開いているなら false）
 * @param {number} [max] 満腹度の最大
 * @returns {MindStep}
 */
export function stepMind(memory, state, quiet = true, max = SATIETY.max) {
  const stage = hungerStage(state.player.satiety, max);
  const { seed, turn } = state;
  if (!memory || memory.seed !== seed || turn < memory.turn) {
    return { memory: { seed, turn, stage, voiceTurn: turn, phantomTurn: turn, said: "" }, stage, voice: null, rose: false, phantom: null, reaction: null };
  }
  const next = { ...memory, turn, stage };
  const allies = state.allies.filter((a) => a.hp > 0);
  const ally = at(allies, pickNumber(state, 1));
  /** @type {readonly string[]} */
  let lines = [];
  if (stage === HUNGER_STAGE.calm) lines = memory.stage > HUNGER_STAGE.calm ? HUNGER_VOICES.recover : [];
  else if (stage !== memory.stage || turn - memory.voiceTurn >= HUNGER_RHYTHM.voice) {
    lines = ally ? [...HUNGER_VOICES.ally[stage], ...(HUNGER_VOICES.lineage[speciesById(ally.species).lineage] ?? [])] : HUNGER_VOICES.alone[stage];
  }
  const said = at(lines.filter((l) => l !== memory.said), pickNumber(state, 2));
  const voice = said === undefined ? null : voiceLine(said.replaceAll(ALLY_SLOT, () => (ally ? unitName(state, ally) : "")));
  if (said !== undefined) { next.said = said; next.voiceTurn = turn; }
  const step = { memory: next, stage, voice, rose: stage > memory.stage, phantom: null, reaction: null };
  if (!quiet || stage < HUNGER_STAGE.tempt) return step;
  const near = at(allies.filter((a) => distance(state.player, a) <= HUNGER_RHYTHM.near), pickNumber(state, 3));
  if (!near) return step;
  if (voice !== null) {
    const text = pickNumber(state, 4) % 2 === 0 ? at(HUNGER_REACTIONS, pickNumber(state, 5)) : undefined;
    return { ...step, reaction: text === undefined ? null : { id: near.id, text } };
  }
  if (turn - memory.phantomTurn < HUNGER_RHYTHM.phantom + pickNumber({ ...state, turn: memory.phantomTurn }, 6) % HUNGER_RHYTHM.vary) return step;
  next.phantomTurn = turn;
  return { ...step, phantom: near.id };
}
