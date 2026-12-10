// 主人公に重ねる装備の絵（GD 18 章）。anchor は player.js の取り付け位置の名前（hand / body）。
// poses.default は待機・歩き、raise は攻撃で振り上げたとき（武器だけ）。pivot は絵の中の付け根。
// 記号は主人公のパレットと重ならないものを使い、色は WORN_PALETTE 1 つにまとめる（合成で色が食い違わないように）。

const WORN_PALETTE = Object.freeze({
  ".": null, k: "#0d0d14",
  W: "#e8eef5", g: "#e0b04a", q: "#b07a45", Q: "#7a4f2a", n: "#8a90a6", N: "#34374a",
  L: "#a0693a", l: "#6e4524", M: "#4fb3a0", m: "#2f7a6c", I: "#9aa0b4", i: "#5b6075",
  R: "#5fc8d8", r: "#2f8796", j: "#f0d070", P: "#ff7fb0", B: "#ffd75e", G: "#8dffb0",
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
});
