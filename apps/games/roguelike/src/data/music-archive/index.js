// 作り直す前の曲（昔の版）の一覧。試聴ページ（sprites.html?music）だけで使い、ゲーム本体からは読み込まない。残し方の決まりは docs/MUSIC.md。
import { BGM2_NORMAL } from "./bgm2.js";
import { BGM3_SONGS } from "./bgm3.js";
import { BGM4_SONGS } from "./bgm4.js";
import { P52_BATTLE } from "./p52-battle.js";
import { P52_NORMAL } from "./p52-normal.js";
import { RUINS2_NORMAL } from "./ruins2.js";

/**
 * 昔の版。of 今の曲の id（番号は今の曲と同じ）・old 古い順の番号（1 なら「旧1」）・made 作った日・why 次の版に変えた理由・roles トラックごとの役割
 * @typedef {{ of: string, old: number, made: string, why: string, roles: readonly string[], song: import("@kit/sound").Song }} OldSong
 */

/** 昔の版（id → 版）。id は「今の曲の id ＋ Old ＋ 古い順の番号」 @type {Readonly<Record<string, OldSong>>} */
export const OLD_SONGS = Object.freeze({ ...P52_NORMAL, ...P52_BATTLE, ...BGM2_NORMAL, ...RUINS2_NORMAL, ...BGM3_SONGS, ...BGM4_SONGS });
