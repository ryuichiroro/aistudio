// 主人公に重ねる装備の絵（GD 18 章）。anchor は player.js の取り付け位置の名前（hand / body）。
// poses.default は待機・歩き、raise は攻撃で振り上げたとき（武器だけ）。pivot は絵の中の付け根。
// 記号は主人公のパレットと重ならないものを使い、色は WORN_PALETTE 1 つにまとめる（合成で色が食い違わないように）。

const WORN_PALETTE = Object.freeze({
  ".": null, k: "#0d0d14",
  W: "#e8eef5", g: "#e0b04a", q: "#b07a45", Q: "#7a4f2a", n: "#8a90a6", N: "#34374a",
  L: "#a0693a", l: "#6e4524", M: "#4fb3a0", m: "#2f7a6c", I: "#9aa0b4", i: "#5b6075",
  R: "#5fc8d8", r: "#2f8796", j: "#f0d070", P: "#ff7fb0", B: "#ffd75e", G: "#8dffb0",
  // P16
  v: "#f0e6cc", V: "#8a7a58", u: "#8fe07a", U: "#2f6a2a", y: "#fff0a0", Y: "#c09020", a: "#9aa8e0", A: "#2a2e4a",
  d: "#3f6a2a", D: "#a03a5a", f: "#c8d8f0", F: "#8090b8", x: "#f0ead8", X: "#b0a080", z: "#d08a3a", Z: "#8a5a20",
  E: "#7ad0ff", J: "#f4f0e0", K: "#c03030",
});

/**
 * @param {readonly string[]} rows
 * @param {number} x
 * @param {number} y
 */
const pose = (rows, x, y) => Object.freeze({ rows: Object.freeze(rows), pivot: Object.freeze({ x, y }) });

/**
 * @param {"hand" | "body"} anchor
 * @param {Record<string, ReturnType<typeof pose>>} poses
 */
const worn = (anchor, poses) => Object.freeze({ anchor, art: Object.freeze({ palette: WORN_PALETTE, poses: Object.freeze(poses) }) });

