// カレハネの絵（16×16、待機 2 コマ）。枯れ枝のような羽の鳥。

const palette = Object.freeze({
  ".": null, k: "#1c1410", t: "#a8835a", T: "#6f5238", b: "#d8ccb4", e: "#d8342a", y: "#e0a83a",
});

export const KAREHANE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, t: "#8a9ac0", T: "#4f5c88", b: "#e4e0f0", e: "#2a8ad8" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "k..k........k..k",
      "tk.tk......kt.kt",
      ".tktk......ktkt.",
      "..tttk.kk.kttt..",
      ".k.tttkbbkttt.k.",
      "tktttkbeebktttkt",
      ".tttTkbyybkTttt.",
      "..tTTkbbbbkTTt..",
      "...kTTkbbkTTk...",
      "....kkbbbbkk....",
      "......kbbk......",
      "......kttk......",
      ".....k.tt.k.....",
      ".......kk.......",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      ".......kk.......",
      "k.k...kbbk...k.k",
      "tktkkkbeebkkktkt",
      ".ttttkbyybktttt.",
      "ktttTkbbbbkTtttk",
      ".ktTTTkbbkTTTtk.",
      "tktkTkbbbbkTktkt",
      ".k.kk.kbbk.kk.k.",
      "......kttk......",
      ".....k.tt.k.....",
      ".......kk.......",
      "................",
    ]),
  ]),
});
