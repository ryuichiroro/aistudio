// 重ねた画面の操作（ステータス画面・お別れの確認・入れ替えの比較と確認・装備の相手選び）と、持ち物を選んだときの振り分け。
// ターンを使うのは core の action だけ。画面だけの状態は view に持つ。
import { RECRUIT } from "../data/rules.js";
import { isAimed, itemById } from "../data/items.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {import("../ui/overlay.js").UiCommand} UiCommand */

/**
 * @typedef {object} CommandContext
 * @property {() => GameState} state
 * @property {import("../ui/render.js").ViewState} view 書き換える
 * @property {(action: Action) => void} dispatch
 * @property {() => void} redraw
 * @property {() => void} closeMenus 盤面のメニューを閉じる
 */

/**
 * 画面の操作の係を作る。
 * @param {CommandContext} ctx
 */
export function createCommands(ctx) {
  const { view } = ctx;
  /** @returns {boolean} ステータス画面・比較画面・装備の相手選びが開いているか（その間はターンを進めない） */
  const overlayOpen = () => view.sheet !== null || view.compare !== null || view.equipPick !== null;
  /** @returns {boolean} 冒険中か */
  const playing = () => view.started && ctx.state().status === "playing";

  /**
   * ステータス画面・お別れの確認・入れ替えの比較と確認の操作。
   * @param {UiCommand} cmd
   */
  function handleUi(cmd) {
    if (!playing()) return;
    ctx.closeMenus();
    switch (cmd.type) {
      case "openSheet":
        if (!view.compare) view.sheet = { target: cmd.target, confirming: false };
        break;
      case "equipTo": {
        const index = view.equipPick;
        view.equipPick = null;
        if (index !== null) ctx.dispatch({ type: "equip", index, target: cmd.target });
        break;
      }
      case "unequip":
        ctx.dispatch({ type: "unequip", target: cmd.target, slot: cmd.slot });
        break;
      case "toggleSkills":
        if (typeof view.sheet?.target === "number") ctx.dispatch({ type: "skillToggle", id: view.sheet.target });
        break;
      case "back":
        if (view.equipPick !== null) view.equipPick = null;
        else if (view.compare) view.compare = view.compare.pick !== null ? { pick: null } : null; // 確認 → 比較 → 申し出
        else if (view.sheet) view.sheet = view.sheet.confirming ? { ...view.sheet, confirming: false } : null;
        break;
      case "askFarewell":
        if (view.sheet && typeof view.sheet.target === "number") view.sheet = { ...view.sheet, confirming: true };
        break;
      case "farewell": {
        const id = view.sheet?.confirming ? view.sheet.target : null;
        view.sheet = null;
        if (typeof id === "number") ctx.dispatch({ type: "farewell", id });
        break;
      }
      case "pick":
        if (view.compare) view.compare = { pick: cmd.id };
        break;
      case "replace": {
        const id = view.compare?.pick ?? null;
        view.compare = null;
        if (id !== null) ctx.dispatch({ type: "recruit", accept: true, replace: id });
        break;
      }
    }
    ctx.redraw();
  }

  return {
    handleUi,
    overlayOpen,
    /**
     * 仲間の申し出に答える。満員で加えるなら、まず入れ替えの比較画面を開く。
     * @param {boolean} accept
     */
    answer(accept) {
      if (accept && ctx.state().allies.length >= RECRUIT.maxAllies) { view.compare = { pick: null }; ctx.redraw(); return; }
      ctx.dispatch({ type: "recruit", accept });
    },
    /**
     * 持ち物の index 番目を選んだ: 装備品なら相手選び、投げるものなら向きの選択、それ以外はすぐ使う。
     * @param {number} index
     */
    chooseItem(index) {
      const kind = ctx.state().inventory[index];
      if (!playing() || kind === undefined) return;
      const effect = itemById(kind).effect;
      if (effect === "equip") { view.equipPick = index; ctx.redraw(); return; }
      if (isAimed(itemById(kind))) { view.aiming = index; ctx.redraw(); return; }
      ctx.dispatch({ type: "use", index });
    },
  };
}
