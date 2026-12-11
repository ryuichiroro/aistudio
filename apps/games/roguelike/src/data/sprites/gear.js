// P9 で足したアイテムと装備品の絵（16×16、1 コマ）。同じ形をパレット違いで使い回す（短刀と大剣、3 つの防具など）。

/** @param {string[]} rows @param {Record<string, string | null>} palette */
const sprite = (rows, palette) => Object.freeze({ palette: Object.freeze({ ".": null, ...palette }), rows: Object.freeze(rows) });

const FRUIT = [
  "................",
  ".......s........",
  ".......sll......",
  "......sllL......",
  "....rrrsrrr.....",
  "...rRRRrRRRr....",
  "..rRhRRRRRRRr...",
  "..rRhRRRRRRRr...",
  "..rRRRRRRRRRr...",
  "..rRRRRRRRRRr...",
  "...rRRRRRRRr....",
  "...rRRRRRRRr....",
  "....rRRRRRr.....",
  ".....rrrrr......",
  "................",
  "................",
];

export const BOTTLE = [
  "................",
  "......cccc......",
  "......cCCc......",
  ".......gg.......",
  ".......gg.......",
  "......gLLg......",
  ".....gLLLLg.....",
  "....gLhLLLLg....",
  "....gLhLLLLg....",
  "....gLLLLLLg....",
  "....gLLLLLLg....",
  "....gLLLLLLg....",
  ".....gLLLLg.....",
  "......gggg......",
  "................",
  "................",
];

const BOWL = [
  "................",
  "................",
  "......w.w.......",
  ".......w.w......",
  "......w.w.......",
  "....hhhhhhhh....",
  "...hHHHHHHHHh...",
  "..bbbbbbbbbbbb..",
  "..bBBBBBBBBBBb..",
  "...bBBBBBBBBb...",
  "....bBBBBBBb....",
  ".....bbbbbb.....",
  "......bbbb......",
  "................",
  "................",
  "................",
];

const ROCK = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "......kkkk......",
  "....kkGGGGkk....",
  "...kGhhGGGGGk...",
  "...kGhGGGGGGk...",
  "..kGGGGGGGGgGk..",
  "..kGGGGGGGggGk..",
  "...kGGGGGgggk...",
  "....kkkkkkkk....",
  "................",
  "................",
  "................",
];

export const CARD = [
  "................",
  "....pppppppp....",
  "....pPPPPPPp....",
  "....pPmmmmPp....",
  "....pPmPPmPp....",
  "....pPmmmmPp....",
  "....pPPPPPPp....",
  "....pPmmmmPp....",
  "....pPPPPPPp....",
  "....pPmmmPPp....",
  "....pPPPPPPp....",
  "....pPPmmPPp....",
  "....pPPPPPPp....",
  "....pppppppp....",
  "................",
  "................",
];

const POUCH = [
  "................",
  "................",
  "......t..t......",
  ".......tt.......",
  "......cccc......",
  ".....cCCCCc.....",
  "....cCCCCCCc....",
  "...cCCdCCdCCc...",
  "...cCCCCCCCCc...",
  "...cCCdCCCdCc...",
  "...cCCCCCCCCc...",
  "....cCCCCCCc....",
  ".....cccccc.....",
  "................",
  "................",
  "................",
];

const INCENSE = [
  ".........s......",
  "........s.......",
  ".........s......",
  "..........s.....",
  ".........s......",
  "........s.......",
  ".......e........",
  ".......r........",
  ".......r........",
  ".......r........",
  ".......r........",
  "....bbbrbbb.....",
  "...bBBBBBBBb....",
  "....bbbbbbb.....",
  "................",
  "................",
];

const CLUB = [
  "................",
  "...........ww...",
  "..........wWWw..",
  ".........wWWWw..",
  "........wWWWw...",
  ".......wWWWw....",
  "......wWWw......",
  ".....wWWw.......",
  "....wWw.........",
  "...wWw..........",
  "..wWw...........",
  "..ww............",
  "................",
  "................",
  "................",
  "................",
];

export const BLADE = [
  "................",
  "............bb..",
  "...........bBb..",
  "..........bBb...",
  ".........bBb....",
  "........bBb.....",
  ".......bBb......",
  "...g..bBb.......",
  "....gbBb........",
  ".....gb.........",
  "....hgg.........",
  "...hh..g........",
  "..hh............",
  "................",
  "................",
  "................",
];

