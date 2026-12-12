// ぬしの見た目（GD 88 章）: もとの絵をどす黒くし、古傷と角を足す。作り方は ui/nushi-look.js。

/** 絵のまわりに足す余白（ドット）。角がはみ出す分 */
export const NUSHI_PAD = Object.freeze({ side: 2, top: 4 });

/** もとの色に残す割合と、残りに混ぜる色（どす黒い赤紫） */
export const NUSHI_TINT = Object.freeze({ keep: 0.58, color: "#1c0612" });

/** 足す記号の色。もとの絵の記号と重ならない文字を使う: 縁 角の輪郭 / 角 根元 / 先 先の明るい所 / 傷 赤い傷 / 痕 傷の明るい所 */
export const NUSHI_COLORS = Object.freeze({ 縁: "#0d0d14", 角: "#8a6a58", 先: "#e8d8b8", 傷: "#d83848", 痕: "#ff9a90" });

/**
 * 角の形（左の角。右は左右を逆にして使う）。最後の行が頭の輪郭に重なる。one は真ん中に 1 本。
 * @type {Readonly<Record<"ox" | "spike" | "ram" | "demon" | "one", readonly string[]>>}
 */
export const HORNS = Object.freeze({
  ox: Object.freeze([
    ".縁...",
    "縁先縁..",
    "縁先角縁.",
    ".縁角角縁",
    "..縁角角",
  ]),
  spike: Object.freeze([
    ".縁..",
    "縁先縁.",
    "縁先縁.",
    "縁角角縁",
    "縁角角縁",
  ]),
  ram: Object.freeze([
    ".縁縁縁.",
    "縁角角角縁",
    "縁角縁角角",
    "縁先縁角角",
  ]),
  demon: Object.freeze([
    "..縁縁",
    ".縁先縁",
    "縁先縁.",
    "縁角角縁",
    ".縁角角",
  ]),
  one: Object.freeze([
    "..縁..",
    ".縁先縁.",
    ".縁先縁.",
    "縁先角角縁",
    "縁角角角縁",
  ]),
});

/** 系統 → 角の形 @type {Readonly<Record<string, keyof typeof HORNS>>} */
export const LINEAGE_HORNS = Object.freeze({
  beast: "ox", insect: "demon", stone: "ram", bird: "one", plant: "spike", water: "one", spirit: "demon", machine: "spike", demon: "ram",
});

/** 傷の形（x, y のドットと記号）。種族ごとに 1 つ選ぶ: 斜めの一筋 / 三筋の爪あと / 十字 @type {readonly (readonly (readonly [number, number, "傷" | "痕"])[])[]} */
export const SCARS = Object.freeze([
  [[0, 0, "傷"], [1, 1, "痕"], [2, 2, "傷"], [3, 3, "傷"]],
  [[1, 0, "傷"], [0, 1, "傷"], [3, 0, "痕"], [2, 1, "傷"], [1, 2, "傷"], [3, 2, "傷"]],
  [[0, 0, "傷"], [2, 0, "傷"], [1, 1, "痕"], [0, 2, "傷"], [2, 2, "傷"]],
]);

/** 角の真ん中の x を決め直す種族（横向きなどで、体の真ん中が頭でないもの） @type {Readonly<Record<string, number>>} */
export const HORN_AT = Object.freeze({ homurao: 3.5, nehori: 5 });
