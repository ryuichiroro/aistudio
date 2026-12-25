// ぬしの知らせ（GD 225 章）: いま知らせることを state だけから決め、読み終えたら個体に印（told）を付ける。乱数とターンは進めない。文言は data/nushi-notice.js。
import { cellsOf } from "./body.js";
import { currentChoice } from "./choices.js";
import { countsAsNushi } from "./elite.js";
import { inRoom } from "./lords.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** 気配（この階のどこかにいる。まとめて 1 つ）か、対面（初めて姿が見えた。1 体ずつ） @typedef {{ kind: "sign" | "meet", ids: number[] }} NushiNotice */

/** 姿を隠していないか @param {Monster} m */
const isOpen = (m) => !m.disguised && !m.under && !m.shade;

/** 姿を隠していないぬしか（化けている・土の中・影は、正体を明かさない） @param {Monster} m @returns {boolean} */
export const isOpenNushi = (m) => m.nushi === true && isOpen(m);

/** 主人公と同じ部屋にいるぬしとぬし専用モンスター（姿を隠しているものも含む。曲・達成のバナー・縁の演出で使う） @param {GameState} state @returns {Monster[]} */
export function nushiInRoom(state) {
  const foes = state.monsters.filter((m) => m.nushi);
  const here = foes.length > 0 ? state.map.rooms.filter((r) => inRoom(r, state.player)) : [];
  return foes.filter((m) => here.some((r) => cellsOf(m).some((p) => inRoom(r, p))));
}

/** 姿を現しているぬしが同じ部屋にいるか（達成のバナーを待たせる・縁の演出を濃くする。GD 245・272 章。隠れているぬしで待つと、いることが分かってしまう） @param {GameState} state @returns {boolean} */
export const nushiHere = (state) => nushiInRoom(state).some(isOpenNushi);

/**
 * 次に知らせること。なければ null。見えているぬしの対面が先で、見えていないぬしの気配はそのあとにまとめる。特殊個体（GD 277 章）は対面だけ。
 * ほかの返事（技・クラスの選択、申し出、階段の確認）を待っている間は null。
 * @param {GameState} state
 * @returns {NushiNotice | null}
 */
export function nextNotice(state) {
  if (state.status !== "playing" || currentChoice(state) !== null) return null;
  const waiting = state.monsters.filter((m) => countsAsNushi(m) && isOpen(m) && m.told !== "met");
  if (waiting.length === 0) return null;
  const sees = heroSight(state); // 視界の計算は重いので、知らせていないぬしがいるときだけ
  const met = waiting.find((m) => sees(m));
  if (met) return { kind: "meet", ids: [met.id] };
  const ids = waiting.filter((m) => m.nushi && m.told === undefined).map((m) => m.id);
  return ids.length > 0 ? { kind: "sign", ids } : null;
}

/**
 * いまの知らせを読み終えた: その個体に印を付ける（draft を書き換える）。やり直しの地点（GD 96 章）にも付け、戻っても同じ知らせを出さない。
 * @param {GameState} draft @param {NushiNotice} notice
 */
export function markTold(draft, notice) {
  const told = notice.kind === "meet" ? /** @type {const} */ ("met") : /** @type {const} */ ("sign");
  const mark = (/** @type {Monster} */ m) => (notice.ids.includes(m.id) ? { ...m, told } : m);
  draft.monsters = draft.monsters.map(mark);
  if (draft.checkpoint) draft.checkpoint = { ...draft.checkpoint, monsters: draft.checkpoint.monsters.map(mark) };
}
