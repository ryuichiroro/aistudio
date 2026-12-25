// 重ねた画面の操作（ステータス画面・お別れの確認・入れ替えの比較と確認・装備の相手選び・足元の画面）と、持ち物を選んだときの振り分け。
// ターンを使うのは core の action だけ。画面だけの状態は view に持つ。
import { isAimed, isGiven, itemById } from "../data/items.js";
import { forgetAt } from "../core/skills.js";
import { skillNeedsDir, skillPicksFoe, skillPicksFriend } from "../core/hero-skills.js";
import { skillConfirms } from "../core/skill-choice.js";
import { backToMenu, footOptions, hasFoot, moveCursor, openingFoot } from "./foot.js";
import { giveView, handView } from "./give.js"; import { chooseArt } from "./art-pick.js";
import { bagItemAt, FOOT_INDEX } from "../core/footing.js";
import { nextTactic } from "../core/tactics.js";
import { baseOf, defaultPlan, materialOf, planReady } from "../core/fuse.js";
import { fuseOptions } from "./fuse.js";
import { createLevelPick } from "./level-pick.js";
import { createOfferPick } from "./offer-pick.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {import("../ui/overlay.js").UiCommand} UiCommand */
/** @typedef {import("../data/keys.js").KeyAction} KeyAction */

/**
 * @typedef {object} CommandContext
 * @property {() => GameState} state
 * @property {import("../ui/render.js").ViewState} view 書き換える
 * @property {(action: Action) => void} dispatch
 * @property {() => void} redraw
 * @property {() => void} closeMenus 盤面のメニューを閉じる
 * @property {import("../ui/selection-sound.js").Select} [select] 選択操作の結果を描画側へ伝える
 * @property {() => void} [autoPickup] 設定「アイテムに乗ったとき」を「自動で拾う」に変える
 * @property {ReturnType<typeof import("./open-guard.js").createOpenGuard>} [guard] レベルアップの選択と申し出が出た直後の待ち
 * @property {() => boolean} [holding] 戦いの演出のために、窓を待たせているか（GD 256 章）
 * @property {() => void} [flashOffer] 申し出の枠を短く光らせる
 */

/**
 * 画面の操作の係を作る。
 * @param {CommandContext} ctx
 */
