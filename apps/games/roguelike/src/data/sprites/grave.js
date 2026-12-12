// 仲間の墓の絵（16×16）。丸い墓石に小さな花を供えてある。

/** 見えているときの色 */
export const GRAVE_PALETTE = Object.freeze({ ".": null, o: "#2a2d38", s: "#8a91a3", S: "#c8ccd6", d: "#5d6375", g: "#4f8a4a", f: "#f2d3e0", y: "#ffd36b" });

/** 見たことがあるだけのときの色 */
export const GRAVE_SEEN_PALETTE = Object.freeze({ ".": null, o: "#1a1c24", s: "#3b4050", S: "#4a4f60", d: "#2c303c", g: "#263f26", f: "#5a4c54", y: "#5e5030" });

export const GRAVE = Object.freeze([
  "................",
  ".....oooooo.....",
  "....oSSSSSso....",
  "...oSSsssssdo...",
  "...oSsssssddo...",
  "...oSssoossdo...",
  "...oSsoooosdo...",
  "...oSssoossdo...",
  "...oSssoossdo...",
  "...oSsssssddo...",
  "...oSssssssdo...",
  "...oSsssssddo...",
  ".f.osssssdddo...",
  "fyfoooooooooogg.",
  ".fg.gggoggg.ggg.",
  "..gg...gg.......",
]);
