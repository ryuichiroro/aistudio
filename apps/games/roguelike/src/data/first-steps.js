// 初めての人のための表示（GD 214 章）の文言と見た目: 目的、動けない理由、床と壁の描き分け、入口の印、地図の凡例。
import { COLOR } from "@kit/styles";

/** 地図と目的で同じ記号を使う。色だけで見分けなくてよいように形を変える */
export const MAP_SYMBOLS = Object.freeze({ midboss: "◆", stairs: "▼", way: "＋", waypoint: "■", self: "◎" });

/** 今の目的（盤面の左上に常に出す） @type {Readonly<Record<import("../core/objective.js").Objective, string>>} */
export const OBJECTIVE_TEXT = Object.freeze({
  findMidboss: `中ボス${MAP_SYMBOLS.midboss}を探して倒す`,
  midboss: `中ボス${MAP_SYMBOLS.midboss}を倒して封印を解く`,
  findStairs: `封印が解けた。階段${MAP_SYMBOLS.stairs}を探す`,
  stairs: `封印が解けた。階段${MAP_SYMBOLS.stairs}へ向かう`,
  findBoss: "大ボスを探して倒す",
  boss: "大ボスを倒す",
});
export const OBJECTIVE_LABEL = "目的";
/** 目的の欄の高さと、右上の小さな地図に重ならない幅。effectsTop はその下に置く効果の札の位置（px） */
export const OBJECTIVE_VIEW = Object.freeze({ height: 24, top: 4, maxWidth: "66%", effectsTop: 32 });

/** 押しても動けない・途中で止まった理由 @type {Readonly<Record<import("../core/walk.js").WalkBlock | "enemy" | "damage" | "stopped", string>>} */
export const WALK_REASON = Object.freeze({
  unknown: "まだ見ていない場所へは、自動では歩けない",
  wall: "そこは壁や障害物。明るい床を押すと歩ける",
  corner: "壁の角は斜めに通れない。縦か横に回ろう",
  cornerFoe: "壁の角をはさんだ斜めの敵には届かない。縦か横に並ぼう",
  foe: "敵が道をふさいでいて、そこまで歩けない",
  unreachable: "知っている道だけでは、そこまで行けない",
  enemy: "敵が見えたので、自動移動を止めた",
  damage: "ダメージを受けたので、自動移動を止めた",
  stopped: "自動移動を止めた。もう一度押すと歩き出す",
});

/**
 * 床と壁の描き分け: 床は明るく、壁の上の面は暗くする。床のすぐ北の壁だけ、手前の面として元の絵を残す。
 * edge は床と壁の境の線、shade は手前の面が床に落とす影（太さはドット）
 */
export const GROUND = Object.freeze({
  floor: Object.freeze({ color: COLOR.white, alpha: 0.13 }),
  wallTop: Object.freeze({ color: COLOR.void, alpha: 0.66 }),
  edge: Object.freeze({ color: COLOR.text, alpha: 0.6, size: 1 }),
  shade: Object.freeze({ color: COLOR.void, alpha: 0.4, size: 2 }),
});

/** 盤面の入口の印（GD 219 章）: 両側の壁ぎわの線（line 太さ、foot 部屋の側で外へ折る長さ）と、まだ先がある入口だけに出す矢印（ドット） */
export const ENTRANCE_MARK = Object.freeze({ line: 1, foot: 4, arrow: COLOR.cold, rim: COLOR.void, arrowSize: 7 });

/** まだ先がある所の印（core/ways.js）: spacing 印どうしをこのマス数以上離す（地図の印の大きさ 2.2 マスが重ならない）、short 分かれ道のある通路は、この歩数までを同じ短い通路とみなす */
export const WAYS = Object.freeze({ spacing: 3, short: 8 });

/** 地図の床を明るく、壁を暗くする割合（景色の色に混ぜる） */
export const MAP_GROUND = Object.freeze({ floorLight: 0.36, wallDark: 0.6 });

/** 全体マップの下の凡例と、道しるべの説明 */
export const MAP_LEGEND = Object.freeze({
  marks: `${MAP_SYMBOLS.self} 自分　${MAP_SYMBOLS.way} まだ先がある所　${MAP_SYMBOLS.waypoint} 道しるべ　${MAP_SYMBOLS.midboss} 中ボス　${MAP_SYMBOLS.stairs} 階段`,
  waypoint: "道しるべ: 乗ると灯り、地図から飛べる　加護: 乗ったときに 1 回だけ、全員の回復か仲間の復活を選べる",
});
