// ログに出す名前（GD 228 章）: 同じ名前の敵と仲間が同じ階にいるときだけ「敵の」「仲間の」を付ける。戦闘・技・毒・回復・倒れた知らせは、どれもこれを使う。
import { MESSAGES } from "../data/messages.js";
import { heroName } from "./hero-name.js";
import { monsterName } from "./monster.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */

/** 色違いと中ボスの印を除いた名前（印は見落としやすいので、印だけの違いは同じ名前とみなす） @param {Monster} m */
const plain = (m) => monsterName({ ...m, shiny: false, home: null });

/**
 * ログに出す u の名前。見えていない敵（化けた敵・土の中の敵も）がいることは、仲間の名前から分からないようにする。会う前のぬし専用モンスターは「何者か」のまま。
 * @param {GameState} state
 * @param {import("./reduce.js").Player | Monster | import("./monster.js").Ally} u 仲間は、一覧から外したあと（倒れたとき）でもよい
 * @returns {string}
 */
export function unitName(state, u) {
  if (!("species" in u)) return heroName(state);
  const name = monsterName(u);
  if (state.quiet) return name; // ログを残さない自動プレイでは調べない
  const own = plain(u);
  if (!("equipment" in u)) return !u.disguised && state.allies.some((a) => plain(a) === own) ? MESSAGES.foeName(name) : name;
  const same = state.monsters.filter((m) => !m.disguised && !m.under && plain(m) === own);
  return same.length > 0 && same.some(heroSight(state)) ? MESSAGES.allyName(name) : name;
}
