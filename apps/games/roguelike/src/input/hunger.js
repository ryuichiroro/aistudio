// 空腹の案内の窓と、仲間がおいしそうに見えてくる演出（GD 236 章）を、いつ出し、いつ閉じるか。中身は core/hunger.js・core/hunger-mind.js が決める。DOM を使わない。
import { heldFood, hungerGuideDue, hungerStage, isQuiet } from "../core/hunger.js";
import { stepMind } from "../core/hunger-mind.js";
import { logCount } from "../core/log.js";
import { HUNGER_RHYTHM, HUNGER_STAGE } from "../data/hunger-mind.js";
import { SATIETY } from "../data/rules.js";
import { LOG_LINES } from "../data/view.js";
import { covered } from "./free-screen.js";
import { createOpenGuard } from "./open-guard.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../ui/render-types.js").ViewState} ViewState */
/** 画面のログに挟む心の声。at はログの何行目のあとか（core/log.js の logCount で数える）、turn は出したターン @typedef {{ at: number, turn: number, text: string }} Voice */
/** 仲間 1 体に出すもの。text は吹き出しの文（null なら幻） @typedef {{ id: number, text: string | null }} MindShow */
/** 演出の様子。show は最後に決まった幻か反応（新しく決まるたびに別のもの）、quiet は幻と反応を出してよいか @typedef {{ stage: number, voices: readonly Voice[], show: MindShow | null, quiet: boolean }} MindView */
/** 出している案内の窓。food は持っている食べ物 @typedef {{ food: { name: string, amount: number } | null }} HungerGuide */

/**
 * 50% の案内の窓の係。設定「1階の操作ヒント」と「戦闘演出」に関係なく、同じブラウザで 1 回だけ出す。
 * @param {object} ctx
 * @param {() => GameState} ctx.state
 * @param {ViewState} ctx.view hungerGuide を書き換える
 * @param {() => boolean} ctx.busy ほかの窓やメニューが開いているか
 * @param {() => boolean} [ctx.later] 戦いの演出の間か。終わるまで待ち、view.noticeDue を立てる（GD 256 章）
 * @param {{ seen: () => boolean, mark: () => void }} ctx.memory 見たことの保存
 * @param {() => void} ctx.onOpen 出した（自動移動を止める）
 * @param {ReturnType<typeof createOpenGuard>} [ctx.guard]
 * @returns {{ update: () => void, close: () => boolean }} update は描く前に呼ぶ。close は閉じたら true（出ていない・出た直後は false）
 */
export function createHungerGuide({ state, view, busy, later = () => false, memory, onOpen, guard = createOpenGuard() }) {
  return {
    update() {
      if (!view.started || state().status !== "playing") { view.hungerGuide = null; return; }
      if (view.hungerGuide || memory.seen() || covered(view) || busy() || !hungerGuideDue(state())) return;
      if (later()) { view.noticeDue = true; return; }
      memory.mark();
      view.hungerGuide = { food: heldFood(state()) };
      guard.open();
      onOpen();
    },
    close() {
      if (!view.hungerGuide || !guard.ready()) return false;
      view.hungerGuide = null;
      return true;
    },
  };
}

/**
 * 10% を切ってからの演出の係。view.mind を書き換えるだけで、state は変えない。
 * @param {object} ctx
 * @param {() => GameState} ctx.state
 * @param {ViewState} ctx.view
 * @param {() => boolean} ctx.busy ほかの窓やメニューが開いているか
 * @param {(name: "hunger" | "heartbeat", delay?: number) => void} ctx.play 音を鳴らす
 * @returns {{ update: () => void }} update は描く前に呼ぶ
 */
export function createHungerMind({ state, view, busy, play }) {
  /** @type {import("../core/hunger-mind.js").MindMemory | null} */
  let memory = null;
  /** @type {GameState | null} */
  let last = null;
  let calm = false; // last の盤面が落ち着いているか（視界の計算は重いので、state が変わったときだけ）
  return {
    update() {
      const s = state();
      if (!view.started || s.status !== "playing") { memory = last = null; view.mind = null; return; }
      const free = !covered(view) && !busy();
      if (s === last) { if (view.mind) view.mind = { ...view.mind, quiet: calm && free }; return; }
      const same = last !== null && last.seed === s.seed && s.turn >= last.turn && logCount(s) >= logCount(last);
      const before = last !== null && same ? logCount(last) : logCount(s);
      last = s;
      calm = hungerStage(s.player.satiety, SATIETY.max) >= HUNGER_STAGE.tempt && isQuiet(s);
      const step = stepMind(memory, s, calm && free);
      memory = step.memory;
      const voices = same ? [...view.mind?.voices ?? []] : [];
      if (step.voice !== null) {
        const added = logCount(s) - before;
        voices.push({ at: added >= LOG_LINES ? before : logCount(s), turn: s.turn, text: step.voice }); // 欄がいっぱいになるほど増えたターンは、ふつうの行に場所をゆずって上に置く
      }
      const shown = step.phantom !== null ? { id: step.phantom, text: null } : step.reaction;
      view.mind = { stage: step.stage, voices: voices.slice(-HUNGER_RHYTHM.keep), show: shown ?? (same ? view.mind?.show : null) ?? null, quiet: calm && free };
      if (view.quality === "off") return;
      const growls = step.rose && !s.events.some((e) => e.kind === "hunger"); // 警告が同じ腹の音を鳴らしたターンは、重ねない
      if (growls) play("hunger");
      if (step.stage === HUNGER_STAGE.limit && step.voice !== null) play("heartbeat", step.rose ? HUNGER_RHYTHM.heartMs : 0);
    },
  };
}
