// キー・パッド・ボタンの列・スワイプ・クリックのメニューの入力を、開いている画面に合わせて振り分ける。上に重なっている画面から順に調べ、何も開いていなければ冒険の操作になる。
import { reorderAllies } from "../core/ally-order.js";
import { FX } from "../data/fx.js";
import { awaitsAnswer } from "./foot.js";
import { guideStep } from "./guide.js";
import { skillConfirms, skillReach } from "../core/skill-choice.js";
import { skillAction } from "../core/art-choice.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../data/keys.js").KeyAction} KeyAction */

/**
 * @typedef {object} RouterContext
 * @property {() => GameState} state
 * @property {(state: GameState) => void} setState
 * @property {import("../ui/render.js").ViewState} view 書き換える
 * @property {ReturnType<typeof import("../ui/render.js").createRenderer>} screen
 * @property {ReturnType<typeof import("./clicks.js").createClicks>} clicks
 * @property {ReturnType<typeof import("./commands.js").createCommands>} commands
 * @property {ReturnType<typeof import("./expeditions.js").createExpeditionFlow>} expeditions
 * @property {ReturnType<typeof import("./ending.js").createEnding>} ending
 * @property {ReturnType<typeof import("./title.js").createTitle>} title
 * @property {ReturnType<typeof import("./pause.js").createPause>} pause
 * @property {import("./order-pick.js").OrderPick} order 仲間の順番選び
 * @property {() => readonly string[]} achieved 達成済みの実績の id
 * @property {(state: GameState) => void} save 途中セーブ
 * @property {(action: import("../core/reduce.js").Action) => void} dispatch
 * @property {() => void} redraw
 * @property {import("../ui/selection-sound.js").Select} select 選択操作の結果を描画側へ伝える
 * @property {() => void} closeMenus 盤面のメニューを閉じる
 * @property {ReturnType<typeof import("./map-warp.js").createMapWarp>} mapWarp 大きい地図から飛ぶ
 * @property {() => boolean} closeCheer 見えている達成のバナーを 1 つ閉じる。閉じたら true
 * @property {() => boolean} closeNushi ぬしの知らせを閉じる
 * @property {() => boolean} closeSign ぬしの気配の札を閉じる。出ていなければ false
 * @property {(open: boolean) => void} closeHunger 満腹度の案内の窓を閉じる（open は続けて持ち物を開くか）
 * @property {(page: number | null) => void} openGuide 遊び方の章を開く（null は閉じる）
 */

/**
 * 入力の振り分けを作る。
 * @param {RouterContext} ctx
 * @returns {(input: KeyAction) => void} どの入力も自動移動を止める
 */
