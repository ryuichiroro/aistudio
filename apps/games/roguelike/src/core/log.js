// ログ。draft（reduce 内で複製した state）を直接書き換える。
import { LOG_LIMIT } from "../data/rules.js";

/**
 * これまでにログへ足した行の数（捨てた古い行も数える）。数え始める前の途中セーブでは、残っている行の数。
 * @param {{ log: string[], logged?: number }} state
 * @returns {number}
 */
export function logCount(state) {
  return state.logged ?? state.log.length;
}

/**
 * ログに 1 行足す（古い行は LOG_LIMIT を超えた分だけ捨てる）。state.quiet なら何もしない（画面のない自動プレイ）。
 * @param {{ log: string[], logged?: number, quiet?: boolean }} draft
 * @param {string} text
 */
export function pushLog(draft, text) {
  if (draft.quiet) return;
  draft.logged = logCount(draft) + 1;
  draft.log.push(text);
  if (draft.log.length > LOG_LIMIT) draft.log.splice(0, draft.log.length - LOG_LIMIT);
}

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {"player" | number} UnitRef プレイヤーか、仲間・敵の id */
/**
 * そのターンに起きた事実（演出の材料。ui が読む）。位置は起きたときのもの。
 * @typedef {{ kind: "attack", from: Point, to: Point, attacker: UnitRef, target: UnitRef, hit: boolean, damage: number, skill?: string, critical?: boolean, allySupport?: true, backers?: number, critStreak?: number }
 *   | { kind: "defeat", at: Point, id: number, boss: boolean, species?: string, size?: number, partyClear?: boolean, soloClear?: true, guardFloor?: number }
 *   | { kind: "allyDown", at: Point, id: number, cause?: import("./ally-danger.js").DownCause } | { kind: "allyDanger", id: number } | { kind: "recruit", id: number, nushi: boolean } | { kind: "decline" }
 *   | { kind: "levelUp", unit: UnitRef, level: number, before: import("./stats.js").Stats, after: import("./stats.js").Stats, learned: string | null }
 *   | { kind: "heal", unit: UnitRef, amount: number }
 *   | { kind: "bossRoom", name: string } | { kind: "hint", text: string, by: number }
 *   | { kind: "notice", at: Point, id: number }
 *   | { kind: "danger", at: Point, id: number, stars: number }
 *   | { kind: "waypoint", at: Point, index: number } | { kind: "chest", at: Point }
 *   | { kind: "floor", floor: number, name: string }
 *   | { kind: "hunger", level: "hungry" | "famished" | "starving" }
 *   | { kind: "omen", cells: Point[] } | { kind: "blast", cells: Point[] } | { kind: "phase", at: Point, name: string, evolve?: import("../data/skill-fx.js").Element }
 *   | { kind: "damage", at: Point, target: number, amount: number, again?: { unit: UnitRef, from: Point, to: Point } }
 *   | { kind: "effect", at: Point, effect: "blast" | "sleep" | "boost" | "warp" | "poison" | "bind" | "enchant" | "haze" | "burn" | "weaken", stage?: number, unit?: UnitRef, from?: Point, skill?: string, partySize?: number }
 *   | { kind: "venom", at: Point, unit: UnitRef, amount: number, burn?: number }
 *   | { kind: "guard", from: Point, to: Point } | { kind: "counter", from: Point, to: Point } | { kind: "crash", at: Point, unit?: UnitRef, into?: "wall" | "foe" | "ally" }
 *   | { kind: "throw", from: Point, to: Point, item: string }
 *   | { kind: "swap", from: Point, to: Point, unit?: number, wind: boolean }
 *   | { kind: "skill", at: Point, unit: UnitRef, skill: string }} GameEvent skill はスキルを使った（効果は attack・heal・effect で続く）。notice は中ボスが相手に気づいた（頭上に「！」）。nushi はぬしが現れた（GD 32 章。name はぬし専用モンスターの名前）。danger はその住みかに近づいた（stars は危険度。GD 91 章）。floor は階に入った（景色の名前を出す）。
 * hint は戦い方の案内（by は案内の元の敵の id。見えなくなったら文字を消す。GD 255 章）。
 * levelUp は 1 レベルごとに 1 つ（level は上がった先、before・after は装備の補正込みの能力、learned はそのとき仲間が覚えたスキルの id（主人公は選ぶので null。GD 47 章）。GD 35.1）。
 * allyDown は仲間が倒れた（GD 43 章。cause は原因）。allyDanger は仲間の HP が少なくなった（GD 216 章）。recruit は仲間に加わった（nushi はぬしか。GD 192 章）。decline は申し出を窓で断った（GD 258 章）。waypoint は道しるべを灯した（GD 53 章）。hunger は満腹度の警告（GD 67 章）。
 * guard は from の者が to の者をかばった、counter は from の者が to の者へ反撃した、crash は突進して（突き飛ばされて）壁にぶつかった（GD 164 章。ダメージは attack・damage で続く）。
 * throw はアイテムを投げた（to は当たったマスか、落ちたマス。当たりは damage・effect で続く）。attack と effect の skill は、スキルによるもの（effect の from は使った者の位置）。
 * venom は毒で HP が減った（ターンの終わり。倒れるなら defeat などが続く。GD 121 章）。burn があれば炎上のダメージで、その段階（毒の分のあとに続く）。effect の stage は、炎上が何段階になったか（GD 262 章）。
 * swap は入れ替わりの特性を持つ主人公が from から to へ移った（unit は入れ替わった仲間。いなければ 1 人で移った。wind は風の演出を出すか。GD 249.3）。
 * attack の critStreak は、主人公の会心がその 1 発で何発続いたか（会心のときだけ。GD 245 章）。
 * damage はアイテムによるダメージ（踏み込みなし）、effect はアイテムの効果が出た場所
 */

/**
 * そのターンの事実を 1 つ足す（state.events は reduce のたびに空から始まる）。
 * @param {{ events: GameEvent[] }} draft
 * @param {GameEvent} event
 */
export function pushEvent(draft, event) {
  draft.events.push(event);
}
