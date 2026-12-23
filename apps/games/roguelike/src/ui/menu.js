// モンスターのコマンドメニュー（GD 3・17・27 章）: 攻撃（離れていれば近づく）・スキル（主人公のスキル一覧。乗せるか長押しで説明）・調べる。描画と入力の受け取りのみ。
// 判定は core/command.js と core/skill-choice.js。範囲のあるスキルは、マウスを乗せる（指は 1 回目に押す）と効果の範囲を盤面に出す。
import { createButton, setDisabled, setLine } from "./button.js";
import { DIRECTIONS, delta } from "@kit/grid";
import { BUTTON, Z } from "../data/design.js";
import { THEME, TEXT, MENU_WIDTH } from "../data/view.js";
import { BOARD_TEXT } from "../data/board-view.js";
import { skillById } from "../data/skills.js";
import { bearing, distance } from "../core/body.js";
import { attackDir, examine } from "../core/command.js";
import { CARD_TEXT } from "../data/monster-card.js";
import { monsterName } from "../core/monster.js";
import { braced } from "../core/foe-guard.js";
import { STYLE_TEXT } from "../data/newcomers2.js";
import { heroOpening } from "../core/hero-synergy.js";
import { heroDesc } from "../data/hero-synergy.js";
import { foeNotes } from "./cell-names.js";
import { createGlow } from "./glow.js";
import { placeMenu } from "./menu-place.js";
import { setPhrases } from "./phrase.js";
import { hasArea, skillChoices, skillReach } from "../core/skill-choice.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */

/**
 * @typedef {object} MonsterMenuHandlers
 * @property {(id: number) => void} onAttack 隣の相手を攻撃
 * @property {(id: number) => void} onApproach 離れた相手に近づく
 * @property {(slot: number, dir: Dir | undefined) => void} onSkill スキルを使う（dir は向きの要るスキルだけ）
 * @property {(reach: import("../core/skill-choice.js").SkillReach | null) => void} onPreview 盤面に出す範囲と、当たる敵・当たらない敵（null で消す）
 * @property {import("./selection-sound.js").Select} onSelect
 * @property {(m: Monster) => import("./menu-place.js").MenuSpace | null} space 置いてよい範囲と、隠さない所（主人公とその敵）。null なら押した所に出す（スマホ）
 */

/**
 * 盤面の上に重ねる小さなメニューを作る。中のクリックは外へ伝えない（外のクリックで閉じる処理と分ける）。
 * @param {MonsterMenuHandlers} handlers
 * @param {import("@kit/tooltip").Tooltip} tooltip スキルの説明（乗せる・長押し）
 * @returns {{ element: HTMLElement, open: (state: GameState, m: Monster, left: number, top: number) => void, close: () => void, isOpen: () => boolean, target: () => number | null }} target は開いている敵の id（閉じていれば null）。その間は、盤面にその敵の名前の札を出さない（GD 240 章）
 */
