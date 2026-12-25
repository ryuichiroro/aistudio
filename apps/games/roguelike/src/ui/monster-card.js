// モンスターのカード（GD 38 章）: 絵・名前・ランク・個体値・能力値・スキル・装備。中身は ui/card-model.js が作る。描画のみ。
import { STAR } from "../data/design.js";
import { IV_STARS, THEME } from "../data/view.js";
import { BADGE_COLORS, CARD_TEXT, DIFF_MARKS, MONSTER_CARD, RANK_COLORS } from "../data/monster-card.js";
import { FUSE_TEXT } from "../data/fuse.js";
import { cardModel } from "./card-model.js";
import { numText } from "./num-text.js";
import { allyPortrait } from "./monster-portrait.js";
import { KEEP_WORDS, phrases, twoLineWidth } from "./phrase.js";

/** @typedef {import("../core/monster.js").Ally} Ally */

/** ランクの印の文字の大きさ（em） */
const RANK_FONT = MONSTER_CARD.rankFont;
/** そろえて並べるカードの段: 名前・表・スキル・装備・足す行・ボタン。見出しのあるカードと並べるときは、その上に見出しの段が付く */
const ROWS = Object.freeze(["auto", "auto", "auto", "auto", "1fr", "auto"]);
/** 小さい文字の大きさ。画面上で 12px より小さくしない @param {number} em */
const small = (em) => `max(${em}em, ${MONSTER_CARD.minText})`;
/** 表の数字 */
const NUMBER = Object.freeze({ textAlign: "right", color: THEME.strong, fontWeight: "bold" });

/**
 * カードを作る。
 * @param {Ally} ally
 * @param {import("@kit/tooltip").Tooltip} tooltip スキルの説明（乗せる・長押し）
 * @param {{ rival?: Ally, big?: boolean, compact?: boolean, heading?: string, notes?: (string | HTMLElement)[], gearApart?: boolean, under?: readonly string[], spriteScale?: number, action?: HTMLElement, selected?: boolean, aligned?: boolean, headed?: boolean }} [options]
 *   rival は比べる相手（高い・低いの印を付ける）、big は大きな絵、heading は上に出す見出し（あれば枠も目立たせる）、notes はボタンのすぐ上に足す行、under は名前のすぐ下に出す行（おすすめのクラス。GD 232 章）、gearApart はスキルと装備をカードの外に出すか（ステータス画面。GD 79・235 章）、spriteScale は絵の倍率を変えるとき、action はボタン（いちばん下に、カードの幅いっぱいで置く。GD 237 章）、compact は並べて選ぶ画面の詰めた大きさ（GD 156 章）、selected は選んだ仲間（枠を光らせる）、aligned は grid（cardGrid）の中に置くか（同じ段のカードと、名前・表・スキル・装備・ボタンの始まる高さがそろう）、headed は aligned のカードに見出しの段を取るか（見出しのあるカードと並べるとき、ないカードにも付ける）
 * @returns {HTMLElement}
 */
