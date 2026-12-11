// カゲボウシの絵（16×16、待機 2 コマ）。水晶に映る影。目だけが光る。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", s: "#3a3050", S: "#241c36", c: "#a8d8ff", e: "#ff4ad0",
});

export const KAGEBOUSHI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, s: "#50503a", S: "#36361c", e: "#4affe0", c: "#ffe0a0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "......kkkk......",
      ".....kssssk.....",
      "....kssssssk....",
      "....ksekkesk....",
      "....kssssssk....",
      "...kcsssssSck...",
      "..kcssssssSSck..",
      "..ksssssssSSSk..",
      "..kssssssSSSSk..",
      "...ksssSSSSSk...",
      "...kSsSSsSSk....",
      "....kSk.kSk.....",
      ".....k...k......",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "......kkkk......",
      ".....kssssk.....",
      "....kssssssk....",
      "....ksekkesk....",
      "....kssssssk....",
      "...kcsssssSck...",
      "..kcssssssSSck..",
      "..ksssssssSSSk..",
      "..kssssssSSSSk..",
      "...ksssSSSSSk...",
      "...kSsSSsSSk....",
      "....kSk.kSk.....",
      ".....k...k......",
      "................",
    ]),
  ]),
});
