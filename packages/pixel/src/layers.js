// 絵を重ねる（レイヤーの合成）と、取り付け位置に合わせて置く。何の絵かは知らない。

/** @typedef {import("./index.js").Pixmap} Pixmap */
/** @typedef {import("./index.js").Palette} Palette */

/**
 * 重ねる 1 枚。x, y は土台（最初のレイヤー）の左上からのずれ（ドット、負も可）。
 * @typedef {{ rows: Pixmap, palette: Palette, x?: number, y?: number }} Layer
 */
/**
 * 取り付け位置: 土台のコマのどこに付けるか。pose があれば、付ける側の絵の同じ名前の向きを使う。
 * @typedef {{ x: number, y: number, pose?: string }} Anchor
 */
/**
 * 付ける側の絵: 向きの名前 → 絵と、その絵の中の付け根（pivot）。"default" は必須で、pose が無い・見つからないときに使う。
 * @typedef {{ palette: Palette, poses: Readonly<Record<string, { rows: Pixmap, pivot: { x: number, y: number } }>> }} Attachment
 */

/**
 * レイヤーを順に重ねて 1 枚の絵にする（後のレイヤーが上）。大きさは最初のレイヤーと同じで、はみ出した分は切る。
 * 透明（パレットで null）のドットは下を残す。記号はそのまま使うので、同じ記号が違う色を指していたら Error。
 * @param {readonly Layer[]} layers 1 枚以上。最初が土台
 * @param {string} [blank] 合成後の透明の記号（どのパレットでも null か未使用であること）
 * @returns {{ rows: Pixmap, palette: Palette }}
 */
export function composeLayers(layers, blank = ".") {
  if (layers.length === 0) throw new RangeError("composeLayers: layers が空です");
  const base = layers[0].rows;
  const height = base.length;
  const width = height ? [...base[0]].length : 0;
  /** @type {string[][]} */
  const grid = Array.from({ length: height }, () => Array(width).fill(blank));
  /** @type {Record<string, string | null>} */
  const palette = { [blank]: null };
  for (const { rows, palette: pal, x = 0, y = 0 } of layers) {
    for (const [sym, color] of Object.entries(pal)) {
      if (color === null) continue;
      if (sym in palette && palette[sym] !== color) throw new Error(`composeLayers: 記号「${sym}」の色が食い違っています（${palette[sym]} と ${color}）`);
      palette[sym] = color;
    }
    rows.forEach((row, ry) => {
      const gy = ry + y;
      if (gy < 0 || gy >= height) return;
      [...row].forEach((sym, rx) => {
        const gx = rx + x;
        if (gx < 0 || gx >= width) return;
        const color = pal[sym];
        if (color === undefined) throw new Error(`composeLayers: パレットにない記号「${sym}」`);
        if (color !== null) grid[gy][gx] = sym;
      });
    });
  }
  return { rows: Object.freeze(grid.map((r) => r.join(""))), palette: Object.freeze(palette) };
}

/**
 * 付ける側の絵を、取り付け位置に付け根が重なるように置いたレイヤーにする。
 * @param {Attachment} art
 * @param {Anchor} anchor
 * @returns {Layer}
 */
export function attachLayer(art, anchor) {
  const pose = (anchor.pose !== undefined && art.poses[anchor.pose]) || art.poses.default;
  if (!pose) throw new Error("attachLayer: poses.default がありません");
  return { rows: pose.rows, palette: art.palette, x: anchor.x - pose.pivot.x, y: anchor.y - pose.pivot.y };
}
