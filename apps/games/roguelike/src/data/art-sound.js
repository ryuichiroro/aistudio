// 大技の音（GD 249.7）: どれも「ための上がる音（Rise）→ 決めの重い一撃と余韻（Strike）」。決めより前の一撃があるものは Hit。決めの時刻は ui/art-timing.js が画面と合わせる。
// 音の重なりは、割れないように 1 度に volume の合計 3.1 まで（test/art-show.test.js）。

/** @typedef {import("@kit/sound").Tone} Tone */
/** @type {(tones: Tone[]) => readonly Tone[]} */
const sfx = (tones) => Object.freeze(tones.map((t) => Object.freeze(t)));

export const ART_SFX = Object.freeze({
  // 銀閃: 鋭い金属音。遅れて光が割れる
  silverflashRise: sfx([{ wave: "square", freq: 440, freqEnd: 1760, duration: 190, volume: 0.32 }, { wave: "noise", freq: 1200, freqEnd: 9000, duration: 190, volume: 0.4 }]),
  silverflashStrike: sfx([
    { wave: "triangle", freq: 130, freqEnd: 38, duration: 280, volume: 1 }, { wave: "noise", freq: 11000, freqEnd: 500, duration: 200, volume: 0.9 },
    { wave: "square", freq: 2637, freqEnd: 2610, duration: 420, volume: 0.24 }, { wave: "square", freq: 3729, freqEnd: 3700, at: 15, duration: 340, volume: 0.16 },
    { wave: "noise", freq: 12000, freqEnd: 6000, at: 110, duration: 130, volume: 0.35 }, { wave: "triangle", freq: 1760, at: 120, duration: 460, volume: 0.4 },
  ]),
  // 円月: 回る風切り音が 3 回速まり、満月の和音が残る
  fullmoonRise: sfx([
    { wave: "noise", freq: 500, freqEnd: 2600, duration: 85, volume: 0.45 }, { wave: "noise", freq: 700, freqEnd: 4200, at: 90, duration: 80, volume: 0.6 }, { wave: "noise", freq: 900, freqEnd: 7000, at: 175, duration: 80, volume: 0.75 },
    { wave: "triangle", freq: 220, freqEnd: 587, duration: 250, volume: 0.45 },
  ]),
  fullmoonStrike: sfx([
    { wave: "triangle", freq: 110, freqEnd: 36, duration: 340, volume: 1 }, { wave: "noise", freq: 7000, freqEnd: 250, duration: 320, volume: 0.95 },
    { wave: "square", freq: 587, duration: 480, volume: 0.2 }, { wave: "triangle", freq: 880, at: 40, duration: 540, volume: 0.45 }, { wave: "triangle", freq: 1175, at: 90, duration: 500, volume: 0.3 },
  ]),
  // 風の連撃: 2 連の切り裂く音。2 発目に巻き上がる風
  galechainRise: sfx([{ wave: "noise", freq: 700, freqEnd: 8000, duration: 180, volume: 0.45 }, { wave: "triangle", freq: 392, freqEnd: 988, duration: 180, volume: 0.45 }]),
  galechainHit: sfx([{ wave: "noise", freq: 10000, freqEnd: 900, duration: 120, volume: 0.95 }, { wave: "square", freq: 1200, freqEnd: 220, duration: 100, volume: 0.4 }, { wave: "triangle", freq: 170, freqEnd: 65, duration: 130, volume: 0.8 }]),
  galechainStrike: sfx([
    { wave: "noise", freq: 11000, freqEnd: 350, duration: 240, volume: 0.95 }, { wave: "square", freq: 1500, freqEnd: 180, duration: 130, volume: 0.42 }, { wave: "triangle", freq: 120, freqEnd: 38, duration: 320, volume: 1 },
    { wave: "noise", freq: 900, freqEnd: 4500, at: 180, duration: 340, volume: 0.35 }, { wave: "triangle", freq: 784, freqEnd: 1175, at: 140, duration: 400, volume: 0.35 },
  ]),
  // 若葉の息吹: 駆け上がって、明るい和音
  leafbreathRise: sfx([{ wave: "triangle", freq: 392, duration: 65, volume: 0.5 }, { wave: "triangle", freq: 523, at: 65, duration: 65, volume: 0.55 }, { wave: "triangle", freq: 659, at: 130, duration: 65, volume: 0.6 }, { wave: "noise", freq: 1500, freqEnd: 6000, duration: 190, volume: 0.2 }]),
  leafbreathStrike: sfx([
    { wave: "triangle", freq: 131, freqEnd: 62, duration: 340, volume: 0.9 }, { wave: "noise", freq: 6000, freqEnd: 400, duration: 260, volume: 0.45 },
    { wave: "triangle", freq: 523, duration: 620, volume: 0.42 }, { wave: "triangle", freq: 659, duration: 620, volume: 0.42 }, { wave: "square", freq: 784, duration: 560, volume: 0.2 }, { wave: "triangle", freq: 1047, at: 60, duration: 600, volume: 0.42 },
    { wave: "square", freq: 1568, at: 150, duration: 420, volume: 0.12 },
  ]),
  // 群れの鼓動: 太い鼓動 2 回
  packbeatRise: sfx([{ wave: "triangle", freq: 52, freqEnd: 130, duration: 190, volume: 0.9 }, { wave: "noise", freq: 150, freqEnd: 1000, duration: 190, volume: 0.45 }]),
  packbeatHit: sfx([{ wave: "triangle", freq: 104, freqEnd: 38, duration: 180, volume: 1 }, { wave: "noise", freq: 900, freqEnd: 110, duration: 130, volume: 0.9 }, { wave: "square", freq: 78, freqEnd: 40, duration: 150, volume: 0.4 }]),
  packbeatStrike: sfx([
    { wave: "triangle", freq: 116, freqEnd: 33, duration: 400, volume: 1 }, { wave: "noise", freq: 2200, freqEnd: 90, duration: 340, volume: 1 }, { wave: "square", freq: 87, freqEnd: 40, duration: 340, volume: 0.45 },
    { wave: "triangle", freq: 196, at: 100, duration: 460, volume: 0.35 }, { wave: "square", freq: 294, at: 100, duration: 420, volume: 0.14 },
  ]),
  // 狩りの号令: 角笛のあと、連打
  huntcallRise: sfx([
    { wave: "square", freq: 196, freqEnd: 200, duration: 100, volume: 0.42 }, { wave: "triangle", freq: 196, duration: 100, volume: 0.6 },
    { wave: "square", freq: 294, freqEnd: 300, at: 95, duration: 190, volume: 0.46 }, { wave: "triangle", freq: 294, at: 95, duration: 190, volume: 0.65 },
  ]),
  huntcallHit: sfx([{ wave: "noise", freq: 6000, freqEnd: 500, duration: 100, volume: 0.75 }, { wave: "square", freq: 330, freqEnd: 100, duration: 100, volume: 0.45 }, { wave: "triangle", freq: 150, freqEnd: 58, duration: 120, volume: 0.8 }]),
  huntcallStrike: sfx([
    { wave: "triangle", freq: 120, freqEnd: 34, duration: 380, volume: 1 }, { wave: "noise", freq: 8000, freqEnd: 180, duration: 340, volume: 1 },
    { wave: "square", freq: 294, at: 40, duration: 440, volume: 0.26 }, { wave: "square", freq: 440, at: 40, duration: 440, volume: 0.16 }, { wave: "triangle", freq: 147, at: 40, duration: 460, volume: 0.45 },
  ]),
});
/** @typedef {keyof typeof ART_SFX} ArtSfxName */
