// 伴奏の型（GD 168 章）: 曲の雰囲気ごとの低音・分散和音・対の声・太鼓。読み方は arrange.js の先頭。
// walk 力強く歩く・calm 流れる・still 忍び寄る・glass 澄んだ分散和音で駆ける・spark 細かくきらめいて走る・run 軽快に走る・battle 激しい戦い・heavy 重い戦い・rush 風のように速い戦い・limp 3・3・2 で引きずる・wave うねる・alarm 警報

/** @typedef {import("./arrange.js").Part} Part */

/** @type {Readonly<Record<string, Readonly<{ parts: readonly Part[], kit?: { volume: number, patterns: readonly string[], fill?: string }, hat?: { volume: number, patterns: readonly string[] } }>>>} */
export const BACKING = Object.freeze({
  walk: {
    parts: [
      { voice: "bass", volume: 0.85, oct: 2, patterns: ["1:2 1:2 5:2 8:2 1:2 1:2 8:2 5:2", "1:2 1:2 5:2 8:2 1:2 1:2 8:2 5:2", "1:2 1 8 1:2 8:2 1:2 1 8 5:2 8:2"] },
      { voice: "pluck", volume: 0.2, oct: 3, patterns: ["r:2 10:2 r:2 10:2 r:2 10:2 r:2 10 12", "r:2 10:2 r:2 10:2 r:2 10:2 r:2 10 12", "8 10 12 10 8 10 12 10 8 10 12 10 8 10 12 10"] },
      { voice: "strings", volume: 0.15, oct: 3, patterns: ["5:16", "5:8 3:8", "5:8 8:8"] },
    ],
    kit: { volume: 0.5, patterns: ["k:4 s:4 k:2 k:2 s:4"], fill: "k:4 s:4 s:2 s:2 t t s s" },
    hat: { volume: 0.3, patterns: ["h:2 h:2", "h:2 h h"] },
  },
  calm: {
    parts: [
      { voice: "bass", volume: 0.84, oct: 2, patterns: ["1:3 1:3 8:2 1:3 1:3 5:2", "1:3 1:3 8:2 5:3 5:3 8:2"] },
      { voice: "harp", volume: 0.42, oct: 4, patterns: ["1 5 8 5 10 8 5 8 1 5 8 5 10 8 5 8"] },
      { voice: "strings", volume: 0.15, oct: 3, patterns: ["5:16", "3:8 5:8", "5:16", "8:8 5:8"] },
    ],
    kit: { volume: 0.46, patterns: ["k:6 k:2 s:4 k:4", "k:3 k:3 k:2 s:4 k:2 k:2"], fill: "k:4 s:4 t:2 t:2 s s s s" },
    hat: { volume: 0.28, patterns: ["h:2", "h h h:2"] },
  },
  still: {
    parts: [
      { voice: "bass", volume: 0.85, oct: 2, patterns: ["1:2 r:2 1:2 8:2 r:2 1:2 5:2 3:2", "1:2 1:2 8:2 1:2 5:2 1:2 8:2 5:2"] },
      { voice: "pluck", volume: 0.19, oct: 3, patterns: ["8 r 10 r 12 r 10 r 8 r 10 r 12 r 10 r", "8 10 12 10 8 10 12 10 8 10 12 10 8 10 12 10"] },
      { voice: "strings", volume: 0.17, oct: 3, patterns: ["1:8 3:8", "3:8 5:8", "5:8 8:8"] },
    ],
    kit: { volume: 0.48, patterns: ["k:4 t:2 t:2 s:4 k:2 t:2", "k:2 k:2 s:4 k:2 k:2 s:4"], fill: "k:2 t:2 t:2 t:2 s:2 s:2 s s s s" },
    hat: { volume: 0.28, patterns: ["h:2", "h:2 h h"] },
  },
  glass: {
    parts: [
      { voice: "harp", volume: 0.5, oct: 4, patterns: ["1 3 5 8 10 8 5 3 1 3 5 8 10 8 5 3", "1 3 5 8 10 8 5 3 12 10 8 5 8 5 3 5"] },
      { voice: "bass", volume: 0.82, oct: 2, patterns: ["1:4 1:2 8:2 1:4 1:2 5:2", "1:2 8:2 1:2 8:2 1:2 8:2 1:2 8:2"] },
      { voice: "strings", volume: 0.15, oct: 3, patterns: ["5:16", "5:8 3:8", "5:8 8:8"] },
    ],
    kit: { volume: 0.46, patterns: ["k:4 s:4 k:4 s:4", "k:4 s:4 k:2 k:2 s:4"], fill: "k:4 s:4 s:2 t:2 s s t t" },
    hat: { volume: 0.28, patterns: ["r:2 h:2", "h:2 h h"] },
  },
  spark: {
    parts: [
      { voice: "bass", volume: 0.85, oct: 2, patterns: ["1:2 8:2 1:2 8:2 1:2 8:2 1:2 8:2", "1:2 1:2 5:2 8:2 1:2 1:2 8:2 5:2"] },
      { voice: "harp", volume: 0.4, oct: 4, patterns: ["1 5 8 5 3 5 8 5 1 5 8 5 3 5 8 5"] },
      { voice: "strings", volume: 0.15, oct: 3, patterns: ["5:16", "5:8 3:8", "5:8 8:8"] },
    ],
    kit: { volume: 0.5, patterns: ["k:4 s:4 k:2 k:2 s:4", "k:4 s:3 k k:2 k:2 s:4"], fill: "k:4 s:4 s:2 s:2 t t s s" },
    hat: { volume: 0.3, patterns: ["h:2 h h"] },
  },
  run: {
    parts: [
      { voice: "bass", volume: 0.82, oct: 2, patterns: ["1:2 8:2 1:2 8:2 1:2 8:2 1:2 8:2", "1:2 8:2 1:2 5:2 1:2 8:2 5:2 3:2"] },
      { voice: "pluck", volume: 0.2, oct: 3, patterns: ["r:2 10 12 r:2 10 12 r:2 10 12 r:2 10 12", "8 12 10 12 8 12 10 12 8 12 10 12 8 12 10 12"] },
      { voice: "strings", volume: 0.13, oct: 3, patterns: ["r:16", "r:16", "5:8 8:8"] },
    ],
    kit: { volume: 0.46, patterns: ["k:4 s:4 k:2 k:2 s:4"], fill: "k:4 s:4 s:2 s:2 s t s t" },
    hat: { volume: 0.3, patterns: ["h:2 h h"] },
  },
  battle: {
    parts: [
      { voice: "drive", volume: 0.62, oct: 2, patterns: ["1:2 1 8 1:2 8:2 1:2 1 8 1:2 8:2", "1:2 1 8 1:2 8:2 1:2 1 8 1:2 8:2", "1 1 8 1 1 8 1 8 1 1 8 1 5 5 8 8"] },
      { voice: "bass", volume: 0.6, oct: 1, patterns: ["1:8 1:8"] },
      { voice: "pluck", volume: 0.19, oct: 3, patterns: ["8:3 8:3 8:2 r:4 8:4", "8:3 10:3 12:2 8:3 10:3 12:2", "8 10 12 10 8 10 12 10 8 10 12 10 8 10 12 10"] },
      { voice: "strings", volume: 0.15, oct: 3, patterns: ["r:16", "5:8 3:8", "5:16", "8:8 5:8"] },
    ],
    kit: { volume: 0.60, patterns: ["k:2 k:2 s:4 k:2 k:2 s:4", "k:2 k:2 s:3 k k:2 k:2 s:4"], fill: "k:2 k:2 s:2 s:2 s s t t t t s s" },
    hat: { volume: 0.3, patterns: ["h:2", "h:2 h h", "h:2 o:2"] },
  },
  heavy: {
    parts: [
      { voice: "drive", volume: 0.66, oct: 2, patterns: ["1:4 1:2 8:2 1:4 5:2 8:2", "1:2 1:2 8:2 1:2 1:2 5:2 8:2 5:2"] },
      { voice: "bass", volume: 0.62, oct: 1, patterns: ["1:16", "1:8 1:8"] },
      { voice: "pluck", volume: 0.18, oct: 3, patterns: ["r:4 8:2 10:2 r:4 8:2 10:2", "8:2 10:2 12:2 10:2 8:2 10:2 12:2 10:2"] },
      { voice: "strings", volume: 0.17, oct: 3, patterns: ["1:16", "5:8 3:8", "5:16"] },
    ],
    kit: { volume: 0.62, patterns: ["k:4 s:4 k:2 k:2 s:4", "k:3 k s:4 k:2 k:2 s:4"], fill: "k:4 t:2 t:2 s:2 t:2 s s s s" },
    hat: { volume: 0.28, patterns: ["h:4", "h:2"] },
  },
  rush: {
    parts: [
      { voice: "bass", volume: 0.82, oct: 2, patterns: ["1 8 1 8 1 8 1 8 1 8 1 8 1 8 1 8", "1 8 1 8 5 8 5 8 1 8 1 8 5 8 3 8"] },
      { voice: "pluck", volume: 0.18, oct: 3, patterns: ["r:2 10:2 r:2 10:2 r:2 10:2 r:2 10:2", "8 10 12 10 8 10 12 10 8 10 12 10 8 10 12 10"] },
      { voice: "strings", volume: 0.15, oct: 3, patterns: ["5:16", "5:8 3:8", "8:8 5:8"] },
    ],
    kit: { volume: 0.57, patterns: ["k:4 s:4 k:2 k:2 s:4", "k:2 k:2 s:4 k:2 k:2 s:3 s"], fill: "k:2 s:2 k:2 s:2 s t s t s s t t" },
    hat: { volume: 0.3, patterns: ["h:2 h h"] },
  },
  limp: {
    parts: [
      { voice: "drive", volume: 0.6, oct: 2, patterns: ["1:3 8:3 1:2 5:3 8:3 5:2", "1:3 8:3 1:2 1:3 5:3 3:2"] },
      { voice: "bass", volume: 0.6, oct: 1, patterns: ["1:16"] },
      { voice: "harp", volume: 0.32, oct: 4, patterns: ["r:3 3:3 5:2 r:3 3:3 5:2", "1:3 3:3 5:2 8:3 5:3 3:2"] },
      { voice: "strings", volume: 0.16, oct: 3, patterns: ["r:16", "5:8 3:8", "5:16", "8:8 5:8"] },
    ],
    kit: { volume: 0.57, patterns: ["k:6 s:4 k:2 s:4", "k:3 k:3 s:4 k:2 s:4"], fill: "k:6 s:4 t:2 t:2 s s" },
    hat: { volume: 0.28, patterns: ["h:3 h:3 h:2"] },
  },
  wave: {
    parts: [
      { voice: "drive", volume: 0.62, oct: 2, patterns: ["1:3 1:3 8:2 5:3 5:3 8:2", "1:3 1:3 8:2 5:3 5:3 8:2", "1:2 5:2 8:2 5:2 1:2 5:2 8:2 5:2"] },
      { voice: "bass", volume: 0.6, oct: 1, patterns: ["1:16"] },
      { voice: "harp", volume: 0.36, oct: 4, patterns: ["1 3 5 8 10 8 5 3 1 3 5 8 10 8 5 3"] },
      { voice: "strings", volume: 0.17, oct: 3, patterns: ["1:8 3:8", "5:8 3:8", "5:16", "8:8 10:8"] },
    ],
    kit: { volume: 0.60, patterns: ["k:6 k:2 s:4 k:4", "k:3 k:3 k:2 s:4 k:2 s:2"], fill: "k:4 t:2 t:2 t:2 t:2 s:2 s s" },
    hat: { volume: 0.28, patterns: ["h:2", "h:2 o:2"] },
  },
  alarm: {
    parts: [
      { voice: "drive", volume: 0.62, oct: 2, patterns: ["1 8 1 8 1 8 1 8 1 8 1 8 1 8 1 8"] },
      { voice: "pluck", volume: 0.18, oct: 3, patterns: ["8:2 r:2 8:2 r:2 10:2 r:2 10:2 r:2", "8:3 8:3 10:2 8:3 8:3 12:2"] },
      { voice: "strings", volume: 0.16, oct: 3, patterns: ["5:16", "5:8 3:8", "8:16", "5:8 8:8"] },
    ],
    kit: { volume: 0.60, patterns: ["k:2 k:2 s:4 k:2 k:2 s:4", "k:2 k:2 s:3 k k:2 k:2 s:2 s s"], fill: "s s s s t t t t s s s s t t s s" },
    hat: { volume: 0.3, patterns: ["h h h:2", "h:2 o:2"] },
  },
});
