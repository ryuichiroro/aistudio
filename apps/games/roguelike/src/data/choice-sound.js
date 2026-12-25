// 決定音（GD 273 章）: 操作と音の対応は、ここだけに書く。音の種類（ChoiceSound）ごとに段階と効果音を決め、行動と窓の操作は種類の名前で引く。
// 段階: light 軽い（移る・開く・戻る） / normal ふつう（決定・使う・切り替え） / big 大事（出発・成長・仲間） / none 選べない（決定音ではない）
// 音の重なりは、BGM と効果音が 100% でも割れないように 1 度に volume の合計 0.82 まで（test/choice-sound.test.js）。

/** @typedef {import("@kit/sound").Tone} Tone */
/** @typedef {"light" | "normal" | "big" | "none"} ChoiceTier */
/** @type {(tones: Tone[]) => readonly Tone[]} */
const sfx = (tones) => Object.freeze(tones.map((t) => Object.freeze(t)));

/** 決定音の合成パラメータ。data/sound.js の SFX に混ぜる */
export const CHOICE_SFX = Object.freeze({
  // 軽い
  menu: sfx([{ wave: "square", freq: 1200, duration: 30, volume: 0.25 }]),
  open: sfx([{ wave: "triangle", freq: 740, freqEnd: 1109, duration: 70, volume: 0.36 }]),
  cancel: sfx([{ wave: "triangle", freq: 740, freqEnd: 370, duration: 72, volume: 0.33 }]),
  // ふつう: 押した手ごたえの一打から、4 度上がってすぐ消える
  confirm: sfx([
    { wave: "noise", freq: 1800, duration: 35, volume: 0.12 }, { wave: "square", freq: 659, duration: 55, volume: 0.28 }, { wave: "triangle", freq: 659, duration: 55, volume: 0.26 },
    { wave: "square", freq: 880, at: 55, duration: 60, volume: 0.26 }, { wave: "triangle", freq: 880, at: 55, duration: 60, volume: 0.29 },
    { wave: "square", freq: 880, at: 115, duration: 100, volume: 0.19, decay: true }, { wave: "triangle", freq: 880, at: 115, duration: 100, volume: 0.26, decay: true },
  ]),
  // 出発: 前へ踏み出す 3 歩で、明るく開ける
  depart: sfx([
    { wave: "square", freq: 392, duration: 85, volume: 0.42 }, { wave: "square", freq: 587, duration: 85, volume: 0.4 },
    { wave: "square", freq: 784, at: 90, duration: 85, volume: 0.6 }, { wave: "triangle", freq: 392, at: 90, duration: 85, volume: 0.22 },
    { wave: "square", freq: 1175, at: 180, duration: 560, volume: 0.46, decay: true }, { wave: "square", freq: 988, at: 180, duration: 560, volume: 0.26, decay: true }, { wave: "triangle", freq: 392, at: 180, duration: 420, volume: 0.1, decay: true },
  ]),
  // 技を覚えた: 駆け上がって光る
  learn: sfx([
    { wave: "square", freq: 587, duration: 60, volume: 0.6 }, { wave: "square", freq: 880, at: 60, duration: 60, volume: 0.6 },
    { wave: "square", freq: 1175, at: 120, duration: 150, volume: 0.64 }, { wave: "triangle", freq: 587, at: 120, duration: 150, volume: 0.15 },
    { wave: "square", freq: 1175, at: 270, duration: 340, volume: 0.42, decay: true }, { wave: "triangle", freq: 1760, at: 270, duration: 380, volume: 0.36, decay: true },
  ]),
  // パッシブが身についた: 低く力がこもり、和音が残る
  passive: sfx([
    { wave: "triangle", freq: 196, freqEnd: 392, duration: 180, volume: 0.34 }, { wave: "square", freq: 294, freqEnd: 587, duration: 180, volume: 0.48 },
    { wave: "square", freq: 784, at: 180, duration: 180, volume: 0.6 }, { wave: "square", freq: 988, at: 180, duration: 180, volume: 0.19 },
    { wave: "square", freq: 784, at: 360, duration: 440, volume: 0.36, decay: true }, { wave: "square", freq: 988, at: 360, duration: 440, volume: 0.24, decay: true }, { wave: "square", freq: 587, at: 360, duration: 440, volume: 0.22, decay: true },
  ]),
  // クラスを決めた: 力強い一打から、2 段で和音が立つ
  classPick: sfx([
    { wave: "square", freq: 392, freqEnd: 196, duration: 90, volume: 0.48 }, { wave: "noise", freq: 5000, freqEnd: 900, duration: 80, volume: 0.34 },
    { wave: "square", freq: 587, at: 90, duration: 85, volume: 0.64 }, { wave: "triangle", freq: 294, at: 90, duration: 85, volume: 0.17 },
    { wave: "square", freq: 1175, at: 180, duration: 230, volume: 0.68 }, { wave: "square", freq: 784, at: 180, duration: 230, volume: 0.11 },
    { wave: "square", freq: 1175, at: 410, duration: 380, volume: 0.44, decay: true }, { wave: "square", freq: 784, at: 410, duration: 380, volume: 0.3, decay: true },
  ]),
  // 仲間に迎えた: 弾んで上がり、あたたかい和音で落ち着く
  join: sfx([
    { wave: "square", freq: 784, duration: 85, volume: 0.58 }, { wave: "triangle", freq: 392, duration: 85, volume: 0.24 },
    { wave: "square", freq: 988, at: 90, duration: 85, volume: 0.58 }, { wave: "triangle", freq: 494, at: 90, duration: 85, volume: 0.24 },
    { wave: "square", freq: 1175, at: 180, duration: 180, volume: 0.48 }, { wave: "square", freq: 784, at: 180, duration: 180, volume: 0.34 },
    { wave: "square", freq: 1175, at: 360, duration: 340, volume: 0.4, decay: true }, { wave: "square", freq: 784, at: 360, duration: 340, volume: 0.28, decay: true },
  ]),
  // 合成した: 吸い上げられて重なり、華やかな和音ときらめきが残る
  fuse: sfx([
    { wave: "square", freq: 523, freqEnd: 1047, duration: 165, volume: 0.58 }, { wave: "triangle", freq: 262, freqEnd: 523, duration: 165, volume: 0.23 },
    { wave: "square", freq: 1047, at: 170, duration: 125, volume: 0.61 }, { wave: "square", freq: 1319, at: 170, duration: 125, volume: 0.18 },
    { wave: "square", freq: 1047, at: 300, duration: 640, volume: 0.32, decay: true }, { wave: "triangle", freq: 523, at: 300, duration: 600, volume: 0.16, decay: true },
    { wave: "square", freq: 1568, at: 300, duration: 80, volume: 0.32 }, { wave: "square", freq: 1319, at: 385, duration: 80, volume: 0.38 }, { wave: "square", freq: 1568, at: 470, duration: 480, volume: 0.44, decay: true },
  ]),
  // お別れ: 飾らずに 3 つ下り、長く消えていく
  farewell: sfx([
    { wave: "square", freq: 659, duration: 190, volume: 0.28 }, { wave: "triangle", freq: 659, duration: 190, volume: 0.42 },
    { wave: "square", freq: 587, at: 195, duration: 190, volume: 0.28 }, { wave: "triangle", freq: 587, at: 195, duration: 190, volume: 0.42 },
    { wave: "square", freq: 494, at: 390, duration: 700, volume: 0.28, decay: true }, { wave: "triangle", freq: 494, at: 390, duration: 700, volume: 0.42, decay: true },
  ]),
});

