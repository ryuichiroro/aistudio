// ダンジョン生成の数値（GD 4 章）。調整はここだけで行う。

/** マップの大きさ（マス） */
export const MAP_SIZE = Object.freeze({ width: 48, height: 28 });

/** 部屋の数・大きさ（内側の床の寸法）・配置の試行回数・部屋どうしの最小の壁の厚さ */
export const ROOMS = Object.freeze({
  minCount: 4,
  maxCount: 8,
  minWidth: 4,
  maxWidth: 10,
  minHeight: 3,
  maxHeight: 6,
  placeAttempts: 400,
  gap: 1,
});

/** 部屋が最小数に届かないときの作り直し回数の上限 */
export const MAX_REGENERATE = 50;

/** マスの種類（state には数値で入る） */
export const TILE = Object.freeze({ wall: 0, floor: 1, stairs: 2 });

/** 通れるマスの種類 @type {readonly number[]} */
export const WALKABLE_TILES = Object.freeze([TILE.floor, TILE.stairs]);
