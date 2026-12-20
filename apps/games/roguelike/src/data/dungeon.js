// ダンジョン生成の数値（GD 4 章）。調整はここだけで行う。

/** 大ボスの大部屋（GD 100 章）: 内側の広さ w×h と、入口の前のまっすぐな道の長さ path（マス）、暗闇のボスの燭台を置く、角からの内側のマス数 candle（灯りを消される前に回れる近さ）。地図の左右どちらかの端に置き、入口は 1 つだけ */
export const BOSS_HALL = Object.freeze({ w: 15, h: 11, path: 7, candle: Object.freeze({ x: 4, y: 3 }) });

/**
 * 階ごとのマップの大きさ（マス）・部屋数・アイテムの数（両端を含む。hall があれば大ボスの大部屋も作り、部屋の数に入れる）。深いほど広く多い。表より深い階は最後の行を使う。
 * GD 53 章で、もう一度 面積を 1.5 倍にし、部屋の数も増やした（前: 59×34 / 69×39 / 78×47 / 88×51 / 98×59）。アイテムの数は変えない（増やすと易しくなりすぎた）。
 * P18 で面積を 1.5 倍（縦横 ×1.22）にし、部屋とアイテムの数も 1.5 倍にした（前: 48×28 / 56×32 / 64×38 / 72×42 / 80×48）
 * @type {readonly Readonly<{ width: number, height: number, roomsMin: number, roomsMax: number, itemsMin: number, itemsMax: number, hall?: typeof BOSS_HALL }>[]}
 */
export const FLOOR_LAYOUT = Object.freeze([
  Object.freeze({ width: 72, height: 42, roomsMin: 9, roomsMax: 18, itemsMin: 5, itemsMax: 7 }),
  Object.freeze({ width: 85, height: 48, roomsMin: 12, roomsMax: 22, itemsMin: 6, itemsMax: 8 }),
  Object.freeze({ width: 96, height: 57, roomsMin: 14, roomsMax: 27, itemsMin: 7, itemsMax: 9 }),
  Object.freeze({ width: 108, height: 62, roomsMin: 18, roomsMax: 31, itemsMin: 8, itemsMax: 10 }),
  Object.freeze({ width: 120, height: 72, roomsMin: 18, roomsMax: 31, itemsMin: 7, itemsMax: 9, hall: BOSS_HALL }),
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
  minWidth: 5,
  maxWidth: 12,
  minHeight: 4,
  maxHeight: 8,
  placeAttempts: 600,
  gap: 1,
});

/**
 * 部屋のつなぎ方（GD 53 章）: jitter つなぐ相手を選ぶときの距離のゆらぎ、loopRate 回り道の数（部屋の数に対する割合）、loopNeighbors 回り道は近い何番目の部屋までか、
 * crooked 途中で 2 回折れる通路の割合、nookRate 奥に宝のある行き止まりの数（部屋の数に対する割合）、nookReach その長さの上限、nookAttempts 掘る場所を探す回数
 */
export const CORRIDORS = Object.freeze({ jitter: 0.6, loopRate: 0.3, loopNeighbors: 4, crooked: 0.5, nookRate: 0.2, nookReach: 22, nookAttempts: 200 });

/** 部屋が最小数に届かないときの作り直し回数の上限 */
export const MAX_REGENERATE = 50;

/** マスの種類（state には数値で入る）。block は通れない飾り（景色の飾りの絵で描く） */
export const TILE = Object.freeze({ wall: 0, floor: 1, stairs: 2, block: 3, icePillar: 4 });

/** 通れるマスの種類 @type {readonly number[]} */
export const WALKABLE_TILES = Object.freeze([TILE.floor, TILE.stairs]);

/** 視線が通るマスの種類（通れない飾り block は見通せる。GD 22.2） @type {readonly number[]} */
export const SEE_THROUGH_TILES = Object.freeze([TILE.floor, TILE.stairs, TILE.block]);

/** 通れない飾りを置くとき、部屋の入口からこのマス数（チェビシェフ）より近くには置かない */
export const BLOCKER_DOOR_GAP = 2;
