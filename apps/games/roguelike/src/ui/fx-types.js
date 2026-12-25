// 演出の種類と、時刻ごとの描き方の型。型だけのファイルで、実行時には読み込まれない。使う側は fx.js から引く。
/** @typedef {import("../core/log.js").UnitRef} UnitRef */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("../data/skill-fx.js").Look} Look */
/** 残像の数・間（踏み込みの割合）・濃さ @typedef {Readonly<{ count: number, step: number, alpha: number }>} Trail */
/**
 * タイムラインに入れる演出 1 つ。位置はマス。
 * @typedef {{ kind: "lunge", unit: UnitRef, dx: number, dy: number, amplitude: number, trail?: Trail }
 *   | { kind: "strike", at: Point, slash: boolean, flip?: boolean, angle: number, light: boolean }
 *   | import("./fx-slash.js").SlashEffect
 *   | import("./fx-wind.js").WindEffect
 *   | import("./art-show.js").ArtEffect
 *   | { kind: "flare", unit: UnitRef, up: boolean }
 *   | { kind: "burnHold", unit: UnitRef, stage: number }
 *   | { kind: "dim", peak: number, rise: number, hold: number }
 *   | { kind: "critical", at: Point, angle: number, seed: number, light: boolean }
 *   | { kind: "blink", unit: UnitRef, times: number, push?: Point }
 *   | { kind: "attackPose", unit: UnitRef, duration: number, leadMs: number, direction: Point }
 *   | { kind: "popup", at: Point, text: string, color: string, lane?: number, critical?: boolean, light?: boolean, rim?: string, shift?: number }
 *   | { kind: "particles", at: Point, seed: number, ghost?: { species:string, size?:number, shiny?:boolean, nushi?:boolean, elite?:boolean, disguised?:boolean, under?:number }, light?:boolean }
 *   | { kind: "glow", at: Point, color?: string }
 *   | { kind: "fallen", at: Point, species: string, size: number, waiting?: boolean, duration?: number, fade?: boolean, shiny?:boolean, nushi?:boolean, elite?:boolean, home?: Point | null }
 *   | { kind: "shot", light?: boolean, at: Point, to: Point, look?: Look, item?: string }
 *   | { kind: "wave", light?: boolean, at: Point, look: Look, radius: number }
 *   | { kind: "burst", light?: boolean, at: Point, look: Look, seed: number, size?: number }
 *   | { kind: "blood", at: Point, dx: number, dy: number, color: string, count: number, seed: number, velocity?: number }
 *   | { kind: "shake", amplitude: number, angle?: number }
 *   | { kind: "flash", peak: number }
 *   | { kind: "banner", text: string, color: string, band?: string, by?: number }
 *   | { kind: "hold" }} Effect strike の flip は逆向きの斬撃、shot は at から to へ飛ぶもの（item は投げたアイテム）、wave は周りに広がる波、burst は属性の当たり（size は大きさの倍率）、blood は (dx, dy) へ飛ぶ血しぶき（GD 46 章）。dim は盤面を暗くし、hold までの割合を過ぎると戻す（大技。rim は大技の数字の縁、shift は数字を横へずらす幅、band は名前の帯の色、by は案内の元の敵の id（見えなくなったら消す）、trail は残像）。hold はクリア / ゲームオーバー画面を出すのを待つ間
 */
/** @typedef {Extract<Effect, { kind: "strike" | "slash" | "wind" | "art" | "critical" | "popup" | "particles" | "glow" | "fallen" | "shot" | "wave" | "burst" | "blood" }>} Overlay 盤面の上に重ねて描くもの */
/**
 * ある時刻の描き方。
 * @typedef {object} FxFrame
 * @property {Point} shake 画面のずれ（マス）
 * @property {number} flash 画面全体のフラッシュの不透明度
 * @property {Record<string, Point>} offsets 駒（String(UnitRef)）のずれ（マス）
 * @property {Record<string, Point>} recoil 被弾だけの変位
 * @property {import("./hunger-mind.js").MindFrame | null} [mind] 空腹の幻と反応（GD 236 章）
 * @property {Record<string, import("./burn-aura.js").Flare>} [flares] 炎上の炎が燃え上がっている駒（GD 262 章）
 * @property {Record<string, number>} [burnHold] 当たるまで炎を前の段階で見せる駒
 * @property {Record<string, true>} blinks 白く描く駒
 * @property {Record<string, import("./actor-motion.js").ActionPose>} poses 駒の戦闘ポーズと経過時間
 * @property {{ effect: Overlay, t: number }[]} overlays
 * @property {number} dim 盤面の暗さ（主人公は暗くしない）
 * @property {Record<string, { at: Point, alpha: number }[]>} trails 駒の残像（ずれはマス）
 * @property {{ text: string, t: number, color: string, band?: string } | null} banner 大きな名前の表示
 */
export {};
