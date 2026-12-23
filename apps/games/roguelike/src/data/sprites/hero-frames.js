// 主人公の部品の絵を重ねて、全方向・全コマの 32×32 を作る。誰の絵かは知らない（絵は hero-swordsman.js など 1 人 1 ファイル）。

/** @typedef {import("./index.js").HeroView} View */
/** @typedef {import("./index.js").HeroPose} Pose */
/** @typedef {"idle0" | "idle1" | "walk0" | "walk1" | "attack0"} FrameKey ポーズ＋コマ番号 */
/** @typedef {{ x: number, y: number, rows: readonly string[] }} Part 枠の左上から x・y の位置に置く部品の絵 */
/** @typedef {{ rest: Part } & Partial<Record<FrameKey, Part>>} PartSet コマごとの絵。書いていないコマは rest を使う */
/** @typedef {{ x: number, y: number, pose: string }} Hand 武器を付ける位置と、武器の向き */
/** @typedef {{ rows: readonly string[], palette: import("@kit/pixel").Palette, anchors: { hand: Hand } }} HeroFrame */
/** @typedef {(view: View, pose: Pose, index: number, armed: boolean) => HeroFrame} HeroFrames 1 コマの絵（右向き）と手の位置。armed は武器を持つか */
/**
 * 1 つの向きの部品。layers は奥から手前の順。grounded は体が沈んでも動かない部品（足など）。
 * sink はコマごとに体を下げる量、lean は攻撃のときに体を右へ出す量。hands は動かす前の手の位置。
 * grip は武器を持つときだけ、いちばん手前（武器のすぐ下）に重ねる手。
 * @typedef {{ layers: readonly (PartSet & { grounded?: boolean })[], sink: Partial<Record<FrameKey, number>>, lean?: number, hands: { rest: Hand, attack0: Hand }, grip?: PartSet }} ViewParts
 */

export const HERO_SIZE = 32;

/** 部品を置く位置と絵 @param {number} x @param {number} y @param {readonly string[]} rows @returns {Part} */
export const part = (x, y, rows) => Object.freeze({ x, y, rows });

/** 絵の一部を切り出して部品にする。右端と下端は含まない。
 * @param {readonly string[]} rows @param {{ x: number, y: number, right: number, bottom: number }} area @param {number} [shift] 右へ寄せる量 */
export const cutPart = (rows, { x, y, right, bottom }, shift = 0) => part(x + shift, y, rows.slice(y, bottom).map(row => row.slice(x, right)));

/**
 * 向きごとの部品から、コマを作る関数を作る。枠からはみ出す部品があれば Error（髪や服が切れるのを防ぐ）。
 * @param {import("@kit/pixel").Palette} palette @param {Readonly<Record<View, ViewParts>>} views @returns {HeroFrames}
 */
export function heroFrames(palette, views) {
  return (view, pose, index, armed) => {
    const key = /** @type {FrameKey} */ (pose + index);
    const { layers, sink, lean = 0, hands, grip } = views[view];
    const dx = pose === "attack" ? lean : 0;
    const dy = sink[key] ?? 0;
    const grid = Array.from({ length: HERO_SIZE }, () => Array(HERO_SIZE).fill("."));
    for (const layer of armed && grip ? [...layers, { ...grip, grounded: false }] : layers) {
      const { x, y, rows } = layer[key] ?? layer.rest;
      rows.forEach((row, ry) => [...row].forEach((dot, rx) => {
        if (dot === ".") return;
        const gx = x + rx + (layer.grounded ? 0 : dx), gy = y + ry + (layer.grounded ? 0 : dy);
        if (grid[gy]?.[gx] === undefined) throw new RangeError(`${view} ${key}: (${gx}, ${gy}) が枠の外`);
        grid[gy][gx] = dot;
      }));
    }
    const hand = pose === "attack" ? hands.attack0 : hands.rest;
    return { rows: grid.map(row => row.join("")), palette, anchors: { hand: { ...hand, x: hand.x + dx, y: hand.y + dy } } };
  };
}
