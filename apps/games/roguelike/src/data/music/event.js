// 出来事の BGM（オリジナル）。1 周だけ流し、終わったら階の曲に戻す（ui/sound.js）。1 ステップ = 16 分音符、1 小節 = 16 ステップ。

import { dress } from "./arrange.js";

/** @typedef {import("@kit/sound").Song} Song */

/** 口の中の闇（GD 48 章。仲間を食べたとき）: 低くうねる音の上で、半音と三全音がゆっくり軋む。低い太鼓は心音 @type {Song} */
const darkMeal = dress({
  bpm: 72,
  tracks: [
    { wave: "square", volume: 0.3, notes: "r:4 E5:2 F5:2 B4:6 r:2 | E5:2 Eb5:2 Bb4:4 A4:6 r:2 | r:2 C5 B4 F5:4 E5:2 Bb5:6 | A5:2 G#5:2 D5:4 C#5:6 r:2" },
    { wave: "triangle", volume: 0.35, notes: "r:8 B5:4 C6:4 | r:8 Bb5:4 B5:4" },
    { wave: "triangle", volume: 0.9, notes: "E2:8 F2:8 | E2:8 Bb1:8" },
    { wave: "drum", volume: 0.5, notes: "t:2 t:6 r:8" },
  ],
}, ["reed", "bell", "drive", "kit"]);

/** 出来事の曲の一覧（名前 → 曲） @type {Readonly<Record<"darkMeal", Song>>} */
export const EVENT_SONGS = Object.freeze({ darkMeal });