export function createCommands(ctx) {
  const { view } = ctx;
  const select = ctx.select ?? (() => {});
  /** @returns {boolean} ステータス画面・比較画面・装備や使う相手選びが開いているか（その間はターンを進めない） */
  const overlayOpen = () => view.sheet !== null || view.compare !== null || view.equipPick !== null || view.givePick !== null || Boolean(view.fuse);
  /** @returns {boolean} 冒険中か */
  const playing = () => view.started && ctx.state().status === "playing";

  /**
   * ステータス画面・お別れの確認・入れ替えの比較と確認の操作。
   * @param {UiCommand} cmd
   */
  function handleUi(cmd) {
    if (!playing()) { select("blocked"); return; }
    select(["back", "giveUp", "allotClose"].includes(cmd.type) ? "cancel" : cmd.type === "allotPlan" || cmd.type === "fusePlan" ? "cursor" : "confirm");
    ctx.closeMenus();
    switch (cmd.type) {
      case "openSheet":
        if (!view.compare) view.sheet = { target: cmd.target, confirming: null };
        break;
      case "equipTo": {
        const index = view.equipPick;
        view.equipPick = null;
        if (index === "foot") { view.foot = null; ctx.dispatch({ type: "wear", target: cmd.target }); }
        else if (index !== null) ctx.dispatch({ type: "equip", index, target: cmd.target });
        break;
      }
      case "giveTo": {
        const pick = view.givePick;
        view.givePick = null;
        if (pick) ctx.dispatch(/** @type {Action} */ ({ ...pick, target: cmd.target }));
        break;
      }
      case "unequip":
        ctx.dispatch({ type: "unequip", target: cmd.target, slot: cmd.slot });
        break;
      case "askHand": // 着けている装備を渡す相手を選ぶ。やめるか渡すと、元のステータスに戻る（GD 244 章）
        if (view.sheet) view.sheet = { ...view.sheet, hand: cmd.slot };
        break;
      case "handTo": {
        if (!view.sheet?.hand) break;
        const { target: from, hand: slot } = view.sheet;
        view.sheet = { ...view.sheet, hand: undefined };
        ctx.dispatch({ type: "handOver", from, slot, to: cmd.target });
        break;
      }
      case "allotPlan": // 仮の割り振り。反映するまで能力は変わらない（GD 172 章）
        if (view.levelAllot) view.levelAllot = cmd.plan;
        else if (view.sheet?.target === "player") view.sheet = { ...view.sheet, plan: cmd.plan };
        break;
      case "allotOpen": // レベルアップの選択の窓の中で振る（GD 35.1）
      case "allotClose":
        view.levelAllot = cmd.type === "allotOpen" ? {} : null;
        break;
      case "allotApply": {
        const points = view.levelAllot ?? view.sheet?.plan;
        if (view.levelAllot) view.levelAllot = null; // 振ったら、身につけるものの選択へ戻る
        else if (view.sheet) view.sheet = { target: view.sheet.target, confirming: view.sheet.confirming };
        if (points) ctx.dispatch({ type: "allot", points });
        break;
      }
      case "toggleSkills":
        if (typeof view.sheet?.target === "number") ctx.dispatch({ type: "skillToggle", id: view.sheet.target });
        break;
      case "back":
        if (view.fuse) view.fuse = view.fuse.plan && view.fuse.base !== "offer" ? view.fuse.material === "offer" ? { ...view.fuse, base: null, plan: null } : { ...view.fuse, material: null, plan: null } : null; // 選び方 → 相手選び → 元の画面
        else if (view.givePick) view.givePick = null;
        else if (view.equipPick !== null) view.equipPick = null;
        else if (view.compare) view.compare = null;
        else if (view.sheet) view.sheet = view.sheet.confirming || view.sheet.hand ? { ...view.sheet, confirming: null, hand: undefined } : null;
        break;
      case "askFuse": // 申し出の個体を素材にするか、開いている仲間を強くする（GD 176 章）
        if (ctx.state().offer) view.fuse = { base: null, material: "offer", plan: null };
        else if (typeof view.sheet?.target === "number") view.fuse = { base: view.sheet.target, material: null, plan: null };
        break;
      case "fusePick": {
        if (!view.fuse) break;
        const next = view.fuse.base === null ? { ...view.fuse, base: cmd.id } : { ...view.fuse, material: cmd.id };
        const base = next.base === null ? null : baseOf(ctx.state(), next.base);
        const material = next.material === null ? null : materialOf(ctx.state(), next.material);
        if (base && material) view.fuse = { ...next, plan: defaultPlan(base, material) };
        break;
      }
      case "fusePlan":
        if (view.fuse) view.fuse = { ...view.fuse, plan: cmd.plan };
        break;
      case "fuseApply": {
        const { base: id, material: from, plan } = view.fuse ?? {};
        const base = id == null ? null : baseOf(ctx.state(), id);
        const material = from == null ? null : materialOf(ctx.state(), from);
        if (!base || !material || id == null || from == null || !plan || !planReady(base, material, plan)) { select("blocked"); break; }
        view.fuse = view.sheet = view.compare = null;
        if (id !== "offer") ctx.dispatch({ type: "fuse", base: id, material: from, plan });
        else if (from !== "offer") ctx.dispatch({ type: "recruit", accept: true, replace: from, plan });
        break;
      }
      case "askFarewell":
      case "askEat":
        if (view.sheet && typeof view.sheet.target === "number") view.sheet = { ...view.sheet, confirming: cmd.type === "askEat" ? "eat" : "farewell" };
        break;
      case "confirmSheet": {
        const type = view.sheet?.confirming;
        const id = view.sheet?.target;
        view.sheet = null;
        if (type && typeof id === "number") ctx.dispatch({ type, id });
        break;
      }
      case "pick":
        { // 入れ替え: 選んだ仲間を素材にして、申し出の個体を迎える（GD 177 章）
          const base = baseOf(ctx.state(), "offer");
          const material = materialOf(ctx.state(), cmd.id);
          if (view.compare && base && material) view.fuse = { base: "offer", material: cmd.id, plan: defaultPlan(base, material) };
        }
        break;
      case "giveUp": // 入れ替えずに申し出を断る（GD 38.2）
        view.compare = null;
        ctx.dispatch({ type: "recruit", accept: false });
        break;
    }
    ctx.redraw();
  }

  const levelPick = createLevelPick({ ...ctx, select, handleUi });
  const offerPick = createOfferPick({ ...ctx, select, handleUi, overlayOpen });
  const api = {
    handleUi,
    levelPick,
    offerPick,
    overlayOpen,
    /**
     * 持ち物の index 番目（FOOT_INDEX なら足元）を選んだ: 装備品なら相手選び、投げるものなら向きの選択、相手を選べるもので仲間がいれば相手選び、それ以外はすぐ使う。
     * @param {number} index
     */
    chooseItem(index) {
      const kind = bagItemAt(ctx.state(), index);
      if (!playing() || kind === undefined) { select("blocked"); return; }
      select("confirm");
      const effect = itemById(kind).effect;
      if (effect === "equip") { view.equipPick = index; ctx.redraw(); return; }
      if (isAimed(itemById(kind))) { view.aiming = index; view.skillAim = null; view.turning = false; ctx.redraw(); return; }
      if (isGiven(itemById(kind)) && ctx.state().allies.length > 0) { view.givePick = { type: "use", index }; ctx.redraw(); return; }
      ctx.dispatch({ type: "use", index });
    },
    /**
     * 主人公の slot 番目のスキルを選んだ（GD 21.1）: 向きが要るものは向きの選択、周りの敵に当たるものは範囲の確かめ（GD 223 章）、相手を選べるもので仲間がいれば相手選び、敵を指すもので 2 体以上いれば敵選び、それ以外はすぐ使う（だれにも届かなければ、core が理由をログに出す）。クールタイム中・空きの枠は何もしない。
     * @param {number} slot
     * @param {boolean} [seen] 範囲をもう見たか（敵のメニューから選んだとき。確かめずに使う）
     */
    chooseSkill(slot, seen = false) {
      const s = ctx.state().player.skills[slot];
      if (playing() && chooseArt(ctx, slot)) return; else if (!playing() || !s || s.cd > 0) { select("blocked"); return; }
      select("confirm");
      if (skillNeedsDir(s.id, ctx.state()) || (skillConfirms(s.id) && !seen)) { view.skillAim = slot; view.aiming = null; view.turning = false; ctx.redraw(); return; }
      const foe = skillPicksFoe(s.id);
      const open = foe || (skillPicksFriend(s.id) && ctx.state().allies.length > 0) ? giveView(ctx.state(), { type: "skill", slot })?.options.filter((o) => !o.disabled) ?? [] : [];
      if (open.length > (foe ? 1 : 0)) { view.givePick = { type: "skill", slot }; ctx.redraw(); return; }
      ctx.dispatch({ type: "skill", slot, ...(open[0] ? { target: open[0].target } : {}) });
    },
    /**
     * 使う相手・装備する相手を番号で選ぶ（相手選びの画面が開いているときだけ）。届かない仲間は選べない。
     * @param {number} index 画面の並び順（0 は自分、1 からは仲間。場所を入れ替える技では 0 から仲間、敵を指す技では 0 から敵）
     */
    chooseGive(index) {
      if (view.fuse) {
        const option = view.fuse.plan ? undefined : fuseOptions(ctx.state(), view.fuse)[index];
        if (option && !option.disabled) handleUi({ type: "fusePick", id: option.id });
        else select("blocked");
        return;
      }
      if (view.equipPick !== null && !view.givePick) {
        const target = index === 0 ? "player" : ctx.state().allies[index - 1]?.id;
        if (target !== undefined) handleUi({ type: "equipTo", target });
        else select("blocked");
        return;
      }
      if (view.sheet?.hand && !view.givePick) {
        const to = handView(ctx.state(), view.sheet.target, view.sheet.hand)?.options[index];
        if (to && !to.disabled) handleUi({ type: "handTo", target: to.target });
        else select("blocked");
        return;
      }
      const option = view.givePick && giveView(ctx.state(), view.givePick)?.options[index];
      if (option && !option.disabled) handleUi({ type: "giveTo", target: option.target });
      else if (view.givePick) select("blocked");
    },
    /**
     * 仲間の作戦を次のものに切り替える（GD 26.6）。id が null なら全員を、先頭の仲間の次の作戦にそろえる。
     * @param {number | null} id
     */
    cycleTactic(id) {
      const state = ctx.state();
      const ally = id === null ? state.allies[0] : state.allies.find((a) => a.id === id);
      if (!playing() || !ally) { select("blocked"); return; }
      ctx.dispatch({ type: "tactic", id, tactic: nextTactic(ally.tactic) });
    },
    /**
     * 向きだけ変える選択に入る・やめる（GD 35.4。ターンは使わない）。
     */
    toggleTurn() {
      if (!playing()) { select("blocked"); return; }
      view.turning = !view.turning;
      select(view.turning ? "confirm" : "cancel");
      view.aiming = view.skillAim = null;
      ctx.redraw();
    },
    /** 足元の画面を開く（アイテムか、加護の残った道しるべの上にいるときだけ。GD 26.2・59） */
    openFoot() {
      if (!playing() || !hasFoot(ctx.state())) { select("blocked"); return; }
      select("confirm");
      view.foot = openingFoot(ctx.state());
      ctx.redraw();
    },
    /**
     * 足元の画面の index 番目を選ぶ。選べないものは何もしない。
     * @param {number} index
     */
    chooseFoot(index) {
      const foot = view.foot;
      const option = foot && footOptions(ctx.state(), foot)[index];
      if (!option || option.disabled) { select("blocked"); return; }
      select(option.back || option.close ? "cancel" : "confirm");
      if (option.auto) ctx.autoPickup?.();
      if (option.use) { view.foot = null; api.chooseItem(FOOT_INDEX); return; } // 足元のアイテムをその場で使う（GD 156 章）
      if (option.equip) view.equipPick = "foot"; // 足元の画面は残し、やめたら戻る（GD 78 章）
      else if (option.next) view.foot = { ...foot, step: option.next, cursor: 0 };
      else if (option.back) view.foot = backToMenu(ctx.state(), foot);
      else { view.foot = null; if (option.action) ctx.dispatch(option.action); }
      ctx.redraw();
    },
    /**
     * 身につけるものの返事待ちの入力: 番号キーで忘れるスキル（Esc で覚えない）か、レベルアップの選択肢（GD 47 章）を選ぶ。
     * @param {KeyAction} input
     */
    learnInput(input) {
      if (!ctx.state().skillOffer && ctx.state().allyPick) { if (input.type === "slot") ctx.dispatch({ type: "allyPick", index: input.index }); else if (input.type === "close") ctx.dispatch({ type: "allyPick", index: null }); return; } // GD 157 章
      if (!ctx.state().skillOffer) { levelPick.input(input); return; }
      if (input.type === "slot") { const forget = forgetAt(ctx.state(), input.index); if (forget === null) select("blocked"); else ctx.dispatch({ type: "learn", forget }); }
      else if (input.type === "close") ctx.dispatch({ type: "learn", forget: null });
    },
    /**
     * 足元の画面が開いている間の入力: 上下でカーソル、Enter で選ぶ、番号キーで直接選ぶ、Esc で戻る / 閉じる、G で閉じる。
     * @param {KeyAction} input
     */
    footInput(input) {
      const foot = view.foot;
      if (!foot) return;
      const count = footOptions(ctx.state(), foot).length;
      if (input.type === "move" && (input.dir === "n" || input.dir === "s")) {
        view.foot = moveCursor(foot, count, input.dir === "n" ? -1 : 1);
        select(view.foot.cursor === foot.cursor ? "blocked" : "cursor");
      }
      else if (input.type === "confirm") { this.chooseFoot(foot.cursor); return; }
      else if (input.type === "slot") { this.chooseFoot(input.index); return; }
      else if (input.type === "close" || input.type === "foot") {
        view.foot = input.type === "close" && ["swap", "revive"].includes(foot.step) ? backToMenu(ctx.state(), foot) : null;
        select("cancel");
      }
      ctx.redraw();
    },
  };
  return api;
}
