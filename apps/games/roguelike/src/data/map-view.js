// ミニマップと全体マップの見た目（GD 11・214・238 章）: 大きさ、印の形と色と名前、凡例の文。
import { COLOR } from "@kit/styles";

/**
 * ミニマップの 1 マスの最大（CSS px）と盤面の幅に対する最大の割合・不透明度、印の大きさ（マスに対する割合）、色。phoneWidthRatio はスマホの 1 マスを決める割合（階の全体を並べたときの幅が、盤面の幅のここまで）。phoneSize はスマホの小さい地図の大きさ、phoneGap はログの文とのすき間（CSS px。GD 253 章）。
 * 拡大（GD 61 章）: 全体マップの 1 マスを、全体が画面に収まる大きさの maxZoom 倍まで大きくできる。keyZoom は地図を選んで Enter を押したときの倍率。wheel はスクロールの 1 目盛り（notchPx。行で数えるブラウザでは 1 行 linePx）で掛ける倍率。fullWidth・fullHeight は狭い画面での地図の枠の最大（盤面に対する割合）、dragPx（マウス）・touchDragPx（指）は、これより動いたらなぞったとみなす長さ（画面の px。それまでは手ぶれ）。
 * colors.bossRoom は地図のアイテムを使ったあとの、大ボスの部屋の床（GD 254 章）。
 * framePx は地図を囲む白い枠の太さ（CSS px、色は colors.frame）、gapPx は広い画面での、見出し・地図・凡例・ボタンの間と盤面の端とのすき間。numberPx は道しるべの番号の大きさ（CSS px）、numberGap は印とのすき間（マス）
 */
export const MAP_VIEW = Object.freeze({
  miniCellPx: 3, miniWidthRatio: 0.3, miniOpacity: 0.85, phoneWidthRatio: 0.4, phoneSize: Object.freeze({ width: 64, height: 38 }), phoneGap: 6, maxZoom: 4, keyZoom: 2, wheel: Object.freeze({ rate: 1.25, notchPx: 100, linePx: 33 }), fullWidth: 0.95, fullHeight: 0.62, dragPx: 5, touchDragPx: 10, framePx: 2, gapPx: 4,
  numberPx: 18, numberGap: 0.3,
  colors: Object.freeze({ background: COLOR.void, frame: COLOR.text, number: COLOR.white, outline: COLOR.void, bossRoom: COLOR.blood }),
});

/** 印の形の部品。size は幅、height は高さ（マスに対する割合。省けば幅と同じ）、dy は中心からの下へのずれ @typedef {{ shape: "square" | "diamond" | "down" | "plus" | "circle" | "lantern", color: string, size: number, height?: number, dy?: number }} MarkPart */

const RIM = COLOR.void;
/** 灯籠の中の、灯のあたる所（まだ灯していない印では暗く抜く） */
const LANTERN_HOLE = Object.freeze({ shape: /** @type {const} */ ("square"), color: RIM, size: 0.8, height: 0.8, dy: 0.17 });

/**
 * 地図の印。地図（大小）・凡例・遊び方で同じ絵を使う。parts を下から順に塗り、いちばん外にはどの床の色とも見分けられる暗いふちが付く。
 * 強い敵の印だけ、暗いふちの内側にも明るいふちを付けて、白黒でも床に埋もれないようにする。
 * @type {Readonly<Record<string, Readonly<{ label: string, parts: readonly MarkPart[] }>>>}
 */
const SIGNS = {
  warp: { label: "押すとワープ", parts: [{ shape: "circle", color: COLOR.success, size: 4.2 }, { shape: "circle", color: RIM, size: 3.2 }] },
  self: { label: "自分", parts: [{ shape: "circle", color: COLOR.white, size: 2 }, { shape: "circle", color: RIM, size: 1.2 }, { shape: "circle", color: COLOR.white, size: 0.6 }] },
  ally: { label: "仲間", parts: [{ shape: "circle", color: COLOR.success, size: 1.5 }] },
  stairs: { label: "階段", parts: [{ shape: "down", color: COLOR.accent, size: 2.2 }] },
  way: { label: "まだ先がある所", parts: [{ shape: "plus", color: COLOR.cold, size: 2.2 }] },
  waypointDark: { label: "道しるべ", parts: [{ shape: "lantern", color: COLOR.white, size: 2.3 }, LANTERN_HOLE] },
  waypoint: { label: "灯した道しるべ", parts: [{ shape: "lantern", color: COLOR.accent, size: 2.3 }] },
  midboss: { label: "中ボス", parts: [{ shape: "diamond", color: COLOR.white, size: 2.6 }, { shape: "diamond", color: COLOR.danger, size: 1.7 }] },
  guardian: { label: "大ボス", parts: [{ shape: "diamond", color: COLOR.white, size: 2.6 }, { shape: "diamond", color: COLOR.danger, size: 1.9 }, { shape: "diamond", color: RIM, size: 0.8 }] },
  nushi: { label: "ぬし", parts: [{ shape: "square", color: COLOR.white, size: 1.9 }, { shape: "square", color: COLOR.rare, size: 1.2 }] },
  chest: { label: "宝箱", parts: [{ shape: "square", color: COLOR.accent, size: 2, height: 1.5 }, { shape: "square", color: RIM, size: 2, height: 0.3, dy: -0.1 }] },
  item: { label: "アイテム", parts: [{ shape: "square", color: COLOR.text, size: 1.1 }] },
};
/** 印の種類 @typedef {"warp" | "self" | "ally" | "stairs" | "way" | "waypointDark" | "waypoint" | "midboss" | "guardian" | "nushi" | "chest" | "item"} MapSign */
/** 並びは凡例の並び */
export const MAP_SIGNS = Object.freeze(/** @type {Readonly<Record<MapSign, Readonly<{ label: string, parts: readonly MarkPart[] }>>>} */ (SIGNS));

/** 暗いふちの色と太さ（マスに対する割合。少なくとも 1 デバイスピクセル） */
export const MAP_RIM = Object.freeze({ color: RIM, size: 0.25 });

/** 凡例の印の 1 マス（CSS px）と、凡例の下に添える道しるべの説明。compact はスマホ（合わせて 3 行に収め、地図とボタンの位置を変えない） */
export const MAP_LEGEND = Object.freeze({
  cellPx: 5, compactCellPx: 4,
  waypoint: "道しるべ: 乗ると灯り、地図から飛べる　加護: 乗ったときに 1 回だけ、全員の回復か仲間の復活を選べる",
  waypointCompact: "道しるべ: 乗ると灯り、飛べる。加護: 1 回だけ回復か復活",
});
