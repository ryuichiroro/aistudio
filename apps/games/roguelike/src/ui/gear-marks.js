// 仲間の装備マーク（GD 18 章）: 種族ごとに形が違うので、装備している枠を小さな四角でマスの右端に示す。描画のみ。
import { EQUIP_SLOTS } from "../data/rules.js";
import { GEAR_MARK } from "../data/view.js";

/**
 * 装備している枠のマークを、マスの右端に上から並べて描く（weapon・armor・accessory の順で位置は固定）。
 * @param {{ fillStyle: unknown, fillRect(x: number, y: number, w: number, h: number): void }} ctx
 * @param {Readonly<Record<string, string | null>>} equipment 枠 → 装備 id
 * @param {number} left マスの左上（描画先の座標）
 * @param {number} top
 * @param {number} cell 1 マスの大きさ（描画先の座標）
 * @param {number} scale 1 ドットの大きさ
 */
export function drawGearMarks(ctx, equipment, left, top, cell, scale) {
  const size = GEAR_MARK.size * scale;
  const x = left + cell - size - scale;
  EQUIP_SLOTS.forEach((slot, i) => {
    if (!equipment[slot]) return;
    const y = top + scale + i * (GEAR_MARK.size + GEAR_MARK.gap) * scale;
    ctx.fillStyle = GEAR_MARK.outline;
    ctx.fillRect(x - scale, y - scale, size + 2 * scale, size + 2 * scale);
    ctx.fillStyle = GEAR_MARK.colors[slot];
    ctx.fillRect(x, y, size, size);
  });
}
