// 大ボスのギミックのヒント（GD 102 章）: 今どうすれば攻撃が通るかと、戦いの途中で知らせる間隔。
import { GALE, BOSS_HINT, BOSS_TEXT, bossInfo } from "../data/bosses.js";
import { isExposed } from "./boss-gate.js";
import { pushEvent, pushLog } from "./log.js";
import { bossInView, cameIntoView } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {{ text: string, locked: boolean, left: number }} Hint left はギミックの残り（燭台・しのぐ突風・鎧・卵の数） */

/**
 * 今の大ボスに攻撃を通す方法。そのまま攻めればよいときは null。
 * @param {GameState} state
 * @param {Monster} m
 * @returns {Hint | null}
 */
export function bossHint(state, m) {
  const style = bossInfo(m.species)?.style;
  if (!style) return null;
  const locked = m.locked === true;
  const marks = (/** @type {string} */ kind) => (state.marks ?? []).filter((k) => k.kind === kind).length;
  const H = BOSS_TEXT.hints;
  switch (style) {
    case "armor": {
      const left = m.armor ?? 0;
      const all = bossInfo(m.species)?.combo ?? 1;
      const done = m.dashes ?? 0;
      return locked || left > 0 ? { text: locked ? H.armorLocked(done, all) : H.armor(left), locked, left: left + all - done } : null;
    }
    case "gale": {
      const left = GALE.holds - (m.held ?? 0);
      if (!locked) return null;
      const wait = m.wind?.at === undefined ? 0 : Math.max(0, m.wind.at - state.turn + 1); // このターンの終わりに吹くなら 1
      return { text: H.gale(m.held ?? 0, GALE.holds, m.wind ? BOSS_TEXT.dirs[m.wind.dir] : "", wait), locked, left };
    }
    case "dark": {
      const left = state.candles.filter((c) => !c.lit).length;
      return isExposed(state, m) ? null : { text: H.dark(locked, state.candles.length - left, state.candles.length), locked, left };
    }
    case "tide": {
      const all = bossInfo(m.species)?.holds ?? 1;
      const held = m.held ?? 0;
      const wait = m.omen?.at === undefined ? 0 : Math.max(0, m.omen.at - state.turn + 1);
      return locked ? { text: H.tide(held, all, wait), locked, left: all - held } : null;
    }
    default: {
      const left = marks("egg");
      return left > 0 ? { text: H.brood, locked, left } : null;
    }
  }
}

/**
 * ターンの終わりに呼ぶ: ギミックが進まないまま first ターンたったら、ヒントを大きな文字とログで出し、あとは every ターンごとに繰り返す。
 * 守りが固まる・解ける、残りが減るたびに数え直す。大ボスが見えない間は数えるだけで出さず、また見えたら今のヒントを 1 回出して、そこから数える（GD 255 章）。draft を書き換える。
 * @param {GameState} draft
 * @param {GameState} before ターンの初めの state
 */
export function tickBossHint(draft, before) {
  const m = draft.bossMet ? draft.monsters.find((x) => bossInfo(x.species) !== null) : undefined;
  if (!m) return;
  const hint = bossHint(draft, m);
  const last = m.hint;
  if (!hint) { delete m.hint; return; }
  const fresh = !last || last.locked !== hint.locked;
  const again = !fresh && last.turns >= BOSS_HINT.first && cameIntoView(draft, m, before);
  const turns = fresh ? 1 : again ? BOSS_HINT.first : hint.left < last.left ? BOSS_HINT.first + 1 : last.turns + 1; // 進んでいる間は、しばらく出さない
  m.hint = { locked: hint.locked, left: hint.left, turns };
  if (turns < BOSS_HINT.first || (turns - BOSS_HINT.first) % BOSS_HINT.every !== 0 || !bossInView(draft, m)) return;
  pushLog(draft, BOSS_TEXT.hintLog(hint.text));
  pushEvent(draft, { kind: "hint", text: hint.text, by: m.id });
}
