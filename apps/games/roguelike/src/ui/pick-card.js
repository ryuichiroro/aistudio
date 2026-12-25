// 身につけるものを選ぶ画面の、2 行の選択肢（GD 241 章）: 1 行目に種類・名前・短い札、2 行目に短い文と好相性。全文は、乗せる・Tab で選ぶ・長押しで出す。描画のみ。
import { BUTTON } from "../data/design.js";
import { SYNERGY_TEXT } from "../data/hero-synergy.js";
import { passiveById } from "../data/passives.js";
import { PHONE_QUERY } from "../data/panel.js";
import { PASSIVE_BRIEFS, PASSIVE_LAST_BRIEFS, PICK_TEXT as T, SKILL_BRIEFS } from "../data/pick-text.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { skillById } from "../data/skills.js";
import { THEME } from "../data/view.js";
import { pairsFor } from "../core/hero-synergy.js";
import { countOf } from "../core/level-choice.js";
import { createButton, setLine } from "./button.js";
import { setKeyText } from "./key-text.js";
import { phrases, setPhrases } from "./phrase.js";
import { skillFacts } from "./play-text.js";
import { artCooldown } from "../core/hero-arts.js";
import { ART_TEXT } from "../data/hero-arts.js";

/** @typedef {import("../core/level-choice.js").LevelOption} LevelOption */
/** @typedef {{ kind: LevelOption["kind"], label: string, name: string, tags: string[], brief: string, pairs: string[], detail: string }} PickModel label は種類の札、tags は右端の札、pairs は今持っている好相性の相手、detail は全文（改行つき） */

/** 札と 2 行目の文字の大きさ（窓の文字を縮めても、画面上で 12px 以上） */
const SMALL = "max(0.86em, calc(12 * var(--px, 1px)))";
/** 押せる高さ */
export const PICK_HEIGHT = "calc(44 * var(--px, 1px))";

/**
 * 選択肢に出す中身。
 * @param {Pick<import("../core/reduce.js").Player, "skills" | "passives"> | null} player 主人公（好相性と、重ねた数）。仲間の技なら null（好相性は出さない）
 * @param {LevelOption} option
 * @param {string} [label] 種類の代わりに出す札（最初の技の使い方）
 * @returns {PickModel}
 */
export function pickModel(player, { kind, id }, label) {
  const pairs = player ? pairsFor(player, id) : [];
  const own = pairs.length > 0 ? [SYNERGY_TEXT.pairs(pairs)] : [];
  const shared = { kind, label: label ?? T.kinds[kind], pairs };
  if (kind === "passive") {
    const p = passiveById(id);
    const n = countOf(player?.passives ?? [], id);
    return { ...shared, name: p.name, tags: [T.count(n, p.max)], brief: (n === p.max - 1 ? PASSIVE_LAST_BRIEFS[id] : undefined) ?? PASSIVE_BRIEFS[id] ?? p.desc, detail: [T.detail(T.kinds.passive, p.name), p.desc, PLAY_TEXT.choiceRank(n, p.max), ...own].join("\n") };
  }
  const s = skillById(id);
  if (s.art && !label) shared.label = ART_TEXT.label;
  const wait = s.art && player ? artCooldown(player, s) : s.cooldown;
  const attacks = s.kind === "strike" || s.kind === "ranged" || s.kind === "area";
  return {
    ...shared, name: s.name, tags: [...(attacks && s.power ? [T.power(s.power)] : []), T.wait(wait)],
    brief: SKILL_BRIEFS[id] ?? s.desc, detail: [T.detail(s.art ? ART_TEXT.label : T.kinds.skill, s.name), ...skillFacts(id, player !== null).lines, ...(s.art ? [ART_TEXT.wait(wait)] : []), ...own].join("\n"),
  };
}

