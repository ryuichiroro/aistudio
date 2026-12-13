// アイテムの絵（16×16、1 コマ）。

/** 薬草 */
export const HERB_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, g: "#2f7a3a", G: "#6fd27a", s: "#7a5a32" }),
  rows: Object.freeze([
    "................",
    "................",
    ".......gg.......",
    "......gGGg......",
    "...gg.gGGg.gg...",
    "..gGGggGGggGGg..",
    "..gGGGgGGgGGGg..",
    "...gGGGGGGGGg...",
    "....gGGGGGGg....",
    ".....ggGGgg.....",
    ".......ss.......",
    ".......ss.......",
    "......ssss......",
    "................",
    "................",
    "................",
  ]),
});

/** 上薬草: 葉が大きく、金色の花が咲いている */
export const HIGHHERB_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, g: "#1f6a4a", G: "#4fe08a", s: "#7a5a32", y: "#e0a030", Y: "#fff0a0" }),
  rows: Object.freeze([
    ".......yy.......",
    "......yYYy......",
    "......yYYy......",
    "..gg...yy...gg..",
    ".gGGg.gGGg.gGGg.",
    ".gGGGggGGggGGGg.",
    ".gGGGGgGGgGGGGg.",
    "..gGGGGGGGGGGg..",
    "...gGGGGGGGGg...",
    "....ggGGGGgg....",
    "......gssg......",
    ".......ss.......",
    "......ssss......",
    "................",
    "................",
    "................",
  ]),
});

/** 保存パン */
export const BREAD_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, o: "#3b2410", b: "#c98a45", h: "#f1c27d", B: "#8f5a26" }),
  rows: Object.freeze([
    "................",
    "................",
    "................",
    "................",
    "....oooooooo....",
    "...obbhbbhbbo...",
    "..obhbbhbbhbbo..",
    "..obbbbbbbbbbo..",
    "..oBbbbbbbbbBo..",
    "..oBBBBBBBBBBo..",
    "...oooooooooo...",
    "................",
    "................",
    "................",
    "................",
    "................",
  ]),
});

/** 招き笛 */
export const FLUTE_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, o: "#2a1f0a", y: "#e6c04a", d: "#7a5a12" }),
  rows: Object.freeze([
    "................",
    "................",
    "...........oo...",
    "..........oyyo..",
    ".........oyyyo..",
    "........oyyyo...",
    ".......oyyyo....",
    "......oyydo.....",
    ".....oyyyo......",
    "....oydyo.......",
    "...oyyyo........",
    "..oyyyo.........",
    "..oyyo..........",
    "...oo...........",
    "................",
    "................",
  ]),
});

/** 見通しの紙 */
export const CHART_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, o: "#3a3020", w: "#e8dcc0", p: "#f6efdc", l: "#7a8fb0" }),
  rows: Object.freeze([
    "................",
    "................",
    "...oooooooooo...",
    "..owwwwwwwwwwo..",
    "...oppppppppo...",
    "...opllllllpo...",
    "...oppppppppo...",
    "...opllllllpo...",
    "...oppppppppo...",
    "...opllllpppo...",
    "...oppppppppo...",
    "..owwwwwwwwwwo..",
    "...oooooooooo...",
    "................",
    "................",
    "................",
  ]),
});

/** 蜜餅: 蜜をかけた白い丸餅を積んだもの */
export const HONEYCAKE_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, o: "#3a5040", w: "#f4f8f0", b: "#b8d0c0", h: "#e8c040" }),
  rows: Object.freeze([
    "................",
    "................",
    "................",
    ".......oo.......",
    "......ohho......",
    ".....owhhwo.....",
    "....owwhwwwo....",
    "....owwhwwwo....",
    "....obwwwwbo....",
    "..oo.obbbbo.oo..",
    ".owwoooooooowwo.",
    ".owwwhhwwhhwwwo.",
    ".obwwwhwwwhwwbo.",
    "..obbbbbbbbbbo..",
    "...oooooooooo...",
    "................",
  ]),
});

/** うたた寝玉: 目を閉じた紫の玉 */
export const DOZEBALL_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, o: "#2a2040", v: "#8a70c8", V: "#c8b4f0", d: "#5a4690", c: "#2a2040", l: "#c8b4f0" }),
  rows: Object.freeze([
    "................",
    "...........ll...",
    "............l...",
    "......oooo..ll..",
    "....oovvvvoo....",
    "...ovvVVvvvvo...",
    "...ovVVVvvvvo...",
    "..ovvVVvvvvvvo..",
    "..ovvvvvvvvvvo..",
    "..ovvcvvvvcvvo..",
    "..ovvvccccvvvo..",
    "...ovvvvvvvvo...",
    "...odvvvvvvdo...",
    "....ooddddoo....",
    "......oooo......",
    "................",
  ]),
});