/**
 * 決定音の種類: 段階、鳴らす効果音、使う場面。同じ意味の操作は同じ種類にする。
 * @type {Readonly<Record<"cursor" | "open" | "cancel" | "confirm" | "depart" | "learn" | "passive" | "classPick" | "join" | "fuse" | "farewell" | "blocked", Readonly<{ tier: ChoiceTier, sfx: keyof typeof CHOICE_SFX | "blocked", use: string }>>>}
 */
export const CHOICE_SOUNDS = Object.freeze({
  cursor: { tier: "light", sfx: "menu", use: "カーソル移動、タブとページの切り替え、主人公の選び替え、音量と割り振りの増減" },
  open: { tier: "light", sfx: "open", use: "窓・メニュー・地図・持ち物・ステータスを開く、確認の窓を出す" },
  cancel: { tier: "light", sfx: "cancel", use: "閉じる、戻る、やめる、断る" },
  confirm: { tier: "normal", sfx: "confirm", use: "ボタンとメニューの決定、道具と技を使う、装備、階段、ワープ、設定と作戦の切り替え、能力ポイントの反映" },
  depart: { tier: "big", sfx: "depart", use: "出発、続きから、道しるべからやり直す" },
  learn: { tier: "big", sfx: "learn", use: "レベルアップなどで技・大技を覚える（主人公と仲間）" },
  passive: { tier: "big", sfx: "passive", use: "レベルアップなどでパッシブを選ぶ" },
  classPick: { tier: "big", sfx: "classPick", use: "仲間のクラスを決める" },
  join: { tier: "big", sfx: "join", use: "よみがえらせる、持ち帰る 1 体の決定（仲間になった音は data/join-sound.js）" },
  fuse: { tier: "big", sfx: "fuse", use: "合成" },
  farewell: { tier: "big", sfx: "farewell", use: "お別れ（冒険中と、連れて帰った仲間）" },
  blocked: { tier: "none", sfx: "blocked", use: "選べないものを押した" },
});
/** @typedef {keyof typeof CHOICE_SOUNDS} ChoiceSound */

