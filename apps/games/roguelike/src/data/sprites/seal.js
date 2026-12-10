// 封印された階段に重ねる絵（16×16、GD 4.1）。交差する鎖と赤い封印の紋。

/** 見えているときの色 */
export const SEAL_PALETTE = Object.freeze({ ".": null, c: "#8a91a3", C: "#c8ccd6", r: "#b0222e", R: "#ff5a5a" });

/** 見たことがあるだけのときの色 */
export const SEAL_SEEN_PALETTE = Object.freeze({ ".": null, c: "#3b4050", C: "#4a4f60", r: "#4a1418", R: "#6a2228" });

export const SEAL = Object.freeze([
  "Cc............cC",
  "cCc..........cCc",
  ".cCc........cCc.",
  "..cCc......cCc..",
  "...cCc....cCc...",
  "....cCrrrrCc....",
  ".....rRRRRr.....",
  ".....rRrrRr.....",
  ".....rRrrRr.....",
  ".....rRRRRr.....",
  "....cCrrrrCc....",
  "...cCc....cCc...",
  "..cCc......cCc..",
  ".cCc........cCc.",
  "cCc..........cCc",
  "Cc............cC",
]);
