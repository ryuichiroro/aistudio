// イトマキグモの絵（16×16、待機 2 コマ）。糸を垂らす大グモ。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", b: "#5a4a6a", B: "#3a2e48", e: "#ff4a4a", w: "#e8e8f0",
});

export const ITOMAKIGUMO_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "k..k........k..k",
      ".k..k......k..k.",
      "..k..kkkkkk..k..",
      "...kkbbbbbbkk...",
      "kk.kbebbbbebk.kk",
      "..kkbbbbbbbbkk..",
      "kk.kbBbbbbBbk.kk",
      "...kbbBBBBbbk...",
      "..k.kbbbbbbk.k..",
      ".k..kBbwwbBk..k.",
      "k..k.kBBBBk.k..k",
      ".....kkkkkk.....",
      ".......w........",
      ".......w........",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "k..k........k..k",
      ".k..k......k..k.",
      "..k..kkkkkk..k..",
      "...kkbbbbbbkk...",
      "kk.kbebbbbebk.kk",
      "..kkbbbbbbbbkk..",
      "kk.kbBbbbbBbk.kk",
      "...kbbBBBBbbk...",
      "..k.kbbbbbbk.k..",
      ".k..kBbwwbBk..k.",
      "k..k.kBBBBk.k..k",
      ".....kkkkkk.....",
      ".......w........",
      ".......w........",
    ]),
  ]),
});
