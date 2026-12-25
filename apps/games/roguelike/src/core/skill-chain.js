// 技つなぎ（GD 265 章）: 主人公が続けて技を使った回数と、パッシブを持つ間のバフ（player.link）。数値は data/passives.js の CHAIN。
import { CHAIN } from "../data/passives.js";
import { passiveAmount } from "./effective.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** step は連続の段（2 回目 = 2 〜 CHAIN.up の最後 = 4）、turns は残りのターン @typedef {{ step: number, turns: number }} Link */
/** count は今の連続の回数（途切れていれば 0）、rate と turns は次に技を続けたときの倍率と残り、held は続けても段もターンも変わらないか @typedef {{ count: number, rate: number, turns: number, held: boolean }} ChainView */

/** @param {Pick<Player, "passives">} p @param {Link | undefined} link @returns {number} */
const rateOf = (p, link) => (link ? CHAIN.up[link.step - 2] * passiveAmount(p, "chain") : 0);

/** 主人公が与えるダメージに今足す割合（バフがなければ 0） @param {Pick<Player, "passives" | "link">} p @returns {number} */
export const chainUp = (p) => rateOf(p, p.link);

/** turn に入った時点で続いている連続の回数（前のターンに技を使っていなければ 0） @param {Pick<Player, "flow">} p @param {number} turn @returns {number} */
export const chainCount = ({ flow }, turn) => (flow && turn - flow.turn === 1 ? flow.n ?? 1 : 0);

/**
 * n 回目の技を使ったあとのバフ。今のバフより低い段なら、段もターンも変えない（同じ物を返す）。
 * @param {Pick<Player, "passives" | "link">} p
 * @param {number} n
 * @returns {Link | undefined}
 */
function linkAfter(p, n) {
  const step = Math.min(n, CHAIN.up.length + 1);
  if (n < 2 || passiveAmount(p, "chain") === 0 || (p.link && step < p.link.step)) return p.link;
  return { step, turns: Math.min(CHAIN.most, (p.link?.turns ?? 0) + CHAIN.extend) };
}

/**
 * 主人公が技を使った: 連続の回数を返し、バフを付けるか延ばす。使ったターンの終わりにも 1 減るので、1 多く入れる。
 * @param {GameState} draft
 * @returns {number}
 */
export function linkSkill(draft) {
  const p = draft.player;
  const n = chainCount(p, draft.turn) + 1;
  const link = linkAfter(p, n);
  if (link && link !== p.link) p.link = { ...link, turns: link.turns + 1 };
  return n;
}

/** ターンの終わりに、残りを 1 減らす @param {Player} p */
export function tickLink(p) {
  if (!p.link) return;
  if (p.link.turns > 1) p.link = { ...p.link, turns: p.link.turns - 1 };
  else delete p.link;
}

/** 札の説明に出す、今の連続と次の見込み @param {Pick<GameState, "player" | "turn">} state @returns {ChainView} */
export function chainView({ player, turn }) {
  const count = chainCount(player, turn);
  const next = linkAfter(player, count + 1);
  return { count, rate: rateOf(player, next), turns: next?.turns ?? 0, held: next === player.link };
}