export function createInputRouter(ctx) {
  const { view, screen, clicks, commands, expeditions, ending, title, pause, order, dispatch, redraw, select, closeMenus, mapWarp, openGuide } = ctx;
  /** 押しっぱなしの判定: 直前の入力とその時刻 */
  let lastInput = { key: "", at: -Infinity };
  return (input) => {
    const walked = clicks.stop();
    const state = ctx.state();
    const key = JSON.stringify(input);
    const now = performance.now();
    view.fxSpeed = key === lastInput.key && now - lastInput.at < FX.fastForward.repeatWindowMs ? FX.fastForward.speed : 1;
    lastInput = { key, at: now };
    if (expeditions.isOpen()) { expeditions.input(input); return; }
    if (view.naming) { if (input.type === "close") { select("cancel"); title.name(null); } return; }
    if (view.started && state.bossOffer) { commands.offerPick.input(input); return; }
    const ended = view.started && state.status !== "playing";
    if (ended && (input.type === "confirm" || (view.achievementSummaryOpen && input.type === "close")) &&
      !view.soundOpen && !view.dexOpen && !view.titleMenu && view.help === null) {
      if (screen.holding() || expeditions.askRegistration()) return;
      select(view.retry ? "depart" : view.achievementSummary && !view.achievementSummaryOpen ? "open" : "cancel");
      ending.confirm(title.confirm);
      return;
    }
    if (view.achievementSummaryOpen) { if (input.type === "move" && screen.summaryMove(input.dir)) select("cursor"); return; } // 「名乗る」とトップへ戻るを選ぶ（GD 221 章）
    if (view.help !== null) {
      const page = guideStep(view.help, input);
      if (page !== view.help) { select(page === null ? "cancel" : "cursor"); openGuide(page); }
      else if (input.type === "slot" || (input.type === "move" && (input.dir === "e" || input.dir === "w"))) select("blocked");
      return;
    }
    if (view.soundOpen || view.dexOpen) { // 設定画面と図鑑: 閉じる操作と、図鑑のタブを替える左右の移動（ほかのボタンは画面の中）。図鑑の詳しいページでは、閉じると一覧に戻る
      if (view.dexOpen && input.type === "close" && screen.dexBack()) { select("cancel"); return; }
      if (view.dexOpen && input.type === "move" && (input.dir === "e" || input.dir === "w")) { select(screen.dexMove(input.dir) ? "cursor" : "blocked"); return; }
      if (input.type === (view.soundOpen ? "sound" : "dex") || input.type === "close") { select("cancel"); view.soundOpen = view.dexOpen = false; redraw(); }
      return;
    }
    if (view.started && view.titleMenu) { // 冒険中の「仲間と記録」（GD 252 章）: 閉じるか、開いたのと同じキーで元の画面へ
      if (input.type === "close" || input.type === "dex") { select("cancel"); view.titleMenu = null; redraw(); }
      else screen.titleInput(input);
      return;
    }
    if (view.nushi) { if (input.type === "confirm" || input.type === "close") ctx.closeNushi(); return; } // ぬしの知らせ: 閉じるまでほかの入力は受けない（GD 225 章）
    if (view.hungerGuide) { if (input.type === "confirm" || input.type === "close") ctx.closeHunger(input.type === "confirm"); return; } // 満腹度の案内（GD 236 章）
    if (view.pause !== null && !["dex", "help", "sound"].includes(input.type)) { pause.input(input); return; }
    if (input.type === "dex") { select("open"); closeMenus(); if (view.started) view.titleMenu = "hub"; else view.dexOpen = true; redraw(); return; } // 冒険中は「仲間と記録」、タイトルでは図鑑
    if (input.type === "help") { select("open"); closeMenus(); openGuide(0); return; }
    if (input.type === "sound") { select("open"); closeMenus(); view.soundOpen = true; redraw(); return; }
    if (!view.started) { // タイトル。「仲間と記録」と、続きが消えることの確認は、閉じるとメニューに戻る（GD 247 章）
      if (input.type === "close" && view.titleMenu) { select("cancel"); view.titleMenu = null; redraw(); }
      else screen.titleInput(input);
      return;
    }
    if (view.mapOpen) { // 全体マップの表示中: 閉じる操作と、番号キーで道しるべへ飛ぶ。印を押した窓（GD 257 章）が出ていれば、その答えだけ
      if (view.mapAsk) { if (input.type === "confirm" || input.type === "close" || input.type === "map") mapWarp.answer(input.type === "confirm"); }
      else if (input.type === "map" || input.type === "close") { select("cancel"); view.mapOpen = false; redraw(); }
      else if (input.type === "slot") mapWarp.warp(input.index);
      return;
    }
    if (view.cheerFirst) { // クラスの選択の前に出ている達成のバナー: 決定か閉じるで先へ（GD 220 章）。上にステータスなどを重ねていれば、そちらを先に閉じる
      if (input.type === "close" && commands.overlayOpen()) commands.handleUi({ type: "back" });
      else if (input.type === "confirm" || input.type === "close") ctx.closeCheer();
      return;
    }
    if (view.aiming !== null) { // 投げる向きの選択中: 移動の入力が向き、閉じるでやめる（ターンを使わない）
      const index = view.aiming;
      if (input.type === "move") { view.aiming = null; dispatch({ type: "use", index, dir: input.dir }); redraw(); }
      else if (input.type === "close") { select("cancel"); view.aiming = null; redraw(); }
      return;
    }
    if (view.turning) { // 向きだけ変える: 移動の入力が向き、閉じるか X でやめる（ターンを使わない）
      if (input.type === "move") view.facing = input.dir;
      if (input.type === "move" || input.type === "close" || input.type === "turn") { select(input.type === "move" ? "confirm" : "cancel"); view.turning = false; redraw(); }
      return;
    }
    if (view.foot && view.equipPick === null && !awaitsAnswer(state)) { commands.footInput(input); return; } // 足元の画面（GD 26.2）
    if (view.skillAim !== null) { // スキルの向きの選択中: 移動の入力が向き、閉じるでやめる（ターンを使わない）。ほかのスキルを選ぶと、そちらに替わる
      const slot = view.skillAim;
      if (input.type === "skill" && input.slot !== slot) commands.chooseSkill(input.slot);
      else if (skillConfirms(state.player.skills[slot].id) && input.type !== "close") { // 周りの敵に当たるスキルの範囲を見ている: 決定か、もう一度同じスキルで使う（GD 223 章）
        if ((input.type !== "confirm" && input.type !== "skill") || skillReach(state, slot).hits.length === 0) { select("blocked"); return; }
        view.skillAim = null;
        dispatch({ type: "skill", slot });
        redraw();
      }
      else if (input.type === "move") { view.skillAim = null; dispatch(skillAction(state, slot, { dir: input.dir })); redraw(); }
      else if (input.type === "close") { select("cancel"); view.skillAim = null; redraw(); }
      return;
    }
    if (state.skillOffer || state.artChoice || state.levelChoice || state.allyPick) { commands.learnInput(input); return; }
    if (commands.overlayOpen()) { // 重ねた画面の操作だけ受け付ける
      if (input.type === "close" || (input.type === "status" && view.sheet?.target === "player")) commands.handleUi({ type: "back" });
      else if (input.type === "slot") commands.chooseGive(input.index);
      else if (input.type === "confirm" && view.fuse) commands.handleUi({ type: "fuseApply" });
      else if (input.type === "confirm" && view.sheet?.confirming) commands.handleUi({ type: "confirmSheet" });
      return;
    }
    if (state.offer) { commands.offerPick.input(input); return; } // 選ぶまで閉じない（GD 231 章）
    if (order.active()) { // 仲間の順番を並べる間: 1〜3 キーはカード、閉じるは並べるのをやめるだけ（GD 248 章）
      if (input.type === "slot") { order.pressAt(input.index); return; }
      if (input.type === "tactic") { select("blocked"); return; }
      if (input.type === "close") { order.cancel(); return; }
      if (input.type === "inventory") order.stop();
    }
    switch (input.type) {
      case "status": commands.handleUi({ type: "openSheet", target: "player" }); return;
      case "map": select("open"); closeMenus(); view.mapOpen = true; redraw(); return;
      case "inventory":
      case "allies": {
        const key = input.type === "inventory" ? "inventoryOpen" : "alliesOpen";
        view[key] = !view[key];
        select(view[key] ? "open" : "cancel");
        redraw();
        return;
      }
      case "slot":
        if (view.inventoryOpen) commands.chooseItem(input.index);
        else if (view.alliesOpen && state.allies[input.index]) commands.cycleTactic(state.allies[input.index].id); // P のあと番号キー: その仲間の作戦
        else if (view.alliesOpen) select("blocked");
        return;
      case "tactic": commands.cycleTactic(input.id); return;
      case "order": closeMenus(); order.toggle(); return;
      case "orderPick": order.press(input.id); return;
      case "allyOrder": {
        const next = reorderAllies(state, ctx.achieved(), input.ids);
        if (next === state) { select("blocked"); redraw(); return; }
        ctx.setState(next);
        ctx.save(next);
        select("confirm");
        redraw();
        return;
      }
      case "attack": // 向いている方の隣を攻撃（GD 35.4）
        closeMenus(); dispatch({ type: "attack", dir: view.facing }); return;
      case "turn": closeMenus(); commands.toggleTurn(); return;
      case "foot": closeMenus(); commands.openFoot(); return;
      case "skill": closeMenus(); commands.chooseSkill(input.slot); return;
      case "close":
        if (state.stairsPrompt) { dispatch({ type: "stay" }); return; }
        if (view.inventoryOpen || view.alliesOpen || screen.menu.isOpen() || screen.popup.isOpen()) select("cancel");
        else if (!walked && state.status === "playing") { if (!ctx.closeCheer() && !ctx.closeSign()) pause.open(); return; } // 達成のバナー、ぬしの気配の札の順に閉じ、どちらもなければメニュー（歩いていたら止まるだけ）
        closeMenus();
        view.inventoryOpen = view.alliesOpen = false;
        redraw();
        return;
      case "confirm":
        dispatch({ type: "descend" });
        return;
      default:
        closeMenus();
        dispatch(input);
    }
  };
}