/** 決めた行動（core の Action）の音。null は決定ではなく、場面の音に任せる。相手や結果で変わるものは ui/selection-sound.js の actionSelection が替える
 * @type {Readonly<Record<import("../core/reduce.js").Action["type"], ChoiceSound | null>>} */
export const ACTION_SOUNDS = Object.freeze({
  move: null, wait: null, attack: null, nushiTold: null, restart: null,
  stay: "cancel",
  use: "confirm", skill: "confirm", art: "confirm", descend: "confirm", equip: "confirm", unequip: "confirm", handOver: "confirm", wear: "confirm",
  pickup: "confirm", drop: "confirm", swap: "confirm", rest: "confirm", warp: "confirm", mapWarp: "confirm", eat: "confirm", allot: "confirm",
  tactic: "confirm", skillToggle: "confirm",
  recruit: "join", farewell: "farewell", fuse: "fuse", learn: "learn", choose: "learn", artPick: "learn", allyPick: "learn",
});

/** 重ねた画面の操作（ui/overlay.js の UiCommand）の音。続けて行動になるものは、行動の音が優先する
 * @type {Readonly<Record<import("../ui/overlay.js").UiCommand["type"], ChoiceSound>>} */
export const UI_SOUNDS = Object.freeze({
  openSheet: "open", askHand: "open", askFuse: "open", askFarewell: "open", askEat: "open", allotOpen: "open",
  back: "cancel", giveUp: "cancel", allotClose: "cancel", allotPlan: "cursor", fusePlan: "cursor",
  equipTo: "confirm", giveTo: "confirm", handTo: "confirm", unequip: "confirm", pick: "confirm", fusePick: "confirm",
  allotApply: "confirm", toggleSkills: "confirm", confirmSheet: "confirm", fuseApply: "confirm",
});

/** ふつうの決定音に続く結果の音（装備・階段・回復など）を遅らせる長さ（ミリ秒）。重なって濁らないように、決定音の頭を先に聞かせる */
export const CHOICE_RESULT_MS = 90;
