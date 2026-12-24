// レベルアップの選択の画面（GD 35.1・47 章）: 上がった能力と、スキル 2 つとパッシブ 2 つを 1 枚に並べ、1 つ選ぶ。選択肢は 2 行の部品（pick-card.js。GD 241 章）。能力ポイント（GD 172 章）はボタンを押したときだけ、同じ窓の中で振る。最初の技（GD 223 章）も同じ画面で選ぶ。描画のみ。
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { ALLOT_TEXT } from "../data/allot.js";
import { HERO_SKILLS } from "../data/skills.js";
import { POINTS_GLOW } from "../data/board-view.js";
import { PASSIVE_FINDS, SHRINE_TEXT } from "../data/passives.js";
import { LEVEL_PICK_SIZES, PLAY_TEXT as T } from "../data/play-text.js";
import { addAllot, pointsLeft } from "../core/allot.js";
import { choosingFirstSkill, firstRoleOf } from "../core/first-skill.js";
import { FIRST_SKILL_TEXT } from "../data/first-skill.js";
import { ART_TEXT } from "../data/hero-arts.js";
import { heroKit } from "../data/heroes.js";
import { offersPoints } from "../input/level-pick.js";
import { createAllotPanel } from "./allot-panel.js";
import { createButton } from "./button.js";
import { createGlow } from "./glow.js";
import { line } from "./learn.js";
import { createPickCard, fitPairs, moreHint, pickModel } from "./pick-card.js";
import { gainParts } from "./play-text.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./play-text.js").LevelUpView} LevelUpView */

/** 今答える選択。大技（GD 249.5）が先で、同じ窓・同じ札で出す @param {GameState} state @returns {NonNullable<GameState["levelChoice"]> | null} */
function pickOf({ artChoice, levelChoice }) {
  return artChoice ? { level: artChoice.level, options: artChoice.options.map((id) => ({ kind: "skill", id })), pending: [] } : levelChoice ?? null;
}

/**
 * 窓の上のほうに出すもの: 見出しと、その下の文、上がった能力（なければ空）、振れる能力ポイント（ボタンを出さないなら 0）。
 * @param {GameState} state artChoice か levelChoice があるもの
 * @param {LevelUpView | null} levelUp 上がった能力。続けて選ぶ 2 回目からと、途中から再開したときは null
 * @returns {{ title: string, hint: string, stats: LevelUpView["stats"], points: number }}
 */
export function choiceHead(state, levelUp) {
  if (state.artChoice) return { title: ART_TEXT.title, hint: ART_TEXT.hint(heroKit(state.hero)?.skill.name ?? ""), stats: [], points: 0 };
  const choice = /** @type {NonNullable<GameState["levelChoice"]>} */ (state.levelChoice);
  if (choosingFirstSkill(state)) return { title: FIRST_SKILL_TEXT.title, hint: FIRST_SKILL_TEXT.hint, stats: [], points: 0 };
  const shrine = choice.level === PASSIVE_FINDS.level;
  const full = state.player.skills.length >= HERO_SKILLS.max && !shrine;
  if (shrine) return { title: SHRINE_TEXT.title, hint: T.choiceHint(choice.pending.length, full), stats: [], points: 0 };
  return {
    title: levelUp ? T.levelTitle(levelUp.from, levelUp.to) : T.choiceTitle(choice.level),
    hint: (levelUp ? T.levelHint : T.choiceHint)(choice.pending.length, full),
    stats: levelUp?.stats ?? [], points: offersPoints(state) ? pointsLeft(state.player) : 0,
  };
}

/**
 * 画面を作る。state.artChoice か state.levelChoice のときだけ出す（hidden か、スキルの入れ替え画面が先なら出さない）。
 * @param {{ onChoose: (index: number) => void, onUi: (cmd: import("./overlay.js").UiCommand) => void }} handlers
 * @param {import("@kit/tooltip").Tooltip} [tooltip] 選択肢の詳しい説明
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean, levelUp?: LevelUpView | null, plan?: import("../core/allot.js").Allot | null) => void }} plan は振る欄を開いているときの、仮の割り振り
 */