/** 装備 id → 重ねる絵 */
export const WORN_GEAR = Object.freeze({
  // 武器: 横・斜めは右上へ構え（default）、攻撃で真上に振り上げる（raise）。正面・背中は下げて持ち（down）、攻撃で頭上に（overhead）
  club: worn("hand", {
    default: pose(["..qQ", "..QQ", ".q..", "...."], 0, 3),
    raise: pose([".qQ", ".QQ", ".q.", ".q.", "..."], 1, 4),
    down: pose(["...", ".q.", ".qQ", ".QQ"], 1, 0),
    overhead: pose([".qQ", ".QQ", ".q.", ".q.", "..."], 1, 4),
  }),
  dagger: worn("hand", {
    default: pose(["..W", "gW.", ".g."], 0, 2),
    raise: pose([".W.", "gWg", "..."], 1, 2),
    down: pose(["...", "gWg", ".W."], 1, 0),
    overhead: pose([".W.", "gWg", "..."], 1, 2),
  }),
  greatsword: worn("hand", {
    default: pose(["...n", "..nN", ".nN.", "gN..", ".g.."], 0, 4),
    raise: pose([".n.", ".nN", ".nN", ".nN", ".nN", "gNg", "..."], 1, 6),
    down: pose(["...", "gNg", ".nN", ".nN"], 1, 0),
    overhead: pose([".n.", ".nN", ".nN", ".nN", ".nN", "gNg", "..."], 1, 6),
  }),
  // 防具: 胸を覆う。黒鉄の鎧は肩当てで形も変わる。背中は肩と袖だけ見える
  vest: worn("body", {
    default: pose(["klLLLlk", "kLLLLLk"], 1, 0),
    front: pose([".lLLLLl.", ".LLLLLL."], 1, 0),
    back: pose(["LL....LL"], 1, 1),
  }),
  scale: worn("body", {
    default: pose(["kMmMmMk", "kmMmMmk"], 1, 0),
    front: pose([".MmMmMm.", ".mMmMmM."], 1, 0),
    back: pose(["mM....Mm", "M......M", "m......m"], 1, 1),
  }),
  ironmail: worn("body", {
    default: pose([".kI...Ik.", "kIIiiiIIk", ".kIiiiIk."], 2, 1),
    front: pose(["II....II", "IIiiiiII", ".IiiiiI."], 1, 1),
    back: pose(["II....II", "I......I", "i......i"], 1, 1),
  }),
  // アクセサリ: 小さな飾りや光
  sash: worn("body", {
    default: pose(["kRRRRRk", ".r....."], 1, -2),
    front: pose(["RRRRRR", "....r."], 0, -2),
    back: pose([".....R", ".....r"], 0, -2),
  }),
  bangle: worn("hand", {
    default: pose(["G.", "B."], 1, 1),
    down: pose(["G", "B", "."], 0, 2),
    overhead: pose([".", "B", "G"], 0, 0),
  }),
  pendant: worn("body", {
    default: pose(["j.j", ".P."], -1, 0),
    front: pose(["j..j", ".PP."], -1, 0),
    back: pose(["j..j"], -1, 1),
  }),
  // P16: 武器
  fangknife: worn("hand", {
    default: pose(["..v", "Vv.", ".V."], 0, 2),
    raise: pose([".v.", "VvV", "..."], 1, 2),
    down: pose(["...", "VvV", ".v."], 1, 0),
    overhead: pose([".v.", "VvV", "..."], 1, 2),
  }),
  venomsickle: worn("hand", {
    default: pose(["uuu.", "...u", "..Q.", ".Q.."], 0, 3),
    raise: pose(["uu.", "..u", ".Q.", ".Q.", "..."], 1, 4),
    down: pose(["...", ".Q.", ".Qu", "..u"], 1, 0),
    overhead: pose(["uu.", "..u", ".Q.", ".Q.", "..."], 1, 4),
  }),
  thunderspear: worn("hand", {
    default: pose(["...y", "..Y.", ".Q..", "Q..."], 0, 3),
    raise: pose([".y.", ".Y.", ".Q.", ".Q.", ".Q.", ".Q.", "..."], 1, 6),
    down: pose(["...", ".Q.", ".Y.", ".y."], 1, 0),
    overhead: pose([".y.", ".Y.", ".Q.", ".Q.", ".Q.", ".Q.", "..."], 1, 6),
  }),
  starsplitter: worn("hand", {
    default: pose(["..aA", ".QaA", ".Q..", "Q..."], 0, 3),
    raise: pose(["aAa", "aQa", ".Q.", ".Q.", "..."], 1, 4),
    down: pose(["...", ".Q.", ".Q.", "aQa"], 1, 0),
    overhead: pose(["aAa", "aQa", ".Q.", ".Q.", "..."], 1, 4),
  }),
  // P16: 防具
  thorncloak: worn("body", {
    default: pose(["kdDdDdk", "kdddddk"], 1, 0),
    front: pose([".dDddDd.", ".dddddd."], 1, 0),
    back: pose(["dD....Dd", "d......d", "d......d"], 1, 1),
  }),
  mistrobe: worn("body", {
    default: pose(["kfFfFfk", "kfffffk"], 1, 0),
    front: pose([".fFffFf.", ".ffffff."], 1, 0),
    back: pose(["fF....Ff", "f......f"], 1, 1),
  }),
  dragonmail: worn("body", {
    default: pose([".kx...xk.", "kxxXXXxxk", ".kxXXXxk."], 2, 1),
    front: pose(["xx....xx", "xxXXXXxx", ".xXXXXx."], 1, 1),
    back: pose(["xx....xx", "x......x", "X......X"], 1, 1),
  }),
  // P16: アクセサリ（足輪は足首、耳飾りは耳、護符は胸）
  anklet: worn("body", {
    default: pose(["zZz"], 0, -5),
    front: pose(["zZ..Zz"], 0, -5),
    back: pose(["zZ..Zz"], 0, -5),
  }),
  earring: worn("body", {
    default: pose(["E"], -1, 4),
    front: pose(["E....E"], 0, 4),
    back: pose(["E....E"], 0, 4),
  }),
  talisman: worn("body", {
    default: pose(["J", "K"], -2, 0),
    front: pose(["J", "K"], -3, 0),
    back: pose(["J..J"], -1, 1),
  }),
  // P33b
  hatchet: worn("hand", {
    default: pose(["..ii", ".iI.", ".Q..", "...."], 0, 3),
    raise: pose([".iI", ".iI", ".Q.", "..."], 1, 3),
    down: pose(["...", ".Q.", ".iI", ".iI"], 1, 0),
    overhead: pose([".iI", ".iI", ".Q.", "..."], 1, 3),
  }),
  kingblade: worn("hand", {
    default: pose(["...y", "..yY", "Ky..", ".K.."], 0, 3),
    raise: pose([".y.", ".yY", ".yY", "KYK", "..."], 1, 4),
    down: pose(["...", "KYK", ".yY", ".y."], 1, 0),
    overhead: pose([".y.", ".yY", ".yY", "KYK", "..."], 1, 4),
  }),
  swiftsocks: worn("body", {
    default: pose(["EJE"], 0, -5),
    front: pose(["EJ..JE"], 0, -5),
    back: pose(["EJ..JE"], 0, -5),
  }),
  hourring: worn("hand", {
    default: pose(["E.", "a."], 1, 1),
    down: pose(["E", "a", "."], 0, 2),
    overhead: pose([".", "a", "E"], 0, 0),
  }),
  // GD 54 章: 運の装飾（胸に留める）
  cloverclasp: worn("body", {
    default: pose(["u", "U"], -2, 0),
    front: pose(["u", "U"], -3, 0),
    back: pose(["u..u"], -1, 1),
  }),
  starshard: worn("body", {
    default: pose(["B", "j"], -2, 0),
    front: pose(["B", "j"], -3, 0),
    back: pose(["B..B"], -1, 1),
  }),
});

/**
 * ある装備の重ね絵の記号を置き換えたもの（パレットは共通なので、記号を変えると色が変わる）。
 * @param {import("./index.js").WornArt} base
 * @param {Readonly<Record<string, string>>} swap
 * @returns {import("./index.js").WornArt}
 */
export function recolor(base, swap) {
  const poses = Object.entries(base.art.poses).map(([name, p]) => [name, Object.freeze({ ...p, rows: Object.freeze(p.rows.map((r) => [...r].map((c) => swap[c] ?? c).join(""))) })]);
  return Object.freeze({ ...base, art: Object.freeze({ ...base.art, poses: Object.freeze(Object.fromEntries(poses)) }) });
}
