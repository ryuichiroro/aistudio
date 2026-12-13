// 何かを犠牲にするコモンの装備 5 個の絵（GD 151 章。16×16、1 コマ）と、主人公に重ねる絵（形が近い装備の色違い）。
import { WORN_GEAR, recolor } from "./gear-worn.js";

/** @param {readonly string[]} rows @param {Record<string, string | null>} palette */
const sprite = (rows, palette) => Object.freeze({ palette: Object.freeze({ ".": null, ...palette }), rows: Object.freeze([...rows]) });

/** 装備 id → 絵 @type {Readonly<Record<string, ReturnType<typeof sprite>>>} */
export const TRADE_GEAR_SPRITES = Object.freeze({
  /** 石くれの大槌: 柄に縄でくくった大きな石 */
  stonemaul: sprite([
    "................",
    "....kkkkkkkk....",
    "...kShhSSSSsk...",
    "..kShSSSSkSSsk..",
    "..kSSSSkkSSSsk..",
    "..kSSkSSSSSssk..",
    "..kRRRRRRRRRRk..",
    "..kSSSSSSkSssk..",
    "...kssSSSsssk...",
    "....kkkwWkkk....",
    "......kwWk......",
    "......kwWk......",
    "......kwWk......",
    "......kwWk......",
    "......kwWk......",
    ".......kk.......",
  ], { k: "#26242c", S: "#8e8a92", s: "#625e68", h: "#c4c0c8", R: "#c8a060", w: "#8a5a30", W: "#5e3a1c" }),
  /** 錆びた大剣: 刃こぼれした幅広の剣 */
  rustsword: sprite([
    "............kkk.",
    "..........kkOok.",
    ".........kOOrok.",
    "........kOrOok..",
    ".......kOOOok...",
    "......kOOrk.....",
    ".....kOrOOk.....",
    "....kOOOok......",
    "..k.krOok.......",
    "..kgkOok........",
    "...kgkk.........",
    "...kkgk.........",
    "..kwkkgk........",
    ".kwWk.kk........",
    ".kkk............",
    "................",
  ], { k: "#2a1610", O: "#b86a3c", o: "#7e4024", r: "#e8a468", g: "#6a6460", w: "#5a4636", W: "#3a2c22" }),
  /** 鉄板の胴着: 鋲を打った四角い鉄板 */
  platevest: sprite([
    "................",
    "..kkk......kkk..",
    "..kLLk....kLLk..",
    "..kLLkkkkkkLLk..",
    "..kIIIIIIIIIIk..",
    "..kInIIIIIInIk..",
    "..kIIhhIIIIIik..",
    "..kIhIIIIIIIik..",
    "..kkkkkkkkkkkk..",
    "..kIIIIIIIIIik..",
    "..kIhIIIIIIIik..",
    "..kIIIIIIIIiik..",
    "..kInIIIIIInik..",
    "..kiiiiiiiiiik..",
    "..kkkkkkkkkkkk..",
    "................",
  ], { k: "#16181e", I: "#7c8696", i: "#565e6c", h: "#c6ced8", n: "#e0c070", L: "#7a5030" }),
  /** 継ぎはぎの厚着: 色ちがいの布を縫い合わせた着物 */
  patchcoat: sprite([
    "................",
    "....kkk..kkk....",
    "...kAAAkkBBBk...",
    "..kAAAAwwBBBBk..",
    ".kAAAAAwwBBBBBk.",
    ".kAAkAAwwBBkBBk.",
    ".kCCkAAwwCCkAAk.",
    ".kCCkAAwwCCkAAk.",
    ".kkkkBBwwCCkkkk.",
    "....kBBwwAAk....",
    "...kBBBwwAAAk...",
    "...kCCCwwAAAk...",
    "...kCCCwwBBBk...",
    "...kCCCwwBBBk...",
    "....kkkkkkkk....",
    "................",
  ], { k: "#2a1e2c", A: "#b83a50", B: "#6a3a78", C: "#c07030", w: "#e8d8b4" }),
  /** 重り石の腕輪: 縄の輪に下がった丸い石 */
  weightband: sprite([
    "................",
    ".....kkkkkk.....",
    "....kRrRrRrk....",
    "...kRkkkkkkRk...",
    "..kRk......kRk..",
    "..krk......krk..",
    "..kRk......kRk..",
    "...kRk....kRk...",
    "....kRkkkkRk....",
    "....kkSSSSkk....",
    "...kShhSSSSsk...",
    "...kShSSSSSsk...",
    "...kSSSSSSssk...",
    "....kSSSsssk....",
    ".....kkkkkk.....",
    "................",
  ], { k: "#221e28", R: "#d0a460", r: "#94703a", S: "#8890a8", s: "#5c6480", h: "#ccd4e8" }),
});

/** 装備 id → 主人公に重ねる絵 */
export const TRADE_GEAR_WORN = Object.freeze({
  stonemaul: recolor(WORN_GEAR.club, { q: "Q", Q: "I" }),
  rustsword: recolor(WORN_GEAR.greatsword, { n: "z", N: "Z" }),
  platevest: recolor(WORN_GEAR.vest, { L: "I", l: "i" }),
  patchcoat: recolor(WORN_GEAR.vest, { L: "z", l: "F" }),
  weightband: recolor(WORN_GEAR.bangle, { G: "L", B: "I" }),
});
