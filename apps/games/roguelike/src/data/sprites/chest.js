// 宝箱の絵（16×16）。木の箱に金の縁と錠前（GD 108 章）。

/** 見えているときの色 */
export const CHEST_PALETTE = Object.freeze({ ".": null, o: "#24161a", w: "#9a5a2c", W: "#c47d3f", d: "#6b3a1e", g: "#e0aa3a", G: "#ffe08a", k: "#3a2410" });

/** 見たことがあるだけのときの色 */
export const CHEST_SEEN_PALETTE = Object.freeze({ ".": null, o: "#15101a", w: "#43301f", W: "#543c27", d: "#30211a", g: "#5e4a22", G: "#6e5b36", k: "#1c140e" });

export const CHEST = Object.freeze([
  "................",
  "................",
  "...oooooooooo...",
  "..ogWWWWWWWWgo..",
  ".oGgWWWWWWWWgGo.",
  ".oggwwwwwwwwggo.",
  ".oggwwwwwwwwggo.",
  ".oGGGGGooGGGGGo.",
  ".oggggoGGoggggo.",
  ".ooooooGkoooooo.",
  ".oggwwdoodwwggo.",
  ".oggwwwwwwwwggo.",
  ".oggwwwwwwwwggo.",
  ".oggddddddddggo.",
  ".oGggggggggggGo.",
  "..oooooooooooo..",
]);
