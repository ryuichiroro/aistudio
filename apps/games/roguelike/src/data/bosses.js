// 大ボス（GD 25 章）: 冒険ごとにゲームの乱数で 1 体。戦い方・台詞・曲・ボス部屋の絨毯の色。能力値と絵は data/monsters.js・data/sprites。
// 予告・形態・仕掛けの状態は state に持つ（core/boss-ai.js）。

/** @typedef {"plain" | "omen" | "phase" | "candles"} BossStyle plain: 特別な動きなし / omen: 予告してから範囲攻撃 / phase: HP で形態が変わる / candles: 燭台の仕掛け */
/**
 * 大ボス。line 部屋に入ったときの台詞、song 曲（data/music/boss.js の id）、carpet ボス部屋の絨毯の色（BOSS_TILE の r・R・q・m を上書き。lit 見えている / seen 覚えている）。
 * omen: interval ターンに 1 回、range 以内の相手の足元を中心に radius（縦横の歩数）のマスを予告し、次のターンにそこへ power 倍で撃つ。
 * phase: HP が at 以下で into の種族に変わる（1 回）。HP は変わった種族の最大 HP × hpRate。
 * candles: 部屋の 4 隅の内側に燭台。消えている燭台 1 つごとに守りが ward 倍ずつ上がる。仲間か主人公が乗ると灯る。interval ターンに 1 回、灯った燭台を 1 つ消す
 * @typedef {Readonly<{ species: string, style: BossStyle, line: string, song: string, carpet?: Readonly<{ lit: Readonly<Record<string, string>>, seen: Readonly<Record<string, string>> }>,
 *   interval?: number, range?: number, radius?: number, power?: number, at?: number, into?: string, hpRate?: number, ward?: number }>} BossInfo
 */

/** マユノヌシの部屋の絨毯（羽化のあとも同じ） */
const GREEN_CARPET = Object.freeze({ lit: Object.freeze({ r: "#2e5a2a", R: "#1e3e1c", q: "#3a6c34", m: "#173014" }), seen: Object.freeze({ r: "#142414", R: "#0e190d", q: "#182b17", m: "#0b160a" }) });

/** @type {readonly BossInfo[]} */
export const BOSSES = Object.freeze([
  Object.freeze({ species: "ooguro", style: "plain", song: "ironLord", line: "小さき者よ、ここで錆びて眠れ" }),
  Object.freeze({
    species: "nagihara", style: "omen", song: "galeSong", interval: 3, range: 4, radius: 1, power: 1.8,
    line: "風の通り道に立つな。……と、言っておいてやろう",
    carpet: Object.freeze({ lit: Object.freeze({ r: "#1e3c6e", R: "#122a4e", q: "#2a4c84", m: "#10204a" }), seen: Object.freeze({ r: "#121a2c", R: "#0c121f", q: "#161f33", m: "#0b1226" }) }),
  }),
  Object.freeze({
    species: "mayunonushi", style: "phase", song: "deepPulse", at: 0.5, into: "mayunonushi2", hpRate: 0.7,
    line: "まだ眠っていたいのだ……起こすなら、覚悟せよ",
    carpet: GREEN_CARPET,
  }),
  Object.freeze({ species: "mayunonushi2", style: "plain", song: "wingSong", line: "", carpet: GREEN_CARPET }),
  Object.freeze({
    species: "sumikui", style: "candles", song: "sootDance", interval: 5, ward: 0.35,
    line: "灯りはうまい。おまえの灯りも、いただこう",
    carpet: Object.freeze({ lit: Object.freeze({ r: "#3a2a44", R: "#281c30", q: "#4a3656", m: "#1c1224" }), seen: Object.freeze({ r: "#18121c", R: "#110c14", q: "#1d1622", m: "#0c080f" }) }),
  }),
]);

/** 冒険の最初に選ばれうる大ボス（形態変化のあとの姿は除く） */
export const BOSS_CHOICES = Object.freeze(["ooguro", "nagihara", "mayunonushi", "sumikui"]);

/**
 * 種族の大ボスの設定。大ボスでなければ null。
 * @param {string} species
 * @returns {BossInfo | null}
 */
export function bossInfo(species) {
  return BOSSES.find((b) => b.species === species) ?? null;
}
