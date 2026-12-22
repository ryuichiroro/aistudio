// 1 階の操作ヒント（GD 29 章）。同じブラウザで各項目を一度だけ案内する。
import { SAVE_KEYS } from "./save-keys.js";
export const TIP_RULES = Object.freeze({
  key: SAVE_KEYS.tips, version: 1, floor: 1, turns: 3,
  setting: "1階の操作ヒント", label: "ヒント",
});

export const TIPS = Object.freeze({
  move: "隣の床を押すと一歩進む。{矢印キーでも移動できる。}考えている間は敵も止まるよ。",
  attack: "隣の敵を押して「攻撃」を選ぼう。{向いている敵には F でも攻撃できる。}",
  rest: "HP が減ったら敵から離れよう。安全な場所で足踏み{（スペース）}すると少しずつ回復する。",
  ally: "仲間は自分で戦うよ。仲間の欄から作戦を変えられる。",
  skill: "敵を押すと使えるスキルが分かるよ。使った後は数ターン待とう。",
  item: "床のアイテムに乗ってみよう。拾わずに残した物は「足元」から拾えるよ。",
  waypoint: "灯籠は道しるべ。乗って灯すと、倒れたときに一度だけそこからやり直せる。",
  stairs: "中ボスを倒すと階段の封印が解ける。階段に乗って次の階へ進もう。",
});
