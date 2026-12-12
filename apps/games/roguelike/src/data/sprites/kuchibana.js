// クチバナの絵（16×16、待機 2 コマ）。花の真ん中が大きな口になった植物。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", p: "#e04a80", P: "#a02a5a", r: "#6a1428", D: "#2a0810", w: "#ffffff", g: "#5aa050", G: "#387038",
});

export const KUCHIBANA_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, p: "#f0c040", P: "#b07818", g: "#4a80a0", G: "#2a5070" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "..kk.kkkkkk.kk..",
      ".kpPkppppppkPpk.",
      ".kPpkkkkkkkkpPk.",
      "..kkrrrrrrrrkk..",
      ".kkrwrwrrwrwrkk.",
      "kpprrrrrrrrrrppk",
      "kPprDDDDDDDDrpPk",
      "kpprrrrrrrrrrppk",
      ".kkrwrwrrwrwrkk.",
      ".kPpkkkkkkkkpPk.",
      ".kpPkppPPppkPpk.",
      "..kk.kkggkk.kk..",
      ".kkkk.kggk.kkkk.",
      ".kgGGkkGGkkGGgk.",
      "..kkkkkkkkkkkk..",
    ]),
    Object.freeze([
      "................",
      "..kk.kkkkkk.kk..",
      ".kpPkppppppkPpk.",
      ".kPpkkkkkkkkpPk.",
      "..kkppppppppkk..",
      ".kkkkkkkkkkkkkk.",
      "kpkrwrwrrwrwrkpk",
      "kPkDDDDDDDDDDkPk",
      "kpkrwrwrrwrwrkpk",
      ".kkkkkkkkkkkkkk.",
      ".kPpkppppppkpPk.",
      ".kpPkppPPppkPpk.",
      "..kk.kkggkk.kk..",
      ".kkkk.kggk.kkkk.",
      ".kgGGkkGGkkGGgk.",
      "..kkkkkkkkkkkk..",
    ]),
  ]),
});