/**
 * 選択肢を作る。画面に置いたあとで fitPairs を呼ぶ。
 * @param {PickModel} model
 * @param {object} options
 * @param {number | null} options.index 番号キーの順番（押せないものは null）
 * @param {() => void} [options.onPick] 押したとき。省くと、見るだけの枠になる
 * @param {import("@kit/tooltip").Tooltip} [options.tooltip] 全文を出すもの
 * @param {HTMLElement} [options.beside] 全文を、できればこの要素（窓）の横に出す
 * @returns {HTMLElement}
 */
export function createPickCard(model, { index, onPick, tooltip, beside }) {
  const el = onPick ? createButton("", undefined, { layout: "card", sound: "none" }) : document.createElement("div");
  el.dataset.pick = model.kind;
  Object.assign(el.style, { flex: "none", minHeight: PICK_HEIGHT, padding: "4px 8px", fontSize: "inherit" });
  if (!onPick) {
    Object.assign(el.style, { boxSizing: "border-box", padding: "6px 10px", lineHeight: "1.35", border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px` });
    el.tabIndex = 0; // 見るだけの枠でも、Tab で選んで全文を読める
  }
  const name = document.createElement("span");
  setKeyText(name, T.name(model.name, index));
  Object.assign(name.style, { flex: "1 1 auto", color: THEME.strong, fontSize: "1.1em", fontWeight: "bold" });
  const head = row(small(model.label, model.kind === "passive" ? THEME.success : THEME.cold), name, ...model.tags.map((tag) => small(tag, BUTTON.note)));
  const brief = setPhrases(small("", BUTTON.note), model.brief);
  Object.assign(brief.style, { flex: "0 1 auto", whiteSpace: "normal", fontWeight: "normal" });
  const body = row(brief);
  Object.assign(body.style, { flexWrap: "wrap", columnGap: "6px", rowGap: "0" });
  if (model.pairs.length > 0) {
    const badge = small(T.pairs(model.pairs), THEME.accent);
    badge.style.marginLeft = "auto";
    badge.dataset.pairs = JSON.stringify(model.pairs);
    body.append(badge);
    if (onPick) setLine(el, THEME.accent);
  }
  el.append(head, body);
  tooltip?.attach(el, () => phrases(model.detail), { beside, focus: true, keepWords: true });
  if (onPick) el.addEventListener("click", onPick); // 長押しのあとの click を止める処理（tooltip）より後に付ける
  return el;
}

/**
 * 好相性の札を、入る長さにする: 相手を全部書いて文の右に入らなければ「ほか n つ」に縮める。それでも入らなければ、下の行の右に置く。
 * @param {HTMLElement} root 選択肢を置いた窓（画面に出ていること）
 */
export function fitPairs(root) {
  for (const badge of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll("[data-pairs]"))) {
    const names = /** @type {string[]} */ (JSON.parse(badge.dataset.pairs ?? "[]"));
    const body = /** @type {HTMLElement} */ (badge.parentElement);
    const text = /** @type {HTMLElement} */ (body.firstElementChild);
    const beside = () => badge.offsetTop < text.offsetTop + text.offsetHeight;
    badge.textContent = T.pairs(names);
    if (names.length < 2 || beside()) continue;
    badge.textContent = T.pairsShort(names);
    if (beside()) continue;
    badge.textContent = T.pairs(names);
    if (badge.offsetWidth > body.clientWidth) badge.textContent = T.pairsShort(names);
  }
}

/** 詳しい説明の出し方の短い案内（スマホは長押し、PC は乗せる） @returns {string} */
export const moreHint = () => T.more[matchMedia(PHONE_QUERY).matches ? "phone" : "pc"];

/** 横並びの 1 行 @param {...HTMLElement} items @returns {HTMLElement} */
function row(...items) {
  const el = document.createElement("div");
  Object.assign(el.style, { display: "flex", alignItems: "baseline", columnGap: "8px" });
  el.append(...items);
  return el;
}

/** 折り返さない小さい文字 @param {string} text @param {string} color @returns {HTMLElement} */
function small(text, color) {
  const el = document.createElement("span");
  el.textContent = text;
  Object.assign(el.style, { flex: "none", color, fontSize: SMALL, fontWeight: "bold", whiteSpace: "nowrap" });
  return el;
}
