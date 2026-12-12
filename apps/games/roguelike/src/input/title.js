// タイトル → 名前 → 冒険 → 終了画面 → タイトルの流れ（GD 58 章）。判断だけをして、描画は ui に任せる。
import { createStore } from "@kit/storage";
import { HERO_NAME } from "../data/hero-name.js";
import { HERO_START_FACING } from "../data/sprites/index.js";
import { cleanHeroName, withHeroName } from "../core/hero-name.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {Pick<import("../ui/render.js").ViewState, "started" | "resumable" | "naming" | "heroName" | "lastRank" | "facing">} TitleView */

/**
 * 前に使った名前の保存先（次の冒険で最初から入れておく）。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage
 */
export function createHeroNameStore(storage) {
  return createStore({ key: HERO_NAME.key, version: HERO_NAME.version, defaults: "", validate: /** @returns {v is string} */ (/** @type {unknown} */ v) => typeof v === "string", storage });
}

/**
 * @param {object} ctx
 * @param {TitleView} ctx.view
 * @param {() => GameState} ctx.state
 * @param {(state: GameState) => void} ctx.setState
 * @param {() => GameState} ctx.fresh 新しいシードの冒険を作る
 * @param {() => void} ctx.discard 保存した続きを捨てる
 * @param {(resumed: boolean) => void} ctx.onBegin 冒険が始まった
 * @param {{ load: () => string, save: (name: string) => unknown }} ctx.names
 * @param {() => void} ctx.redraw
 */
export function createTitle({ view, state, setState, fresh, discard, onBegin, names, redraw }) {
  const begin = () => {
    const resumed = view.resumable;
    Object.assign(view, { started: true, lastRank: -1, resumable: false, naming: false });
    onBegin(resumed);
  };
  /** 名前の画面を開く（新しい冒険のとき。続きがあっても、決めるまでは捨てない） */
  const openName = () => { view.heroName = names.load(); view.naming = true; };
  return {
    /** 決定: 終了画面 → タイトル、続きがあれば続きから、なければ名前の画面へ */
    confirm() {
      if (view.started) { setState(fresh()); view.facing = HERO_START_FACING; view.started = false; }
      else if (view.resumable) begin();
      else openName();
      redraw();
    },
    /** 「はじめから」: 名前の画面へ */
    restart() { openName(); redraw(); },
    /** 名前の画面の答え。null は戻る @param {string | null} text */
    name(text) {
      if (!view.naming) return;
      if (text === null) view.naming = false;
      else {
        names.save(cleanHeroName(text));
        if (view.resumable) { discard(); setState(fresh()); view.facing = HERO_START_FACING; view.resumable = false; }
        setState(withHeroName(state(), text));
        begin();
      }
      redraw();
    },
  };
}
