// クリック・タップの操作（GD 17.2）: 盤面のマス・持ち物・自分のクリックを、メニューか入力に変える。床のクリックで自動移動する。
import { heroName } from "../core/hero-name.js";
import { DIRECTIONS, chebyshev, delta } from "@kit/grid";
import { visibleMonsterAt } from "../core/command.js";
import { countAt } from "../core/bag.js";
import { canDrop } from "../core/drop.js";
import { hasFoot } from "./foot.js";
import { touchCell } from "./touch-cell.js";
import { canReach } from "../core/body.js";
import { isWalkable } from "../core/map.js";
import { cornerWalk, walkBlock, walkStep, walkStop } from "../core/walk.js";
import { WALK_REASON } from "../data/first-steps.js";
import { isAimed, itemById, withCount } from "../data/items.js";
import { AUTO_WALK, TEXT } from "../data/view.js";
import { BOARD_TEXT } from "../data/board-view.js";
import { CARD_TEXT } from "../data/monster-card.js";
import { heroDesc } from "../data/hero-synergy.js";
import { skillById } from "../data/skills.js";
import { skillSign } from "../core/skill-choice.js";
import { artCooldown, artOf, encoreLeft, isArtSlot } from "../core/hero-arts.js";
import { ART_TEXT } from "../data/hero-arts.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {import("../data/keys.js").KeyAction} KeyAction */
/** @typedef {import("../core/walk.js").Walk} Walk */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * @typedef {object} ClickContext
 * @property {() => GameState} state 今の state
 * @property {() => boolean} canAct 盤面を操作できるか（冒険中で、重ねた画面が開いていない）
 * @property {(action: Action) => void} dispatch
 * @property {(input: KeyAction) => void} input キーと同じ入力（投げる向きの選択中なら向きになる）
 * @property {(index: number) => void} chooseItem 持ち物を選ぶ（装備は相手選び、投げる物は向き選び、ほかは使う）
 * @property {() => boolean} aiming 投げる向き・スキルの向きを選んでいるか
 * @property {() => boolean} [confirming] 向きの要らないスキルの範囲を確かめているか（盤面を押すと使う。GD 223 章）
 * @property {(cell: Point) => void} face クリックしたマスの方向を向く（GD 20 章）
 * @property {ReturnType<typeof import("../ui/render.js").createRenderer>} screen
 * @property {import("../ui/selection-sound.js").Select} [select]
 * @property {(text: string | null) => void} [notice] 動けない・止まった理由を短く出す（null は消す。GD 214 章）
 */

/**
 * クリックの係を作る。
 * @param {ClickContext} ctx
 */