export function createMonsterCard(ally, tooltip, { rival, big = false, compact = false, heading, notes = [], gearApart = false, under = [], spriteScale, action, selected = false, aligned = false, headed = false } = {}) {
  const m = cardModel(ally, rival);
  const size = compact ? MONSTER_CARD.compact : MONSTER_CARD;
  const el = box({
    display: "flex", flexDirection: "column", gap: compact ? "3px" : "6px", padding: compact ? "5px 8px" : "8px 10px", boxSizing: "border-box", minWidth: "0",
    border: `1px solid ${heading ? THEME.accent : THEME.border}`, boxShadow: heading ? `inset 0 0 0 1px ${THEME.accent}` : "none", borderRadius: `${THEME.radius}px`, background: heading ? THEME.background : "transparent",
  });
  if (aligned) {
    const rows = headed ? ["auto", ...ROWS] : ROWS;
    Object.assign(el.style, { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridRow: `span ${rows.length}`, gridTemplateRows: rows.join(" ") });
    el.style.gridTemplateRows = "subgrid"; // 使えないブラウザでは、上の指定のまま（段はそろわないが、中身は同じ）
  }
  el.dataset.card = String(ally.id);
  if (selected) Object.assign(el.style, { borderColor: THEME.accent, boxShadow: `0 0 0 1px ${THEME.accent}, 0 0 12px ${THEME.accent}` });
  if (heading || (aligned && headed)) el.append(text(heading ?? "", { color: THEME.accent, fontWeight: "bold" }));

  const head = box({ display: "flex", flexWrap: big ? "wrap" : "nowrap", alignItems: "flex-start", alignContent: "start", gap: "6px 10px", minWidth: "0" });
  const titles = box({ flex: `1 1 ${size.titleMin}em`, minWidth: "0", containerType: "inline-size" }); // 名前の大きさを、この欄の幅から決める
  const nameRow = box({ display: "flex", alignItems: "flex-start", gap: "8px", whiteSpace: "nowrap" });
  const name = text(phrases(m.name), { minWidth: "0", whiteSpace: "normal", lineHeight: "1.25", paddingTop: "0.2em", ...KEEP_WORDS, fontSize: nameSize(m.name, m.rank, big), fontWeight: "bold", color: m.badges.includes("peak") ? BADGE_COLORS.peak : THEME.strong });
  name.dataset.cardName = "";
  nameRow.append(name, rankMark(m.rank, big));
  const badges = box({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "3px 6px", fontSize: small(0.8), whiteSpace: "nowrap" });
  if (m.species) badges.append(text(CARD_TEXT.species(m.species), { color: THEME.muted }));
  if (m.role) badges.append(badge(m.role, THEME.accent)); // クラスの印（GD 157 章）
  for (const b of m.badges) badges.append(badge(CARD_TEXT.badges[b], BADGE_COLORS[b]));
  const sub = box({ display: "flex", flexWrap: "wrap", columnGap: "12px", whiteSpace: "nowrap" });
  const total = numText(CARD_TEXT.ivTotal(m.total.value));
  total.append(diffMark(m.total.diff));
  sub.append(numText(CARD_TEXT.level(m.level)), ...(m.fuse ? [text(FUSE_TEXT.badge(m.fuse), { color: THEME.accent })] : []), total);
  titles.append(nameRow, ...under.map((u, i) => text(phrases(u), { display: "block", ...KEEP_WORDS, fontSize: small(0.92), color: i === 0 ? THEME.accent : THEME.text })), ...(badges.childElementCount ? [badges] : []), sub);
  const portrait = allyPortrait(ally, spriteScale ?? (big ? MONSTER_CARD.bigScale : size.spriteScale));
  portrait.dataset.titleSprite = "";
  portrait.style.margin = "0 auto"; // 名前が下の行へ回ったときは中央に
  head.append(portrait, titles);

  const tables = box({ display: "flex", flexWrap: "wrap", gap: "6px 1em", flex: `1 1 ${size.tablesMin}em`, minWidth: "0", fontSize: small(0.85) });
  tables.append(ivTable(m.stats, !!rival), statTable(m.stats, !!rival));
  const info = gearApart ? [] : [skillList(m.skills, tooltip, el), equipmentList(m.equipment)];
  const foot = notes.map((n) => (typeof n === "string" ? text(phrases(n), { ...KEEP_WORDS, fontSize: small(0.92) }) : n));
  if (action) Object.assign(action.style, { width: "100%", marginTop: "auto", whiteSpace: "nowrap" });
  if (aligned) {
    for (const part of info) part.style.fontSize = small(0.92);
    const extra = box({ display: "flex", flexDirection: "column", gap: "3px", alignSelf: "end" });
    extra.append(...foot);
    el.append(head, tables, ...info, extra, ...(action ? [action] : []));
    return el;
  }
  const body = box({ display: "flex", flexWrap: "wrap", gap: "6px 16px" }); // 横に広いカードだけ、表の右にスキルと装備が並ぶ
  body.append(tables);
  if (info.length > 0) {
    const column = box({ flex: `1 1 ${size.infoMin}em`, minWidth: "0", fontSize: small(0.92) });
    column.append(...info);
    info[1].style.marginTop = "4px";
    body.append(column);
  }
  el.append(head, body, ...foot, ...(action ? [action] : []));
  return el;
}