export function createChoiceDialog(handlers, tooltip) {
  const win = createWindow("levelChoice", { size: "medium", zIndex: Z.confirm, onClose: () => handlers.onUi({ type: "allotClose" }) }); // 右上の「戻る」は、能力ポイントを振っている間だけ
  const { element, body } = win;
  let shown = "", page = "";
  return {
    element,
    update(state, hidden, levelUp = null, plan = null) {
      const choice = state.status === "playing" && !hidden && !state.skillOffer ? pickOf(state) : null;
      win.show(Boolean(choice));
      const key = choice ? JSON.stringify([choice, levelUp, plan, state.player.allot]) : "";
      if (key === shown) return;
      shown = key;
      if (!choice) return;
      tooltip?.hide(); // 説明を出していた選択肢が消えるため
      const head = choiceHead(state, levelUp);
      win.heading(plan ? ALLOT_TEXT.title(pointsLeft({ ...state.player, allot: addAllot(state.player.allot, plan) })) : head.title);
      win.closeAs(plan ? "back" : null);
      win.corner.replaceChildren(...(!plan && head.points > 0 ? [pointsButton(head.points, handlers.onUi)] : []));
      body.replaceChildren(...(plan ? allotRows(state, plan, handlers.onUi) : choiceRows(state, choice, head, handlers, { tooltip, beside: element })));
      for (const size of LEVEL_PICK_SIZES) { // 狭い画面では、送らずに全部見える大きさまで縮める
        element.style.fontSize = size;
        fitPairs(element);
        if (body.scrollHeight <= body.clientHeight) break;
      }
      const next = JSON.stringify([choice, plan !== null]);
      if (next !== page) body.scrollTop = 0; // 振っている途中では、送った位置を変えない
      page = next;
    },
  };
}

/** 能力ポイントを振る欄を開くボタン @param {number} points @param {Parameters<typeof createChoiceDialog>[0]["onUi"]} onUi @returns {HTMLElement} */
function pointsButton(points, onUi) {
  const open = createButton(ALLOT_TEXT.open(points), () => onUi({ type: "allotOpen" }), { current: true });
  Object.assign(open.style, { flex: "none", minHeight: "44px", padding: "0 10px" });
  createGlow(open, POINTS_GLOW.button)(true); // ボタンは、振れるポイントが残っているときだけある
  return open;
}

/** 選ぶ画面の中身 @param {GameState} state @param {NonNullable<GameState["levelChoice"]>} choice @param {ReturnType<typeof choiceHead>} head @param {Parameters<typeof createChoiceDialog>[0]} handlers @param {{ tooltip?: import("@kit/tooltip").Tooltip, beside: HTMLElement }} tips @returns {HTMLElement[]} */
function choiceRows(state, choice, head, handlers, tips) {
  const first = !state.artChoice && choosingFirstSkill(state);
  const hint = line(`${head.hint}　${moreHint()}`, THEME.muted);
  hint.style.fontSize = "0.9em";
  return [...(head.stats.length > 0 ? [gainLine(head.stats)] : []), hint, ...choice.options.map((option, index) => {
    const role = first ? firstRoleOf(option.id) : null;
    return createPickCard(pickModel(state.player, option, role ? FIRST_SKILL_TEXT.roles[role] : undefined), { index, onPick: () => handlers.onChoose(index), ...tips });
  })];
}

/** 上がった能力の 1 行（増えた分だけ） @param {LevelUpView["stats"]} stats @returns {HTMLElement} */
function gainLine(stats) {
  const el = document.createElement("div");
  el.dataset.stats = "";
  Object.assign(el.style, { display: "flex", flexWrap: "wrap", columnGap: "1em", fontSize: "max(0.92em, calc(12 * var(--px, 1px)))" });
  el.append(...gainParts(stats).map(({ label, gain }) => {
    const part = document.createElement("span");
    const up = document.createElement("span");
    up.textContent = gain;
    Object.assign(up.style, { color: THEME.success, fontWeight: "bold" });
    part.append(`${label} `, up);
    part.style.whiteSpace = "nowrap";
    return part;
  }));
  return el;
}

/** 能力ポイントを振る欄。閉じると選ぶ画面に戻る @param {GameState} state @param {import("../core/allot.js").Allot} plan @param {Parameters<typeof createChoiceDialog>[0]["onUi"]} onUi @returns {HTMLElement[]} */
function allotRows(state, plan, onUi) {
  const keys = line(ALLOT_TEXT.keys, THEME.muted);
  keys.style.fontSize = "0.86em";
  return [createAllotPanel(state, plan, onUi, undefined, false), keys];
}
