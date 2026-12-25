// 1 ターンの流れ（GD 3 章）: プレイヤーの行動 → 仲間 → 敵 → ターンの終わりの処理。reduce.js から呼ぶ。
import { watchAllies } from "./ally-danger.js";
import { nextAllyPick } from "./ally-class.js";
import { createRng } from "@kit/rng";
import { chebyshev } from "@kit/grid";
import { dungeonById } from "../data/dungeons.js";
import { ALLY, ALLY_MOVE, DOUBLE_ACTION_RATIO } from "../data/rules.js";
import { monsterStats } from "./monster.js";
import { playerStats } from "./stats.js";
import { revealFrom, sightLimit } from "./vision.js";
import { markMet } from "./dex.js";
import { allyTurn, enemyTurn } from "./ai.js";
import { tickStuck } from "./ally-fight.js";
import { checkOmen, foesInSight, tickRetreat, updateRetreat } from "./tactics.js";
import { warpStrayAllies } from "./allies.js";
import { addMonster, meetBoss } from "./floor.js";
import { warnLord } from "./lords.js";
import { openChest } from "./chests.js";
import { touchShrine } from "./shrines.js";
import { lightWaypoints } from "./waypoints.js";
import { noteArrival } from "./map-warp.js";
import { keepCheckpoint } from "./checkpoint.js";
import { lightCandles } from "./boss-ai.js";
import { tickBossHint } from "./boss-hint.js";
import { tickMaskHint } from "./midboss-styles2.js";
import { tickBurn, tickPoison } from "./poison.js";
import { tickStatus } from "./skills.js";
import { tickQuarry } from "./quarry.js";
import { tickArts } from "./hero-arts.js";
import { allyPower, playerPower } from "./effective.js";
import { tickSurvival } from "./survival.js";
import { restockItems } from "./restock.js";
import { rollBossRecruit } from "./boss-recruit.js";
import { copyState } from "./copy.js";
import { stepOnMarks } from "./midboss-guard.js";
import { leaveSlime, stickFoe, tickStyles } from "./foe-styles.js";
import { leaveFormationWeb } from "./formation-talents.js";
import { markMarbleGuard, sunSpeedBonus, tickLegendTalents } from "./legend-talents.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */

/**
 * 1 ターン進める: プレイヤー → 仲間（加わった順）→ 敵（出現順）→ 2 回行動する者の 2 回目（仲間 → 敵）
 * → はぐれた仲間のワープ → 満腹度と自然回復 → 毒 → 敵とアイテムの追加出現 → 既知マップ更新 → 道しるべに触れていればやり直す所を覚える。途中で倒れた仲間・敵はそれ以降動かない。
 * プレイヤーが動いたら、動く前のマスを通った跡 trail の先頭に足す（仲間の一列の追従に使う）。プレイヤーの行動のあと、中ボスの予兆と撤退モードを更新する（GD 26.5・26.6）。
 * @param {GameState} state
 * @param {(draft: GameState, rng: Rng) => void} playerAction
 * @returns {GameState}
 */
export function playTurn(state, playerAction) {
  const draft = copyState(state);
  const rng = createRng(state.rngState);
  const start = { x: draft.player.x, y: draft.player.y };
  markMarbleGuard(draft);
  /** @type {Record<number, number>} 仲間の id → 一列の何番目に付くか（ターンの初めに主人公に近い順。同じ距離は加わった順） */
  const rank = {};
  draft.allies.map((a, i) => ({ id: a.id, d: chebyshev(a, start), i })).sort((p, q) => p.d - q.d || p.i - q.i).forEach((e, n) => { rank[e.id] = n; });
  const foes = foesInSight(draft);
  playerAction(draft, rng);
  stepOnMarks(draft);
  if (chebyshev(start, draft.player) > ALLY.warpDistance) draft.trail = []; // 遠くへ飛んだ: 仲間が元の場所へ戻ろうとしないように
  else if (draft.player.x !== start.x || draft.player.y !== start.y) draft.trail = [start, ...draft.trail].slice(0, ALLY_MOVE.trailLength);
  meetBoss(draft);
  lightWaypoints(draft);
  noteArrival(draft);
  openChest(draft, rng);
  touchShrine(draft, rng);
  lightCandles(draft);
  checkOmen(draft);
  warnLord(draft);
  updateRetreat(draft, start, foes);

  // 主人公の装備の速さは、敵の 2 回行動だけを防ぐ（仲間の 2 回行動は減らさない）。ぬし専用モンスターは一撃が重いので、いつも 1 回（GD 91 章）
  const foeSpd = playerPower(draft).spd * DOUBLE_ACTION_RATIO;
  const allySpd = playerStats(draft.player.level).spd * DOUBLE_ACTION_RATIO;
  const fastAllies = draft.allies.filter((a) => allyPower(a).spd + sunSpeedBonus(draft, a) >= allySpd);
  const fastIds = new Set([...fastAllies, ...draft.monsters.filter((m) => !m.lair && monsterStats(m).spd >= foeSpd)].map((m) => m.id));
  /** @type {import("./ally-fight.js").AllyResult[]} */
  const results = [];
  for (const second of [false, true]) {
    for (const a of draft.allies.slice().sort((p, q) => (rank[p.id] ?? 0) - (rank[q.id] ?? 0))) { // 列の前から動く
      if (draft.status !== "playing") break;
      if ((second && !fastIds.has(a.id)) || !draft.allies.includes(a)) continue;
      const was = { x: a.x, y: a.y };
      results.push(allyTurn(draft, rng, a, rank[a.id] ?? draft.allies.indexOf(a)));
      leaveSlime(draft, a, was);
      leaveFormationWeb(draft, a, was);
    }
    for (const m of draft.monsters.slice()) {
      if (draft.status !== "playing") break;
      if ((second && !fastIds.has(m.id)) || !draft.monsters.includes(m)) continue;
      const was = { x: m.x, y: m.y };
      enemyTurn(draft, rng, m);
      leaveSlime(draft, m, was);
      if (m.x !== was.x || m.y !== was.y) stickFoe(draft, m);
    }
  }

  stepOnMarks(draft);
  if (draft.status === "playing") warpStrayAllies(draft);
  tickStuck(draft, results);
  tickStyles(draft);
  draft.turn += 1;
  tickRetreat(draft);
  if (draft.status === "playing") tickSurvival(draft, state.allies);
  if (draft.status === "playing") tickPoison(draft, rng);
  if (draft.status === "playing") tickBurn(draft, rng);
  if (draft.status === "playing") {
    tickStatus(draft);
    tickQuarry(draft);
    tickLegendTalents(draft);
  }
  tickArts(draft);
  if (draft.status === "playing") watchAllies(draft);
  const { interval, max } = dungeonById(draft.dungeon);
  if (draft.status === "playing" && draft.turn % interval === 0 && draft.monsters.length < max) {
    addMonster(draft, rng);
  }
  if (draft.status === "playing") restockItems(draft, rng);
  draft.seen = revealFrom(draft.seen, draft.map, draft.player, sightLimit(draft));
  if (draft.status === "playing") { // 既知マップを更新したあと（画面と同じ見え方で決める。GD 255 章）
    tickBossHint(draft, state);
    tickMaskHint(draft, state);
  }
  markMet(draft);
  if (draft.status === "playing") nextAllyPick(draft, rng);
  rollBossRecruit(draft, rng);
  draft.rngState = rng.getState();
  noteArrival(draft); // 敵に動かされて着いた所も覚える
  keepCheckpoint(draft, state);
  return draft;
}
