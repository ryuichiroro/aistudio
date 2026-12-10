// ダンジョン生成の数値（GD 4 章）。調整はここだけで行う。

/**
 * 階ごとのマップの大きさ（マス）・部屋数・アイテムの数（両端を含む）。深いほど広く多い。表より深い階は最後の行を使う
 * @type {readonly Readonly<{ width: number, height: number, roomsMin: number, roomsMax: number, itemsMin: number, itemsMax: number }>[]}
 */
export const FLOOR_LAYOUT = Object.freeze([
  Object.freeze({ width: 48, height: 28, roomsMin: 4, roomsMax: 8, itemsMin: 3, itemsMax: 5 }),
  Object.freeze({ width: 56, height: 32, roomsMin: 5, roomsMax: 10, itemsMin: 4, itemsMax: 6 }),
  Object.freeze({ width: 64, height: 38, roomsMin: 6, roomsMax: 12, itemsMin: 5, itemsMax: 7 }),
  Object.freeze({ width: 72, height: 42, roomsMin: 8, roomsMax: 14, itemsMin: 6, itemsMax: 8 }),
  Object.freeze({ width: 80, height: 48, roomsMin: 8, roomsMax: 14, itemsMin: 6, itemsMax: 8 }),
]);

/**
 * その階の表の行。
 * @param {number} floor 1 始まり
 */
export function layoutFor(floor) {
  return FLOOR_LAYOUT[Math.min(FLOOR_LAYOUT.length, Math.max(1, floor)) - 1];
}

/** 部屋の大きさ（内側の床の寸法）・配置の試行回数・部屋どうしの最小の壁の厚さ */
export const ROOMS = Object.freeze({
  minWidth: 4,
  maxWidth: 10,
  minHeight: 3,
  maxHeight: 6,
  placeAttempts: 600,
  gap: 1,
});

/** 部屋が最小数に届かないときの作り直し回数の上限 */
export const MAX_REGENERATE = 50;

/** マスの種類（state には数値で入る） */
export const TILE = Object.freeze({ wall: 0, floor: 1, stairs: 2 });

/** 通れるマスの種類 @type {readonly number[]} */
export const WALKABLE_TILES = Object.freeze([TILE.floor, TILE.stairs]);