export function createClicks(ctx) {
  /** @type {Walk | null} */
  let walk = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;

  const stop = () => { const was = walk !== null; walk = null; clearTimeout(timer); return was; };
  const say = (/** @type {keyof typeof WALK_REASON | null} */ reason) => ctx.notice?.(reason && WALK_REASON[reason]);
  /** 着く前に進めなくなった理由 @param {GameState} state @param {Walk} w */
  const stuck = (state, w) => {
    if (w.target === null) return walkBlock(state, w.goal);
    const m = state.monsters.find((x) => x.id === w.target);
    return !m || canReach(state.map, state.player, m) ? null : "unreachable";
  };
  /** 1 歩進め、止まる理由がなければ次の 1 歩を予約する */
  const stepWalk = () => {
    if (!walk) return;
    const prev = ctx.state();
    const dir = ctx.canAct() ? walkStep(prev, walk) : null;
    if (!dir) { if (ctx.canAct()) say(stuck(prev, walk)); stop(); return; }
    ctx.dispatch({ type: "move", dir });
    if (!walk) return; // 途中で窓が出て、止められた（GD 236 章）
    const next = ctx.state();
    const why = next === prev ? "blocked" : walkStop(prev, next, walk);
    if (why) {
      if (why === "enemy" || why === "damage") say(why);
      else if (why === "arrived") say(stuck(next, walk));
      stop();
      return;
    }
    timer = setTimeout(stepWalk, AUTO_WALK.stepMs);
  };
  /** @param {Walk} w */
  const start = (w) => { stop(); walk = w; stepWalk(); };

  /** 自分のメニュー @param {number} left @param {number} top */
  const openSelf = (left, top) => {
    const state = ctx.state();
    ctx.screen.popup.open(heroName(state), [
      { label: TEXT.menuWait, onClick: () => ctx.input({ type: "wait" }) },
      { label: BOARD_TEXT.menuSkill, sound: "open", onClick: () => openSkills(left, top), disabled: state.player.skills.length === 0 },
      { label: TEXT.menuFoot, onClick: () => ctx.input({ type: "foot" }), disabled: !hasFoot(state) },
      { label: TEXT.menuStatus, onClick: () => ctx.input({ type: "status" }) },
    ], left, top);
  };
  /** 自分のスキルの一覧。選んだあとはスキルのボタンと同じ（向き・相手が要るものは、続けて選ぶ） @param {number} left @param {number} top */
  const openSkills = (left, top) => {
    const state = ctx.state();
    ctx.screen.popup.open(`${heroName(state)}: ${BOARD_TEXT.menuSkill}`, [
      ...state.player.skills.map((s, slot) => {
        const art = isArtSlot(state, slot) ? artOf(state) : null; // 受付中は大技（GD 249.5）
        if (art) return { label: art.name, glow: true, tip: ART_TEXT.tip(art, encoreLeft(state), skillById(s.id).name, artCooldown(state.player, art)), onClick: () => ctx.input({ type: "skill", slot }) };
        const skill = skillById(s.id);
        const sign = skillSign(state, slot);
        return {
          label: s.cd > 0 ? `${skill.name}（${BOARD_TEXT.skillReason("cooldown", s.cd)}）` : skill.name, disabled: s.cd > 0, glow: sign !== null && sign !== "hit",
          tip: CARD_TEXT.skillTip(skill.name, heroDesc(skill), s.cd) + (sign ? `\n${BOARD_TEXT.opening[sign]}` : ""),
          onClick: () => ctx.input({ type: "skill", slot }),
        };
      }),
      { label: BOARD_TEXT.menuBack, sound: "cancel", onClick: () => openSelf(left, top) },
    ], left, top);
  };

  return {
    /** 自動移動を止める（キー入力・もう一度のクリック）。返り値は歩いていたか */
    stop,
    /** @returns {boolean} 自動移動中か */
    walking: () => walk !== null,
    /** 盤面を見渡してよいか（GD 251 章）。よければ自動移動を止める。窓やメニューが開いている・向きの選択中・範囲の確認中は false @returns {boolean} */
    look() {
      if (!ctx.canAct() || ctx.aiming() || ctx.confirming?.() || ctx.screen.menu.isOpen() || ctx.screen.popup.isOpen()) return false;
      stop();
      return true;
    },
    /**
     * 盤面のマスをクリックした（left・top は root 内の位置）。歩いている途中なら止めるだけ。
     * 指で歩けない所を押したら、すぐ近くの歩けるマスを押したことにする（touch-cell.js）。
     * @param {Point} cell @param {number} left @param {number} top @param {Point | null} [touch] 指で押した位置（マス単位の小数）。マウスなら null
     */
    board(cell, left, top, touch = null) {
      if (ctx.select && (ctx.screen.menu.isOpen() || ctx.screen.popup.isOpen())) ctx.select("cancel");
      ctx.screen.menu.close();
      ctx.screen.popup.close();
      if (walk) { stop(); say("stopped"); return; }
      say(null);
      if (!ctx.canAct()) return;
      const state = ctx.state();
      const p = state.player;
      if (ctx.confirming?.()) { ctx.input({ type: "confirm" }); return; }
      if (ctx.aiming()) { // 投げる向き: クリックしたマスの方向
        const dir = directionTo(p, cell);
        if (dir) ctx.input({ type: "move", dir });
        else ctx.select?.("blocked");
        return;
      }
      if (touch) cell = touchCell(state, cell, touch);
      ctx.face(cell);
      if (cell.x === p.x && cell.y === p.y) {
        ctx.select?.("open");
        openSelf(left, top);
        return;
      }
      const m = visibleMonsterAt(state, cell);
      if (m) { ctx.select?.("open"); ctx.screen.menu.open(state, m, left, top); return; }
      const around = cornerWalk(state, cell); // 壁の角をはさんだ斜め隣は、2 歩で回り込む
      if (around === "clear") { start({ goal: cell, target: null }); return; }
      if (around) { ctx.select?.("blocked"); say(around); return; }
      const dir = chebyshev(p, cell) === 1 ? directionTo(p, cell) : null;
      if (dir) {
        ctx.input({ type: "move", dir });
        if (!isWalkable(state.map, cell)) say("wall");
        return;
      }
      const why = walkBlock(state, cell);
      if (why) { ctx.select?.("blocked"); say(why); }
      else start({ goal: cell, target: null });
    },
    /**
     * 離れたモンスターに近づく（隣に着いたら止まる）。
     * @param {number} id
     */
    approach(id) {
      ctx.screen.menu.close();
      const m = ctx.state().monsters.find((x) => x.id === id);
      if (m && ctx.canAct()) start({ goal: { x: m.x, y: m.y }, target: id });
    },
    /**
     * 持ち物をクリックした: 使う / 装備する / 投げる / 置く のメニュー（2 個以上なら、1 つ置くかまとめて置くか）。
     * @param {number} index @param {number} left @param {number} top @param {import("../ui/popup.js").PopupPlace} [from] 持ち物を隠さずに出す所
     */
    item(index, left, top, from) {
      stop();
      say(null);
      ctx.screen.menu.close();
      const state = ctx.state();
      const kind = state.inventory[index];
      if (!ctx.canAct() || kind === undefined) return;
      const item = itemById(kind);
      const main = item.effect === "equip" ? { label: TEXT.itemEquip, tip: TEXT.itemEquipTip } : isAimed(item) ? { label: TEXT.itemThrow, tip: TEXT.itemThrowTip } : { label: TEXT.itemUse };
      const held = countAt(state, index);
      const drop = (/** @type {string} */ label, /** @type {number} */ count) => ({ label, onClick: () => ctx.dispatch({ type: "drop", index, count }), disabled: !canDrop(state, index, count) });
      ctx.screen.popup.open(withCount(item.name, held), [
        { ...main, onClick: () => ctx.chooseItem(index) },
        ...(held > 1 ? [drop(TEXT.itemDropOne, 1), drop(TEXT.itemDropAll(held), held)] : [drop(TEXT.itemDrop, 1)]), // GD 229 章
      ], left, top, from);
    },
  };
}

/**
 * from から to の方向（8 方向。同じマスなら null）。
 * @param {Point} from
 * @param {Point} to
 * @returns {import("@kit/grid").Dir | null}
 */
export function directionTo(from, to) {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (dx === 0 && dy === 0) return null;
  return DIRECTIONS.find((d) => { const v = delta(d); return v.x === dx && v.y === dy; }) ?? null;
}
