// ヤケイワの絵（16×16、待機 2 コマ）。溶岩の割れ目がのぞく岩。目を閉じて眠る。
import { posed } from "./mirror.js";

export const YAKEIWA_SPRITE = posed({ h: "#8a7468", r: "#5f4e48", R: "#3f322f", D: "#2a2023", o: "#ff7a2a", y: "#ffd257", x: "#b93a1e" },
    { h: "#9a9ab0", r: "#6a6a7a", R: "#454556", D: "#2c2c3a", o: "#6ad0ff", y: "#e0f8ff", x: "#2f6fb8" }, `
    ................
    .....kkkkk......
    ...kkhhrrokk....
    ..khhrrroyorkk..
    .khhrrrrxorrrrk.
    .khrrrrrrxorrRk.
    khrrrrrrrxyorRRk
    khrrrrrrrrxorrRk
    krkrrrkrrkrrrkRk
    krrkkkrrrrkkkRRk
    kroorrrrrrrrroRk
    krxyorrrrrrroyRk
    kRRxyorRRroyxRDk
    .kRRxoRRRRoxRDk.
    ..kkkkkkkkkkkk..
    ................
  `, { 1: "................", 2: ".....kkkkk......", 3: "...kkhhrrykk....", 4: "..khhrrryyyrkk..", 5: ".khhrrrroyrrrrk.", 6: ".khrrrrrroyrrRk.", 7: "khrrrrrrrroyrrRk", 10: "kryyrrrrrrrrryRk", 11: "kroyyrrrrrrryyRk", 12: "kRRoyyrRRryyoRDk", 13: ".kRRoyRRRRyoRDk." });
