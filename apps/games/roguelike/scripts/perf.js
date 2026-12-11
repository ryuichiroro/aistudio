// 処理時間の目安（GD 22.1）: 各階で視界・経路探索・道のり・盤面の描画ループ（描くマスを選ぶ部分）の 1 回あたりの時間を測る。core だけを使う。
// node apps/games/roguelike/scripts/perf.js [シードの数]
import { createRng } from "@kit/rng";
import { findPath } from "@kit/pathfinding";
import { createGame } from "../src/core/reduce.js";
import { visibleIndices } from "../src/core/vision.js";
import { canStep, isWalkable } from "../src/core/map.js";
import { walkDistances } from "../src/core/midboss-place.js";
import { FLOORS } from "../src/data/rules.js";
import { boardRange } from "../src/ui/camera.js";

const seeds = Number(process.argv[2] ?? 10);
/** 描画の目安にする盤面の大きさ（マス）: スマホ縦の 13×17 程度 */
const VIEW = { cols: 13, rows: 17 };
const SAMPLES = 40;

/** @param {() => void} fn @param {number} n @returns {number} 1 回あたりのミリ秒 */
function time(fn, n) {
  const t0 = performance.now();
  for (let i = 0; i < n; i++) fn();
  return (performance.now() - t0) / n;
}

console.log(`perf: シード ${seeds} 個 × ${FLOORS.last} 階、各 ${SAMPLES} 回（1 回あたり ms）`);
for (let floor = 1; floor <= FLOORS.last; floor++) {
  const sum = { fov: 0, path: 0, dist: 0, drawAll: 0, draw: 0, size: "" };
  for (let seed = 1; seed <= seeds; seed++) {
    const s = createGame(seed, { startFloor: floor });
    const rng = createRng(seed);
    const map = s.map;
    sum.size = `${map.width}×${map.height}・部屋 ${map.rooms.length}`;
    const cells = [];
    for (let i = 0; i < map.tiles.length; i++) {
      const p = { x: i % map.width, y: Math.floor(i / map.width) };
      if (isWalkable(map, p)) cells.push(p);
    }
    const pick = () => cells[rng.int(0, cells.length - 1)];
    sum.fov += time(() => visibleIndices(map, pick()), SAMPLES);
    sum.path += time(() => findPath(pick(), pick(), { canPass: (a, b) => canStep(map, a, b) }), SAMPLES);
    sum.dist += time(() => walkDistances(map, pick(), 10), SAMPLES);
    const seen = new Array(map.tiles.length).fill(1);
    sum.drawAll += time(() => { // 前の作り: マップの全マスを調べる
      const visible = new Set(visibleIndices(map, pick()));
      let drawn = 0;
      for (let i = 0; i < map.tiles.length; i++) if (visible.has(i) || seen[i] === 1) drawn += 1;
      return drawn;
    }, SAMPLES);
    sum.draw += time(() => {
      const p = pick();
      const visible = new Set(visibleIndices(map, p));
      const r = boardRange(p, map.width, map.height, VIEW.cols, VIEW.rows);
      let drawn = 0;
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
        const i = y * map.width + x;
        if (visible.has(i) || seen[i] === 1) drawn += 1;
      }
      return drawn;
    }, SAMPLES);
  }
  const f = (/** @type {number} */ v) => (v / seeds).toFixed(3);
  console.log(`  ${floor}F（${sum.size}）視界 ${f(sum.fov)}　経路 ${f(sum.path)}　道のり ${f(sum.dist)}　描画ループ 全マス ${f(sum.drawAll)} / 画面内 ${f(sum.draw)}`);
}
