// 景色の見た目違い（色を変えた版）。1 景色に 2 つずつ。階に入るとき、もとの色とあわせた 3 つから rng で 1 つ選ぶ。
// hue は色相を回す角度、sat と light は彩度・明るさの倍率。only があればその記号の色だけを変える（ないときは全部）。

/** @typedef {Readonly<{ name: string, hue: number, sat: number, light: number, only?: readonly string[] }>} ThemeLook */

/** 景色の id → 見た目違い @type {Readonly<Record<string, readonly ThemeLook[]>>} */
export const THEME_LOOKS = Object.freeze({
  mossCave: Object.freeze([
    Object.freeze({ name: "枯れ苔の洞", hue: -45, sat: 0.75, light: 1.05 }),
    Object.freeze({ name: "青苔の洞", hue: 70, sat: 0.9, light: 0.95 }),
  ]),
  sunkenRuins: Object.freeze([
    Object.freeze({ name: "夕映えの遺跡", hue: 160, sat: 1.2, light: 1.0 }),
    Object.freeze({ name: "藻むす遺跡", hue: -70, sat: 1.1, light: 0.95 }),
  ]),
  crystalMine: Object.freeze([
    Object.freeze({ name: "紅水晶の坑道", hue: 95, sat: 1.0, light: 1.0, only: Object.freeze(["p", "q", "r", "g", "e"]) }),
    Object.freeze({ name: "翠水晶の坑道", hue: -130, sat: 1.0, light: 1.0, only: Object.freeze(["p", "q", "r", "g", "e"]) }),
  ]),
  frozenHollow: Object.freeze([
    Object.freeze({ name: "月影の氷穴", hue: 40, sat: 1.1, light: 0.8 }),
    Object.freeze({ name: "白霧の氷穴", hue: 0, sat: 0.4, light: 1.0 }),
  ]),
  emberRift: Object.freeze([
    Object.freeze({ name: "青火の裂け目", hue: 190, sat: 1.0, light: 1.0 }),
    Object.freeze({ name: "硫黄の裂け目", hue: 40, sat: 0.8, light: 0.95 }),
  ]),
  rootHollow: Object.freeze([
    Object.freeze({ name: "黒土の洞", hue: 0, sat: 0.5, light: 0.9 }),
    Object.freeze({ name: "赤土の洞", hue: -20, sat: 1.3, light: 1.0 }),
  ]),
  mushroomGrotto: Object.freeze([
    Object.freeze({ name: "紅茸の窟", hue: 160, sat: 1.1, light: 1.0, only: Object.freeze(["p", "q", "g", "h", "k"]) }),
    Object.freeze({ name: "金茸の窟", hue: -120, sat: 1.0, light: 1.05, only: Object.freeze(["p", "q", "g", "h", "k"]) }),
  ]),
  sandTemple: Object.freeze([
    Object.freeze({ name: "白砂の神殿", hue: 0, sat: 0.35, light: 1.1 }),
    Object.freeze({ name: "紅砂の神殿", hue: -25, sat: 1.25, light: 0.95 }),
  ]),
  boneVale: Object.freeze([
    Object.freeze({ name: "灰の谷", hue: 180, sat: 0.4, light: 0.9 }),
    Object.freeze({ name: "苔骨の谷", hue: 60, sat: 1.4, light: 1.0 }),
  ]),
  gemVault: Object.freeze([
    Object.freeze({ name: "紅玉の宝石庫", hue: 130, sat: 1.1, light: 1.0, only: Object.freeze(["a", "b", "c", "W", "w", "s", "m"]) }),
    Object.freeze({ name: "翠玉の宝石庫", hue: -75, sat: 1.1, light: 0.95, only: Object.freeze(["a", "b", "c", "W", "w", "s", "m"]) }),
  ]),
  palmShore: Object.freeze([
    Object.freeze({ name: "夕焼けの浜辺", hue: -18, sat: 1.35, light: 0.95, only: Object.freeze(["a", "b", "c", "W", "w", "s", "m", "h", "k", "e", "f"]) }),
    Object.freeze({ name: "月夜の浜辺", hue: 175, sat: 0.9, light: 0.8, only: Object.freeze(["a", "b", "c", "W", "w", "s", "m", "h", "k", "e", "f"]) }),
  ]),
  oldCastle: Object.freeze([
    Object.freeze({ name: "紅月の回廊", hue: -40, sat: 1.3, light: 0.95 }),
    Object.freeze({ name: "苔むす回廊", hue: -100, sat: 0.9, light: 1.0 }),
  ]),
  starShrine: Object.freeze([
    Object.freeze({ name: "暁の神殿", hue: 95, sat: 1.15, light: 1.0, only: Object.freeze(["a", "b", "c", "W", "w", "s", "m", "h", "k"]) }),
    Object.freeze({ name: "月影の神殿", hue: -60, sat: 0.9, light: 0.85, only: Object.freeze(["a", "b", "c", "W", "w", "s", "m", "h", "k"]) }),
  ]),
  gearKeep: Object.freeze([
    Object.freeze({ name: "赤銅の機関城", hue: -22, sat: 1.35, light: 0.95, only: Object.freeze(["W", "w", "s", "m"]) }),
    Object.freeze({ name: "黒鉄の機関城", hue: 170, sat: 0.55, light: 0.9, only: Object.freeze(["a", "b", "c", "W", "w", "s", "m", "h", "k"]) }),
  ]),
});

/**
 * #rrggbb の色を見た目違いの決まりで変える（色相を回し、彩度・明るさを掛ける）。
 * @param {string} hex
 * @param {ThemeLook} look
 * @returns {string}
 */
export function shiftColor(hex, look) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const nh = (((h * 60 + look.hue) % 360) + 360) % 360;
  const ns = Math.min(1, s * look.sat);
  const nl = Math.min(1, l * look.light);
  const c = (1 - Math.abs(2 * nl - 1)) * ns;
  const x = c * (1 - Math.abs(((nh / 60) % 2) - 1));
  const k = nl - c / 2;
  const [rr, gg, bb] = nh < 60 ? [c, x, 0] : nh < 120 ? [x, c, 0] : nh < 180 ? [0, c, x] : nh < 240 ? [0, x, c] : nh < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[rr, gg, bb].map((v) => Math.round((v + k) * 255).toString(16).padStart(2, "0")).join("")}`;
}
