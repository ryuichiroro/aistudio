// 主人公の絵（16×16、右向き。左向きは左右反転）。銀髪の旅剣士: 後ろで結んだ長い銀髪・紺のマント・赤い服。
// anchors はコマごとの取り付け位置: hand = 前の手（武器・腕輪）、body = 胸の左上（防具・帯・首飾り）。pose は付ける絵の向き。

const IDLE_1 = Object.freeze([
  "......kkkkk.....",
  ".....khhhhhk....",
  "....khhhhhhhk...",
  "..kkHhhhhhhhk...",
  ".kHHkHhhhsssk...",
  ".kHk.kHhssesk...",
  "..kccckHsssk....",
  "..ccckkSSSkk....",
  ".cccCktttttk....",
  ".ccCCkttttTksk..",
  ".ccCCkbbbbbkk...",
  ".cCCCktttTTk....",
  ".cCCCkpk.kpk....",
  ".CCC.kpk.kpk....",
  ".C...kookkook...",
  ".....kkkkkkkk...",
]);
const IDLE_2 = Object.freeze([
  "................",
  "......kkkkk.....",
  ".....khhhhhk....",
  "....khhhhhhhk...",
  "..kkHhhhhhhhk...",
  ".kHHkHhhhsssk...",
  ".kHkckHhssesk...",
  "..cccckHsssk....",
  ".ccccCkkSSkk....",
  ".ccCCktttttksk..",
  ".ccCCkttttTkk...",
  ".cCCCkbbbbbk....",
  ".cCCCktttTTk....",
  ".CCC.kpk.kpk....",
  "..C..kookkook...",
  ".....kkkkkkkk...",
]);
const WALK_1 = Object.freeze([
  "......kkkkk.....",
  ".....khhhhhk....",
  "....khhhhhhhk...",
  ".kkkHhhhhhhhk...",
  "kHHHkHhhhsssk...",
  ".kk..kHhssesk...",
  ".ccccckHsssk....",
  "cccCCkkSSSkk....",
  ".cCCCktttttk....",
  "..cCCkttttTksk..",
  "...CCkbbbbbkk...",
  "....CktttTTk....",
  "....kpk..kpk....",
  "...kpk....kpk...",
  "..kook....kook..",
  "..kkkk....kkkk..",
]);
const WALK_2 = Object.freeze([
  "................",
  "......kkkkk.....",
  ".....khhhhhk....",
  "....khhhhhhhk...",
  "kkkkHhhhhhhhk...",
  "HHHkkHhhhsssk...",
  "kkcccckHssesk...",
  "cccccCkHsssk....",
  "cccCCCkkSSkk....",
  ".cCCCktttttksk..",
  "..CCCkttttTkk...",
  "...CCkbbbbbk....",
  "....kktttTTk....",
  ".....kpkkpk.....",
  ".....koookook...",
  ".....kkkkkkkk...",
]);
const ATTACK = Object.freeze([
  ".......kkkkk....",
  "......khhhhhk...",
  ".....khhhhhhhk..",
  "kkkkkHhhhhhhhk..",
  "HHHHkkHhhhsssk..",
  "kkkk.kkHhssesk..",
  "cccc..kkHsssk...",
  ".cccCCkkkSSkk...",
  "..cCCCktttttkssk",
  "...CCCkttttTkkk.",
  "....Ckkbbbbbk...",
  ".....ktttTTk....",
  "....kpk..kpk....",
  "...kpk....kpk...",
  "..kook....kook..",
  "..kkkk....kkkk..",
]);

const STAND = Object.freeze({ hand: Object.freeze({ x: 12, y: 9 }), body: Object.freeze({ x: 6, y: 8 }) });
const BOB = Object.freeze({ hand: Object.freeze({ x: 12, y: 9 }), body: Object.freeze({ x: 6, y: 9 }) });

export const PLAYER_SPRITE = Object.freeze({
  palette: Object.freeze({
    ".": null, k: "#0d0d14", h: "#dfe6f0", H: "#9aa6bc", s: "#f2c79a", S: "#c9925f", e: "#0d0d14",
    c: "#3b4fa8", C: "#232f6e", t: "#c8463c", T: "#8a2c28", b: "#e0b04a", p: "#3a3550", o: "#4a3326",
  }),
  poses: Object.freeze({
    idle: Object.freeze([IDLE_1, IDLE_2]),
    walk: Object.freeze([WALK_1, WALK_2]),
    attack: Object.freeze([ATTACK]),
  }),
  anchors: Object.freeze({
    idle: Object.freeze([STAND, BOB]),
    walk: Object.freeze([STAND, BOB]),
    attack: Object.freeze([Object.freeze({ hand: Object.freeze({ x: 14, y: 8, pose: "raise" }), body: Object.freeze({ x: 7, y: 8 }) })]),
  }),
});
