// テツモリの絵（16×16、待機 2 コマ）。胸に炉を抱えた、大きな鉄の番人。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", i: "#8a94a8", I: "#4a5268", y: "#ffd060", f: "#e05020", F: "#ffb040",
});

export const TETSUMORI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, i: "#c08a50", I: "#7a4a28", y: "#80ffe0", f: "#2070d0", F: "#90e0ff" }),
  frames: Object.freeze([
    Object.freeze([
      ".....kkkkkk.....",
      "....kiiiiiik....",
      "....kIkkkkIk....",
      "....kkykkykk....",
      "....kiiiiiik....",
      ".kkkkkkkkkkkkkk.",
      "kiiikiiiiiikiiik",
      "kiIIkiIIIIikIIik",
      "kiIkkkkkkkkkkIik",
      "kkkkkffffffkkkkk",
      "kiIkkffFFffkkIik",
      "kiIkkkkkkkkkkIik",
      "kiikkIIIIIIkkiik",
      ".kkkkiikkiikkkk.",
      "...kiIIkkIIik...",
      "...kkkkkkkkkk...",
    ]),
    Object.freeze([
      ".....kkkkkk.....",
      "....kiiiiiik....",
      "....kIkkkkIk....",
      "....kkkkkkkk....",
      "....kiiiiiik....",
      ".kkkkkkkkkkkkkk.",
      "kiiikiiiiiikiiik",
      "kiIIkiIIIIikIIik",
      "kiIkkkkkkkkkkIik",
      "kkkkkffFFffkkkkk",
      "kiIkkfFFFFfkkIik",
      "kiIkkkkkkkkkkIik",
      "kiikkIIIIIIkkiik",
      ".kkkkiikkiikkkk.",
      "...kiIIkkIIik...",
      "...kkkkkkkkkk...",
    ]),
  ]),
});
