// ホリカラクリの絵（16×16、待機 2 コマ）。坑道を掘りつづける、ドリルのついた機械。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", o: "#e0a030", O: "#a06a18", y: "#9affe0", s: "#c8d0e0", S: "#707890", D: "#3a3a48", d: "#7a7a8a",
});

export const HORIKARAKURI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, o: "#50a070", O: "#2a6040", y: "#ffd060" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".........kkkk...",
      ".........kDDk...",
      "......kkkkkkkkk.",
      ".....koooooooook",
      "....kkoooookkkok",
      "..kkskooookyykok",
      ".ksssskoookyykok",
      "kssSssskookkkkok",
      ".kSsSsskoooooook",
      "..kkSskOOOOOOOOk",
      "....kkkkkkkkkkkk",
      ".....kDdDdDdDdDk",
      ".....kdkkdkkdkdk",
      "......kkkkkkkkk.",
      "................",
    ]),
    Object.freeze([
      "................",
      ".........kkkk...",
      ".........kDDk...",
      "......kkkkkkkkk.",
      ".....koooooooook",
      "....kkoooookkkok",
      "..kkSkooookyykok",
      ".ksSsskoookyykok",
      "ksSsssSkookkkkok",
      ".ksssSskoooooook",
      "..kksSkOOOOOOOOk",
      "....kkkkkkkkkkkk",
      ".....kdDdDdDdDdk",
      ".....kkdkkdkkdkk",
      "......kkkkkkkkk.",
      "................",
    ]),
  ]),
});
