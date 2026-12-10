// 画面上の位置（クリック・タップ）を、スクロールと拡大のある格子のマスに変える。DOM を使わない。

/**
 * 画面上の点 (clientX, clientY) が格子のどのマスか。
 * rect は格子を描いた要素の画面上の位置（getBoundingClientRect の left・top）。
 * view は描いたときの状態: offsetX・offsetY は表示の左上が格子の何ピクセル目か、cellSize は 1 マスの大きさ（どちらも描画の単位）、
 * pixelRatio は CSS px あたりの描画の単位（canvas をデバイスピクセルで描くなら devicePixelRatio、既定 1）。
 * @param {number} clientX
 * @param {number} clientY
 * @param {{ left: number, top: number }} rect
 * @param {{ offsetX: number, offsetY: number, cellSize: number, pixelRatio?: number }} view
 * @returns {{ x: number, y: number }} 格子の外でもそのまま返す（範囲の確認は使う側）
 */
export function pointToCell(clientX, clientY, rect, view) {
  const r = view.pixelRatio ?? 1;
  return {
    x: Math.floor(((clientX - rect.left) * r + view.offsetX) / view.cellSize),
    y: Math.floor(((clientY - rect.top) * r + view.offsetY) / view.cellSize),
  };
}