export const ARMOR = [
  "................",
  "...aa......aa...",
  "..aAAa....aAAa..",
  "..aAAAaaaaAAAa..",
  "..aAAAAAAAAAAa..",
  "...aAAhAAhAAa...",
  "....aAAAAAAa....",
  "....aAhAAhAa....",
  "....aAAAAAAa....",
  "....aAhAAhAa....",
  "....aAAAAAAa....",
  ".....aaaaaa.....",
  "................",
  "................",
  "................",
  "................",
];

const BELT = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "bbbbbbbggggbbbbb",
  "BBBBBBBgBBgBBBBB",
  "BBBBBBBgBBgBBBBB",
  "bbbbbbbggggbbbbb",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
];

export const RING = [
  "................",
  "................",
  "................",
  "................",
  "......jjjj......",
  "....jjJJJJjj....",
  "...jJ......Jj...",
  "...j........j...",
  "...j........j...",
  "...jJ......Jj...",
  "....jjJJJJjj....",
  "......jjjj......",
  "................",
  "................",
  "................",
  "................",
];

export const AMULET = [
  "................",
  "...c........c...",
  "....c......c....",
  ".....c....c.....",
  "......c..c......",
  ".......cc.......",
  "......gggg......",
  ".....gJJJJg.....",
  ".....gJhJJg.....",
  ".....gJJJJg.....",
  "......gggg......",
  "................",
  "................",
  "................",
  "................",
  "................",
];

export const FRUIT_SPRITE = sprite(FRUIT, { s: "#5a3a1e", l: "#3f9a46", L: "#7fd27f", r: "#7a1a28", R: "#d6334a", h: "#ff9aa8" });
export const TONIC_SPRITE = sprite(BOTTLE, { c: "#6b4a2a", C: "#a8774a", g: "#cfe3ea", L: "#4fbf8a", h: "#c8f5dd" });
export const PORRIDGE_SPRITE = sprite(BOWL, { w: "#d8dde6", h: "#f3e6c6", H: "#fff6dc", b: "#5a3a1e", B: "#9a6534" });
export const PEBBLE_SPRITE = sprite(ROCK, { k: "#2c2e36", G: "#7c8090", g: "#5b5e6b", h: "#b5b9c6" });
export const THUNDER_SPRITE = sprite(CARD, { p: "#6a5320", P: "#f1e2b0", m: "#d1462f" });
export const LEAP_SPRITE = sprite(CARD, { p: "#28406a", P: "#d8e6f6", m: "#3f7fd6" });
export const DUST_SPRITE = sprite(POUCH, { t: "#9a6534", c: "#3b2a55", C: "#7a5ab0", d: "#d6c8ff" });
export const INCENSE_SPRITE = sprite(INCENSE, { s: "#c8ccd6", e: "#ff8a2a", r: "#9a3a2a", b: "#5a4a2a", B: "#b09050" });
export const CLUB_SPRITE = sprite(CLUB, { w: "#4a2f18", W: "#a4703c" });
export const DAGGER_SPRITE = sprite(BLADE, { b: "#5b6070", B: "#d8dde6", g: "#b08a3a", h: "#5a3a1e" });
export const GREATSWORD_SPRITE = sprite(BLADE, { b: "#141418", B: "#4a4e5c", g: "#8a1e2a", h: "#2a2a30" });
export const VEST_SPRITE = sprite(ARMOR, { a: "#4a2f18", A: "#9a6534", h: "#c8945a" });
export const SCALE_SPRITE = sprite(ARMOR, { a: "#1e4a3a", A: "#3f8a6a", h: "#8fd2b0" });
export const IRONMAIL_SPRITE = sprite(ARMOR, { a: "#141418", A: "#3a3e4a", h: "#7a8090" });
export const SASH_SPRITE = sprite(BELT, { b: "#4a2f18", B: "#a4703c", g: "#e0c060" });
export const BANGLE_SPRITE = sprite(RING, { j: "#2f7a5a", J: "#7fe0b0" });
export const PENDANT_SPRITE = sprite(AMULET, { c: "#c9a24a", g: "#8a6a26", J: "#d6334a", h: "#ffb0bc" });