/**
 * カードを並べる入れ物。入る数だけ横に並べ、aligned のカードなら、同じ段で中身とボタンの高さがそろう。1 枚の幅は gridMax まで。
 * @param {HTMLElement[]} cards @returns {HTMLElement}
 */
export function cardGrid(cards) {
  const el = box({ display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${MONSTER_CARD.gridMin}em), 1fr))`, gap: "8px", width: "100%", maxWidth: `${cards.length * MONSTER_CARD.gridMax}em` });
  el.append(...cards);
  return el;
}

/**
 * カードを横に並べて選ぶ窓の幅。枚数に合わせて広げる。
 * @param {number} count カードの枚数 @returns {string}
 */
export function cardRowWidth(count) {
  const { cardWidth, minWidth, columns } = MONSTER_CARD.row;
  return `min(calc(94 * var(--vw, 1vw)), ${Math.max(minWidth, Math.min(count, columns) * cardWidth)}px)`;
}

/**
 * 名前の文字の大きさ: 欄の幅からランクの印を引いた残りに、2 行までで全部収まるまで小さくする（GD 237 章）。
 * @param {string} name @param {string} rank @param {boolean} big @returns {string}
 */
function nameSize(name, rank, big) {
  const { min, minPx, normal, bigger, markPad } = MONSTER_CARD.name;
  const width = twoLineWidth(name);
  const mark = rank.length * (big ? RANK_FONT.big : RANK_FONT.normal) * 0.75;
  return `clamp(max(${min}em, calc(${minPx} * var(--px, 1px))), calc((100cqi - ${mark}em - ${markPad}px) / ${width}), ${big ? bigger : normal}em)`;
}

/** @param {string} label @param {string} color @returns {HTMLElement} 枠つきの小さな印 */
function badge(label, color) {
  return text(label, { padding: "0 5px", color, border: `1px solid ${color}`, borderRadius: `${THEME.radius}px` });
}

/** @param {string} rank @param {boolean} big @returns {HTMLElement} 色付きの大きなランクの印 */
function rankMark(rank, big) {
  const color = RANK_COLORS[rank];
  const el = text(rank, { color, border: `2px solid ${color}`, borderRadius: `${THEME.radius}px`, padding: "0 7px", lineHeight: "1.2", fontWeight: "bold", flex: "none", fontSize: `${big ? RANK_FONT.big : RANK_FONT.normal}em` });
  el.dataset.rank = rank;
  return el;
}

/**
 * 見出しと行の表。列の幅は決めておき、中身が長いときだけその列が広がる（重ならない）。
 * @param {string} title
 * @param {string[]} columns 列の幅
 * @param {HTMLElement[][]} rows
 * @returns {HTMLElement}
 */
function table(title, columns, rows) {
  const el = box({ display: "grid", gridTemplateColumns: columns.join(" "), columnGap: "0.35em", alignContent: "start", flex: "1 1 auto", whiteSpace: "nowrap" });
  el.dataset.cardTable = title;
  el.append(text(title, { color: THEME.muted, gridColumn: "1 / -1", borderBottom: `1px solid ${THEME.border}`, marginBottom: "2px" }), ...rows.flat());
  return el;
}

/** 個体値の星。付いた分も空の分も塗りの ★ で、色で分ける @param {string} stars ★ と ☆ の並び @returns {HTMLElement} */
function starMarks(stars) {
  const el = text("", {});
  const full = stars.split(IV_STARS.full).length - 1;
  el.setAttribute("aria-hidden", "true"); // 数字が隣にある
  el.append(text(IV_STARS.full.repeat(full), { color: STAR.full }), text(IV_STARS.full.repeat(stars.length - full), { color: STAR.empty }));
  return el;
}

/** 個体値の表: 能力の名前・★・数字（比べるときは印も） @param {import("./card-model.js").StatRow[]} rows @param {boolean} compared @returns {HTMLElement} */
function ivTable(rows, compared) {
  const { label, stars, iv, diff } = MONSTER_CARD.columns;
  return table(CARD_TEXT.columnIv, [label, stars, iv, ...(compared ? [diff] : [])], rows.map((r) => [
    text(r.label, { color: THEME.muted }), starMarks(r.stars), text(String(r.iv), NUMBER), ...(compared ? [diffMark(r.ivDiff)] : []),
  ]));
}

/** 能力値の表: 能力の名前・値・装備の補正（あるときだけ。比べるときは印も） @param {import("./card-model.js").StatRow[]} rows @param {boolean} compared @returns {HTMLElement} */
function statTable(rows, compared) {
  const { label, value, bonus, diff } = MONSTER_CARD.columns;
  const geared = rows.some((r) => r.bonus);
  return table(CARD_TEXT.columnStat, [label, value, ...(geared ? [bonus] : []), ...(compared ? [diff] : [])], rows.map((r) => [
    text(r.label, { color: THEME.muted }), text(r.value, NUMBER),
    ...(geared ? [text(r.bonus, { color: r.bonus.startsWith("(−") ? THEME.danger : THEME.success, fontWeight: "bold", textAlign: "right" })] : []), ...(compared ? [diffMark(r.valueDiff)] : []),
  ]));
}

/**
 * スキルの名前を並べる。乗せる・長押しで説明。
 * @param {{ name: string, tip: string }[]} skills
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @param {HTMLElement} card 説明を出す幅（隣のカードを隠さない）
 * @returns {HTMLElement}
 */
function skillList(skills, tooltip, card) {
  const row = box({ display: "flex", flexWrap: "wrap", alignItems: "flex-start", alignContent: "start", gap: "3px 6px" });
  for (const s of skills) {
    const chip = text(s.name, { padding: "1px 6px", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: "help", touchAction: "manipulation" });
    chip.dataset.skillName = s.name;
    tooltip.attach(chip, () => phrases(s.tip), { within: card, keepWords: true });
    row.append(chip);
  }
  if (skills.length === 0) row.append(text(CARD_TEXT.none, {}));
  return labeled("skills", CARD_TEXT.skills, row);
}

/** 装備の一覧。「最大 HP +30」のような 1 つの効果の途中では折り返さない @param {string[]} equipment @returns {HTMLElement} */
function equipmentList(equipment) {
  const list = box({});
  list.append(...(equipment.length > 0 ? equipment : [CARD_TEXT.none]).map((line) => {
    const row = text("", { display: "block", ...KEEP_WORDS });
    const at = line.indexOf("（"); // 効果は緑
    row.append(text(at < 0 ? line : `${line.slice(0, at)}\u200b`, {}), ...(at < 0 ? [] : [text(line.slice(at).replace(/ (?=HP|[+−])/g, "\u00a0"), { color: THEME.success })]));
    return row;
  }));
  return labeled("equipment", CARD_TEXT.equipment, list);
}

/** @param {string} part @param {string} label @param {HTMLElement} content @returns {HTMLElement} 左に見出し、右に中身 */
function labeled(part, label, content) {
  const el = box({ display: "flex", gap: "8px" });
  el.dataset.cardPart = part;
  Object.assign(content.style, { flex: "1", minWidth: "0" });
  el.append(text(label, { color: THEME.muted, flex: "none", width: "3em" }), content);
  return el;
}

/** @param {import("./card-model.js").Diff} diff @returns {HTMLElement} 上向き / 下向きの印（同じなら空） */
function diffMark(diff) {
  const mark = diff && DIFF_MARKS[diff];
  const el = text(mark ? mark.text : "", mark ? { color: mark.color } : {});
  if (diff) el.dataset.diff = diff;
  return el;
}

/** @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function box(style) {
  const el = document.createElement("div");
  Object.assign(el.style, style);
  return el;
}

/** @param {string} content @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function text(content, style) {
  const el = document.createElement("span");
  el.textContent = content;
  Object.assign(el.style, style);
  return el;
}
