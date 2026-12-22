// レベルアップの選択の画面（GD 35.1・47 章）: 上がった能力と、スキル 2 つとパッシブ 2 つを 1 枚に並べ、1 つ選ぶ。能力ポイント（GD 172 章）はボタンを押したときだけ、同じ窓の中で振る。最初の技（GD 223 章）も同じ画面で選ぶ。描画のみ。
import { THEME } from "../data/view.js";
import { ALLOT_TEXT } from "../data/allot.js";
import { HERO_SKILLS } from "../data/skills.js";
import { passiveById, PASSIVE_FINDS, SHRINE_TEXT } from "../data/passives.js";
import { LEVEL_PICK_SIZES, PLAY_TEXT as T } from "../data/play-text.js";
import { pointsLeft } from "../core/allot.js";
import { countOf } from "../core/level-choice.js";
import { choosingFirstSkill, firstRoleOf } from "../core/first-skill.js";
import { FIRST_SKILL_TEXT } from "../data/first-skill.js";
import { offersPoints } from "../input/level-pick.js";
import { createAllotPanel } from "./allot-panel.js";
import { overlayButton } from "./ally-compare.js";
import { card, line } from "./learn.js";
import { skillFacts } from "./play-text.js";
import { createStatPair } from "./stat-changes.js";
import { pairsFor } from "../core/hero-synergy.js";
import { SYNERGY_TEXT } from "../data/hero-synergy.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./play-text.js").LevelUpView} LevelUpView */

/**
 * 窓の上のほうに出すもの: 見出しと、その下の文、上がった能力（なければ空）、振れる能力ポイント（ボタンを出さないなら 0）。
 * @param {GameState} state levelChoice があるもの
 * @param {LevelUpView | null} levelUp 上がった能力。続けて選ぶ 2 回目からと、途中から再開したときは null
 * @returns {{ title: string, hint: string, stats: LevelUpView["stats"], points: number }}
 */
export function choiceHead(state, levelUp) {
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
 * 画面を作る。state.levelChoice のときだけ出す（hidden か、スキルの入れ替え画面が先なら出さない）。
 * @param {{ onChoose: (index: number) => void, onUi: (cmd: import("./overlay.js").UiCommand) => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean, levelUp?: LevelUpView | null, plan?: import("../core/allot.js").Allot | null) => void }} plan は振る欄を開いているときの、仮の割り振り
 */
export function createChoiceDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: "2", boxSizing: "border-box",
    flexDirection: "column", gap: "5px", padding: "8px 12px", width: "min(calc(94 * var(--vw, 1vw)), 560px)", maxHeight: "calc(98 * var(--dvh, 1dvh))", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "levelChoice";
  element.addEventListener("click", (e) => e.stopPropagation());
  let shown = "", page = "";
  return {
    element,
    update(state, hidden, levelUp = null, plan = null) {
      const choice = state.status === "playing" && !hidden && !state.skillOffer ? state.levelChoice : null;
      element.style.display = choice ? "flex" : "none";
      const key = choice ? JSON.stringify([choice, levelUp, plan, state.player.allot]) : "";
      if (key === shown) return;
      shown = key;
      if (!choice) return;
      element.replaceChildren(...(plan ? allotRows(state, plan, handlers.onUi) : choiceRows(state, choice, levelUp, handlers)));
      for (const size of LEVEL_PICK_SIZES) { // 狭い画面では、送らずに全部見える大きさまで縮める
        element.style.fontSize = size;
        if (element.scrollHeight <= element.clientHeight) break;
      }
      const next = JSON.stringify([choice, plan !== null]);
      if (next !== page) element.scrollTop = 0; // 振っている途中では、送った位置を変えない
      page = next;
    },
  };
}

/** 選ぶ画面の中身 @param {GameState} state @param {NonNullable<GameState["levelChoice"]>} choice @param {LevelUpView | null} levelUp @param {Parameters<typeof createChoiceDialog>[0]} handlers @returns {HTMLElement[]} */
function choiceRows(state, choice, levelUp, handlers) {
  const head = choiceHead(state, levelUp);
  const first = choosingFirstSkill(state);
  const title = line(head.title, THEME.accent);
  Object.assign(title.style, { flex: "1 1 0", minWidth: "0" });
  const bar = document.createElement("div");
  Object.assign(bar.style, { display: "flex", alignItems: "center", gap: "8px", flex: "none" });
  bar.append(title);
  /** @type {HTMLElement[]} */
  const rows = [bar];
  if (head.stats.length > 0) {
    const stats = createStatPair(head.stats);
    stats.style.fontSize = "0.85em";
    rows.push(stats);
  }
  const hint = line(head.hint, THEME.muted);
  hint.style.fontSize = "0.9em";
  if (head.points > 0) {
    const open = overlayButton(ALLOT_TEXT.open(head.points), () => handlers.onUi({ type: "allotOpen" }));
    Object.assign(open.style, { flex: "none", minHeight: "44px", padding: "0 10px", borderColor: THEME.accent, touchAction: "manipulation" });
    bar.append(open);
  }
  return [...rows, hint, ...choice.options.map((o, i) => {
    const passive = o.kind === "passive" ? passiveById(o.id) : null;
    const facts = passive ? { name: passive.name, lines: [passive.desc, T.choiceRank(countOf(state.player.passives, o.id), passive.max)] } : skillFacts(o.id, true);
    const pairs = pairsFor(state.player, o.id); // 今持っているものとの好相性（GD 165 章）
    if (pairs.length > 0) facts.lines.push(SYNERGY_TEXT.pairs(pairs));
    const role = first ? firstRoleOf(o.id) : null;
    const b = card(passive ? T.choicePassive(i, facts.name) : role ? FIRST_SKILL_TEXT.option(i, facts.name, FIRST_SKILL_TEXT.roles[role]) : T.choiceSkill(i, facts.name), facts.lines, "button");
    b.style.flex = "none"; // 入りきらないときは、縮めずに送る
    if (passive) b.style.borderColor = THEME.success;
    b.addEventListener("click", () => handlers.onChoose(i));
    return b;
  })];
}

/** 能力ポイントを振る欄。閉じると選ぶ画面に戻る @param {GameState} state @param {import("../core/allot.js").Allot} plan @param {Parameters<typeof createChoiceDialog>[0]["onUi"]} onUi @returns {HTMLElement[]} */
function allotRows(state, plan, onUi) {
  const back = overlayButton(ALLOT_TEXT.back, () => onUi({ type: "allotClose" }));
  back.dataset.choiceSound = "cancel";
  Object.assign(back.style, { minHeight: "44px", touchAction: "manipulation" });
  const keys = line(ALLOT_TEXT.keys, THEME.muted);
  keys.style.fontSize = "0.85em";
  return [createAllotPanel(state, plan, onUi), keys, back];
}
