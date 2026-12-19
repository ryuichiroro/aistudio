// 絵の外側に 1 ドットの輪郭を付ける。

/** 輪郭に使う記号（絵の記号と重ならないよう私用領域の文字） */
const EDGE = "\uE000";

/**
 * 外側の輪郭だけを 1 ドット付けた絵。四方を 1 ドットずつ広げて返す（元の (x, y) は (x + 1, y + 1) になる）。
 * 絵の中身は変えず、絵に囲まれた透明な穴には線を足さない。上下左右に接する所だけで、斜めの角には付けない。
 * @param {import("./index.js").Pixmap} rows
 * @param {import("./index.js").Palette} palette
 * @param {string} color 輪郭の色
 * @returns {{ rows: import("./index.js").Pixmap, palette: import("./index.js").Palette }}
 */
export function outlineOutside(rows, palette, color) {
  const width = [...rows[0]].length + 2;
  const blank = Object.keys(palette).find((c) => palette[c] === null) ?? ".";
  const empty = () => Array(width).fill(blank);
  const grid = [empty(), ...rows.map((row) => [blank, ...row, blank]), empty()];
  const out = grid.map((row) => [...row]);
  const seen = new Set([0]);
  // 広げた枠の角から透明な所をたどる。Set は追加した分も続けて回る。
  for (const at of seen) {
    const x = at % width, y = (at - x) / width;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || nx >= width || ny < 0 || ny >= grid.length) continue;
      if ((palette[grid[ny][nx]] ?? null) === null) seen.add(ny * width + nx);
      else out[y][x] = EDGE;
    }
  }
  return { rows: out.map((row) => row.join("")), palette: { ...palette, [blank]: null, [EDGE]: color } };
}
