// ダンジョン生成の数値（GD 4 章）。調整はここだけで行う。

/**
 * 階ごとのマップの大きさ（マス）・部屋数・アイテムの数（両端を含む）。深いほど広く多い。表より深い階は最後の行を使う。
 * P18 で面積を 1.5 倍（縦横 ×1.22）にし、部屋とアイテムの数も 1.5 倍にした（前: 48×28 / 56×32 / 64×38 / 72×42 / 80×48）
 * @type {readonly Readonly<{ width: number, height: number, roomsMin: number, roomsMax: number, itemsMin: number, itemsMax: number }>[]}
 */
export const FLOOR_LAYOUT = Object.freeze([
  Object.freeze({ width: 59, height: 34, roomsMin: 6, roomsMax: 12, itemsMin: 5, itemsMax: 8 }),
  Object.freeze({ width: 69, height: 39, roomsMin: 8, roomsMax: 15, itemsMin: 6, itemsMax: 9 }),
  Object.freeze({ width: 78, height: 47, roomsMin: 9, roomsMax: 18, itemsMin: 8, itemsMax: 11 }),
  Object.freeze({ width: 88, height: 51, roomsMin: 12, roomsMax: 21, itemsMin: 9, itemsMax: 12 }),
  Object.freeze({ width: 98, height: 59, roomsMin: 12, roomsMax: 21, itemsMin: 9, itemsMax: 12 }),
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

/** マスの種類（state には数値で入る）。block は通れない飾り（景色の飾りの絵で描く） */
export const TILE = Object.freeze({ wall: 0, floor: 1, stairs: 2, block: 3 });

/** 通れるマスの種類 @type {readonly number[]} */
export const WALKABLE_TILES = Object.freeze([TILE.floor, TILE.stairs]);

/** 視線が通るマスの種類（通れない飾り block は見通せる。GD 22.2） @type {readonly number[]} */
export const SEE_THROUGH_TILES = Object.freeze([TILE.floor, TILE.stairs, TILE.block]);

/** 通れない飾りを置くとき、部屋の入口からこのマス数（チェビシェフ）より近くには置かない */
export const BLOCKER_DOOR_GAP = 2;
