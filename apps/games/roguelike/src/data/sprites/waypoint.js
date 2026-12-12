// 道しるべの絵（16×16）。石の台に立つ灯籠で、灯すと窓に火が入る。記号は共通で、パレットだけを変える。

/** 灯っているときの色 */
export const WAYPOINT_LIT_PALETTE = Object.freeze({ ".": null, o: "#2a2d38", s: "#8a91a3", S: "#c8ccd6", d: "#5d6375", f: "#ffb347", y: "#fff0a8", g: "#ffd36b" });

/** まだ灯していないときの色 */
export const WAYPOINT_DARK_PALETTE = Object.freeze({ ".": null, o: "#2a2d38", s: "#747b8e", S: "#a3a9b8", d: "#4d5364", f: "#23262f", y: "#333845", g: "#4d5364" });

/** 見たことがあるだけのときの色 */
export const WAYPOINT_SEEN_PALETTE = Object.freeze({ ".": null, o: "#1a1c24", s: "#3b4050", S: "#4a4f60", d: "#2c303c", f: "#16181f", y: "#1f222b", g: "#2c303c" });

export const WAYPOINT = Object.freeze([
  ".......oo.......",
  "......oggo......",
  ".....oSSsso.....",
  "...ooSSSsssoo...",
  "..oSSSSssssddo..",
  "...oooooooooo...",
  "....ogffffgo....",
  "....ofyyyyfo....",
  "....ofyyyyfo....",
  "....ogffffgo....",
  "...oooooooooo...",
  "....oSSsssdo....",
  ".....oSssdo.....",
  ".....oSssdo.....",
  "...ooSSsssdoo...",
  "..oooooooooooo..",
]);
