// 絵のまとめ。ui と開発用ページはここから読む。種族を増やすときは絵のファイルを足して MONSTER_SPRITES に 1 件足す。
import { TILE } from "../dungeon.js";
import { TILE_PALETTE, TILE_SEEN_PALETTE, FLOOR, WALL, STAIRS } from "./tiles.js";
import { PLAYER_SPRITE } from "./player.js";
import { MOKORI_SPRITE } from "./mokori.js";
import { TSUNOUSA_SPRITE } from "./tsunousa.js";
import { KARATOGE_SPRITE } from "./karatoge.js";
import { HIBACHI_SPRITE } from "./hibachi.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {Readonly<{ palette: Palette, frames: readonly Pixmap[] }>} CharacterSprite */
/** @typedef {Readonly<{ palette: Palette, shinyPalette: Palette, frames: readonly Pixmap[] }>} MonsterSprite */

/** 1 マスのドット数（縦横） */
export const SPRITE_SIZE = 16;

/** 待機アニメの 1 コマの長さ（ミリ秒） */
export const IDLE_FRAME_MS = 500;

/** タイルのパレット（見えている / 見たことがあるだけ） */
export const TILE_PALETTES = Object.freeze({ lit: TILE_PALETTE, seen: TILE_SEEN_PALETTE });

/** タイルの絵（名前 → 模様違いの並び）。開発用ページはこれを全部並べる @type {Readonly<Record<string, readonly Pixmap[]>>} */
export const TILE_ART = Object.freeze({ floor: FLOOR, wall: WALL, stairs: Object.freeze([STAIRS]) });

/** マスの種類 → 模様違いの並び @type {Readonly<Record<number, readonly Pixmap[]>>} */
export const TILE_SPRITES = Object.freeze({ [TILE.wall]: WALL, [TILE.floor]: FLOOR });

/** @type {CharacterSprite} */
export const PLAYER = PLAYER_SPRITE;

/** 種族 id → 絵 @type {Readonly<Record<string, MonsterSprite>>} */
export const MONSTER_SPRITES = Object.freeze({
  mokori: MOKORI_SPRITE,
  tsunousa: TSUNOUSA_SPRITE,
  karatoge: KARATOGE_SPRITE,
  hibachi: HIBACHI_SPRITE,
});