export function createMonsterMenu(handlers, tooltip) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", display: "none", flexDirection: "column", gap: "4px", padding: "6px 8px",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, minWidth: `${MENU_WIDTH}px`, maxWidth: `${MENU_WIDTH * 1.6}px`, boxSizing: "border-box", zIndex: Z.board,
  });
  element.dataset.menu = "monster";
  element.addEventListener("click", (e) => e.stopPropagation());
  /** 最後に押した指の種類（mouse 以外は、範囲のあるスキルを 1 回目で範囲を出すだけにする） */
  let pointer = "mouse";
  element.addEventListener("pointerdown", (e) => { pointer = e.pointerType; });

  /** @type {{ state: GameState, m: Monster, left: number, top: number } | null} */
  let at = null;
  /** 指で範囲を出しているスキルの枠 */
  let armed = -1;

  const close = () => {
    at = null;
    armed = -1;
    tooltip.hide(); // 消えたボタンからは「離れた」が届かない
    element.style.display = "none";
    handlers.onPreview(null);
  };
  /** 前に出した側。中身が変わっても、入る間は動かさない @type {number | undefined} */
  let side;
  /** 主人公と敵を隠さない所に置く。スマホでは、押した所から、置いた要素の中に収まるように寄せる */
  const place = () => {
    if (!at) return;
    element.style.display = "flex";
    const space = handlers.space(at.m);
    if (space) {
      const p = placeMenu({ width: element.offsetWidth, height: element.offsetHeight }, space, side);
      side = p.side;
      Object.assign(element.style, { left: `${p.left}px`, top: `${p.top}px` });
      return;
    }
    const parent = element.offsetParent ?? document.documentElement;
    element.style.left = `${Math.max(0, Math.min(at.left, parent.clientWidth - element.offsetWidth - 4))}px`;
    element.style.top = `${Math.max(0, Math.min(at.top, parent.clientHeight - element.offsetHeight - 4))}px`;
  };

  /** 攻撃・スキル・調べる */
  const showMain = () => {
    if (!at) return;
    const { state, m } = at;
    const title = heading(monsterName(m));
    const far = attackDir(state, m.id) === null;
    const attack = button(far ? TEXT.menuApproach : TEXT.menuAttack);
    const corner = far && distance(state.player, m) === 1; // 隣なのに届かないのは、壁の角をはさんだ斜めだけ
    attack.title = corner ? BOARD_TEXT.cornerFoe : far ? TEXT.menuAttackFar : "";
    attack.addEventListener("click", () => { const id = m.id; close(); (far ? handlers.onApproach : handlers.onAttack)(id); });
    const skill = button(BOARD_TEXT.menuSkill);
    skill.addEventListener("click", showSkills);
    const look = button(TEXT.menuExamine);
    look.dataset.choiceSound = "cursor";
    const info = document.createElement("div");
    Object.assign(info.style, { whiteSpace: "pre", color: THEME.accent });
    if (braced(state, m)) { // 反撃の構え: 残りのターンと対処を出し、はね返される攻撃は色を変える。選ぶことはできる（GD 228 章）
      Object.assign(info, { textContent: STYLE_TEXT.stanceMenu(m.stance ?? 0) }).style.whiteSpace = "pre-wrap";
      if (!far) { attack.textContent = STYLE_TEXT.stanceAttack; attack.dataset.warn = "stance"; attack.style.color = BUTTON.warn; setLine(attack, THEME.danger); }
    }
    if (corner) Object.assign(info, { textContent: BOARD_TEXT.cornerFoe }).style.whiteSpace = "pre-wrap";
    look.addEventListener("click", () => { info.textContent = TEXT.examine(examine(m)).join("\n"); place(); });
    const lines = foeNotes(state, m).map(effectLine); // 名前の札と同じこと（GD 240 章）
    element.replaceChildren(title, ...lines, ...(braced(state, m) ? [info, attack, skill, look] : [attack, skill, look, info]));
    place();
  };

  /** 主人公のスキル一覧。使えないものは灰色で理由つき */
  const showSkills = () => {
    if (!at) return;
    const { state, m } = at;
    armed = -1;
    const choices = skillChoices(state, m.id);
    const rows = choices.map((c) => {
      const skill = skillById(c.id);
      const b = button(skill.name);
      setDisabled(b, !c.ready);
      const note = document.createElement("span");
      Object.assign(note.style, { marginLeft: "8px", fontSize: "0.85em", fontWeight: "normal", color: BUTTON.note });
      note.textContent = c.reason ? BOARD_TEXT.skillReason(c.reason, c.cd) : "";
      b.append(note);
      const opening = c.ready ? heroOpening(state, m, skill) : null; // この敵にねらい目なら光らせる（GD 154 章）
      if (opening) { setLine(b, THEME.accent); createGlow(b)(true); }
      tooltip.attach(b, () => CARD_TEXT.skillTip(skill.name, heroDesc(skill), c.cd) + (opening ? `\n${BOARD_TEXT.opening[opening]}` : ""), { beside: element });
      const area = hasArea(c.id) ? skillReach(state, c.slot, c.dir ?? roughDir(state.player, m)) : null;
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && area) handlers.onPreview(area); });
      b.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && armed < 0) handlers.onPreview(null); });
      b.addEventListener("click", (e) => {
        if (e.detail !== 0 && pointer !== "mouse" && area && armed !== c.slot) { // 指: 1 回目は範囲を見せるだけ
          armed = c.slot;
          if (c.ready) handlers.onSelect("cursor");
          handlers.onPreview(area);
          for (const r of rows) r.note.textContent = r.reason;
          if (c.ready) note.textContent = BOARD_TEXT.tapAgain;
          return;
        }
        if (!c.ready) return;
        close();
        handlers.onSkill(c.slot, c.dir);
      });
      return { button: b, note, reason: note.textContent };
    });
    const back = button(BOARD_TEXT.menuBack);
    back.dataset.choiceSound = "cancel";
    back.addEventListener("click", () => { tooltip.hide(); handlers.onPreview(null); armed = -1; showMain(); });
    const empty = document.createElement("div");
    empty.style.color = THEME.muted;
    empty.textContent = BOARD_TEXT.noSkills;
    element.replaceChildren(heading(`${monsterName(m)}: ${BOARD_TEXT.menuSkill}`), ...(rows.length > 0 ? rows.map((r) => r.button) : [empty]), back);
    place();
  };

  return {
    element,
    open(state, m, left, top) {
      at = { state, m, left, top };
      side = undefined;
      armed = -1;
      tooltip.hide(); // 出ている名前の札
      handlers.onPreview(null);
      showMain();
    },
    close,
    isOpen: () => at !== null,
    target: () => at?.m.id ?? null,
  };
}

/**
 * まっすぐに並んでいない相手でも、だいたいの向き（範囲の表示に使う）。
 * @param {Point} from @param {import("../core/body.js").Body} to
 * @returns {Dir}
 */
function roughDir(from, to) {
  const b = bearing(from, to);
  return DIRECTIONS.find((d) => { const v = delta(d); return v.x === b.x && v.y === b.y; }) ?? DIRECTIONS[0];
}

/** 状態異常などの 1 行 @param {string} text @returns {HTMLElement} */
function effectLine(text) {
  const el = document.createElement("div");
  el.dataset.line = "effect";
  el.style.fontSize = "0.9em";
  return setPhrases(el, text);
}

/** @param {string} text @returns {HTMLElement} */
function heading(text) {
  const el = document.createElement("div");
  el.textContent = text;
  Object.assign(el.style, { color: THEME.strong, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
  return el;
}

/**
 * @param {string} label
 * @returns {HTMLButtonElement}
 */
function button(label) {
  const b = createButton(label, undefined, { layout: "row" });
  b.style.whiteSpace = "nowrap";
  return b;
}
